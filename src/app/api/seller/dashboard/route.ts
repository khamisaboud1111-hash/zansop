import { createServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    
    // Get authenticated user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get seller profile
    const { data: seller, error: sellerError } = await supabase
      .from('sellers')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (sellerError || !seller) {
      return NextResponse.json({ error: 'Seller not found' }, { status: 404 })
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams
    const requestedDays = Number(searchParams.get('days') || 30)
    const days = Number.isInteger(requestedDays) && requestedDays > 0 ? Math.min(requestedDays, 90) : 30
    const since = new Date(Date.now() - days * 86400000).toISOString()
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString()

    // Parallel queries for better performance
    const [
      ordersResult,
      productsResult,
      commissionsResult,
      customersResult,
      recentOrdersResult,
    ] = await Promise.all([
      // Orders data with aggregation
      supabase
        .from('order_items')
        .select('order_id, total_price, quantity, created_at, seller_id, order:orders(status, created_at, buyer_id)')
        .eq('seller_id', seller.id)
        .gte('created_at', since)
        .order('created_at', { ascending: false }),

      // Products data
      supabase
        .from('products')
        .select('id, name, price, stock_quantity, total_sold, status, category_id')
        .eq('seller_id', seller.id),

      // Commissions data
      supabase
        .from('commissions')
        .select('commission_amount, is_paid, created_at')
        .eq('seller_id', seller.id)
        .eq('is_paid', false),

      // Unique customers. The buyer is on the order, not on the order item -
      // order_items has no buyer_id column, so asking for it made the whole
      // request fail and the dashboard fell back to showing zeroes.
      supabase
        .from('order_items')
        .select('order:orders(buyer_id)')
        .eq('seller_id', seller.id)
        .gte('created_at', since),

      // Recent orders for conversion rate
      supabase
        .from('order_items')
        .select('order_id, created_at, total_price, order:orders(status)')
        .eq('seller_id', seller.id)
        .gte('created_at', weekAgo),
    ])

    // Check for errors
    if (ordersResult.error) throw ordersResult.error
    if (productsResult.error) throw productsResult.error
    if (commissionsResult.error) throw commissionsResult.error
    if (customersResult.error) throw customersResult.error
    if (recentOrdersResult.error) throw recentOrdersResult.error

    const items = ordersResult.data ?? []
    const products = productsResult.data ?? []
    const commissions = commissionsResult.data ?? []
    const customersData = customersResult.data ?? []
    const weekItems = recentOrdersResult.data ?? []

    // Server-side aggregation (much faster than client-side)
    const orderMap = new Map<string, { status?: string; created_at?: string; buyer_id?: string; total: number; quantity: number }>()
    
    items.forEach((item: any) => {
      if (!orderMap.has(item.order_id)) {
        orderMap.set(item.order_id, {
          // The order comes back as a single object, not a list - reading
          // item.order[0] left the status undefined, so no order was ever
          // counted as pending or completed.
          ...(item.order ?? {}),
          total: 0,
          quantity: 0,
        })
      }
      const order = orderMap.get(item.order_id)
      if (order) {
        order.total += item.total_price
        order.quantity += item.quantity
      }
    })

    const allOrders = Array.from(orderMap.values())
    const totalRevenue = items.filter((i: any) => i.order?.status === 'delivered').reduce((s: number, i: any) => s + Number(i.total_price), 0)
    const totalOrders = orderMap.size
    const completedOrders = allOrders.filter((o: any) => o.status === 'delivered').length
    const pendingOrders = allOrders.filter((o: any) => ['pending','confirmed','packed'].includes(o?.status ?? '')).length
    const totalProducts = products.length
    const lowStockProducts = products.filter((p: any) => p.stock_quantity > 0 && p.stock_quantity <= 5).length
    const unpaidCommissions = commissions.reduce((s: number, c: any) => s + c.commission_amount, 0)
    
    // Unique customers
    const uniqueCustomers = customersData.filter((c: any, i: number, arr: any[]) => {
      const buyerId = c.order?.buyer_id
      if (!buyerId) return false
      return arr.findIndex((x: any) => x.order?.buyer_id === buyerId) === i
    })
    const totalCustomers = uniqueCustomers.length

    const totalUnits = items.reduce((s: number, i: any) => s + i.quantity, 0)
    const averageOrderValue = completedOrders ? Math.round(totalRevenue / completedOrders) : 0

    // Recent revenue (last 7 days)
    const recentRevenue = weekItems.filter((i: any) => i.order?.status === 'delivered').reduce((s: number, i: any) => s + Number(i.total_price || 0), 0)

    // Inventory value
    const inventoryValue = products.reduce((s: number, p: any) => s + (p.price * p.stock_quantity), 0)

    // Wallet balance - what the seller actually has. It is the sum of the
    // wallet ledger: the sales they made, less the platform's commission and
    // anything they have withdrawn. It used to be guessed here from
    // "revenue * 0.9 - unpaid commissions", which did not match the money.
    const { data: walletRows, error: walletError } = await supabase
      .from('seller_wallet_transactions')
      .select('amount, type')
      .eq('seller_id', seller.id)

    if (walletError) throw walletError

    const calculatedWalletBalance = (walletRows ?? []).reduce(
      (sum: number, row: any) => sum + (row.amount ?? 0),
      0
    )

    const { data: withdrawals, error: withdrawalError } = await supabase
      .from('seller_withdrawals')
      .select('amount')
      .eq('seller_id', seller.id)
      .eq('status', 'pending')
    if (withdrawalError) throw withdrawalError
    const withdrawn = (withdrawals ?? []).reduce((sum: number, row: any) => sum + Number(row.amount), 0)

    // Conversion cannot be computed without store traffic data. Never invent it.
    const conversionRate = 0

    const stats = {
      totalRevenue,
      totalOrders,
      pendingOrders,
      completedOrders,
      totalProducts,
      lowStockProducts,
      unpaidCommissions,
      totalCustomers,
      averageOrderValue,
      conversionRate,
      recentRevenue,
      inventoryValue,
      walletBalance: calculatedWalletBalance,
      pendingWithdrawals: withdrawn,
    }

    return NextResponse.json({ stats }, {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (error) {
    console.error('Error loading dashboard data:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

