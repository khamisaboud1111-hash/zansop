import { createServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: seller } = await supabase
      .from('sellers')
      .select('id, status')
      .eq('user_id', user.id)
      .single()

    if (!seller || seller.status !== 'approved') {
      return NextResponse.json({ error: 'Seller not found' }, { status: 404 })
    }

    const searchParams = request.nextUrl.searchParams
    const positiveInt = (value: string | null, fallback: number, maximum: number) => {
      const parsed = Number(value)
      return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : fallback
    }
    const page = positiveInt(searchParams.get('page'), 1, 100000)
    const limit = positiveInt(searchParams.get('limit'), 20, 100)
    const offset = (page - 1) * limit
    const search = (searchParams.get('search') || '').trim().slice(0, 120)
    const status = searchParams.get('status') || 'all'
    const statuses = ['all', 'pending','confirmed','packed','out_for_delivery','delivered','cancelled','refunded']
    if (!statuses.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    // Filter the related items to this seller in the database. Filtering
    // the orders in the browser hid every match beyond the first page.
    let query = supabase
      .from('orders')
      .select('id,status,total_amount,delivery_fee,created_at,buyer_id,delivery_name,delivery_address,delivery_phone,delivery_zone,payment_confirmed,payment_method,items:order_items!inner(id,seller_id,quantity,total_price,product:products(name))', { count: 'exact' })
      .eq('items.seller_id', seller.id)

    if (search) {
      // Order IDs are uuid, not text. A PostgREST id.ilike filter fails;
      // collect matching IDs safely only for hexadecimal/UUID searches.
      const idTerm = search.replace(/^#/, '').toLowerCase()
      const idMatches = new Set<string>()
      if (/^[a-f0-9-]+$/.test(idTerm)) {
        let offset = 0
        while (true) {
          const { data: ids, error } = await supabase.from('order_items')
            .select('order_id').eq('seller_id', seller.id).order('id')
            .range(offset, offset + 999)
          if (error) throw error
          for (const row of ids ?? []) if (row.order_id.toLowerCase().includes(idTerm)) idMatches.add(row.order_id)
          if (!ids || ids.length < 1000) break
          offset += 1000
        }
      }
      // PostgREST logic values are quoted, and wildcard characters escaped.
      const escaped = search.replace(/[\\%_]/g, '\\$&').replace(/"/g, '\\"')
      const pattern = '"%' + escaped + '%"'
      const filters = ['delivery_name.ilike.' + pattern, 'delivery_address.ilike.' + pattern]
      if (idMatches.size) filters.push('id.in.(' + Array.from(idMatches).join(',') + ')')
      query = query.or(filters.join(','))
    }
    if (status !== 'all') query = query.eq('status', status)

    // Server-side sorting and pagination
    query = query.order('created_at', { ascending: false })
    query = query.range(offset, offset + limit - 1)

    const { data, error, count } = await query

    if (error) throw error

    return NextResponse.json({
      orders: data ?? [],
      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    }, {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (error) {
    console.error('Error loading orders:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = createServerClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { orderId, status, note } = body

    if (!orderId || !status) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const validStatuses = ['confirmed', 'packed', 'cancelled']
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    // Verify seller owns this order
    const { data: seller } = await supabase
      .from('sellers')
      .select('id, status')
      .eq('user_id', user.id)
      .single()

    if (!seller || seller.status !== 'approved') {
      return NextResponse.json({ error: 'Seller not found' }, { status: 404 })
    }

    const { data: orderItems } = await supabase
      .from('order_items')
      .select('order_id')
      .eq('seller_id', seller.id)
      .eq('order_id', orderId)

    if (!orderItems || orderItems.length === 0) {
      return NextResponse.json({ error: 'Order not found or not authorized' }, { status: 404 })
    }

    // An order only moves forward, one step at a time, and it can only
    // reach delivered once a rider has actually delivered it. The database
    // enforces the same rule; this is here so the seller gets a clear
    // message instead of a generic failure.
    const { data: current } = await supabase
      .from('orders')
      .select('status,payment_confirmed,payment_method')
      .eq('id', orderId)
      .single()

    if (!current) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const next: Record<string, string> = { pending: 'confirmed', confirmed: 'packed' }
    if(status!=='cancelled' && current.payment_method!=='cod' && !current.payment_confirmed){
      return NextResponse.json({error:'Wait for payment confirmation before preparing this order.'},{status:409})
    }
    const canCancel = ['pending','confirmed'].includes(current.status) && !current.payment_confirmed
    if(status==='cancelled' && current.payment_confirmed) return NextResponse.json({error:'Payment has been confirmed. Contact support to arrange cancellation.'},{status:409})
    if (status === 'cancelled' ? !canCancel : next[current.status] !== status) {
      return NextResponse.json({ error: 'Order status has changed or this action is not permitted' }, { status: 409 })
    }

    // Update order status
    const { error: updateError, data: updated } = await supabase
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .eq('status', current.status)
      .select('id')
      .maybeSingle()

    if (updateError) {
      console.error('Error updating order:', updateError)
      return NextResponse.json({ error: updateError.message }, { status: 409 })
    }

    if (!updated) return NextResponse.json({ error: 'Order changed. Refresh and try again.' }, { status: 409 })

    // Insert tracking record
    await supabase.from('order_tracking').insert({
      order_id: orderId,
      status,
      note: note || null,
      created_by: user.id,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

