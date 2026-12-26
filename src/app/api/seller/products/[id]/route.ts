import { createServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = createServerClient()
    const { id } = await params
    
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

    const { data, error } = await supabase
      .from('products')
      .select(`*, category:categories(name_sw, name_en), images:product_images(*), videos:product_videos(*)`)
      .eq('id', id)
      .eq('seller_id', seller.id)
      .single()

    if (error || !data) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    return NextResponse.json({ product: data }, {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (error) {
    console.error('Error loading product:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = createServerClient()
    const { id } = await params
    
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

    // Verify ownership
    const { data: existingProduct } = await supabase
      .from('products')
      .select('id,status,stock_quantity')
      .eq('id', id)
      .eq('seller_id', seller.id)
      .single()

    if (!existingProduct) {
      return NextResponse.json({ error: 'Product not found or not authorized' }, { status: 404 })
    }

    const body = await request.json()
    const { images, videos, ...submitted } = body
    const allowedFields = ['name','description','category_id','price','compare_at_price','stock_quantity','sku','weight_grams','is_made_in_zanzibar','location_area','pickup_available','delivery_available','status']
    const updateData = Object.fromEntries(Object.entries(submitted).filter(([key]) => allowedFields.includes(key)))
    if (updateData.status && !['active','draft','out_of_stock'].includes(String(updateData.status))) return NextResponse.json({error:'Invalid status'}, {status:400})
    if (existingProduct.status === 'rejected' && updateData.status && updateData.status !== 'rejected') return NextResponse.json({error:'A rejected product cannot be published'}, {status:409})
    if (updateData.status==='active' && Number(updateData.stock_quantity ?? existingProduct.stock_quantity)<=0) return NextResponse.json({error:'Add stock before publishing'}, {status:400})
    if(updateData.status==='active'){
      if(images!==undefined && (!Array.isArray(images)||images.length===0))return NextResponse.json({error:'Add a cover photo before publishing'},{status:400})
      if(images===undefined){
        const {data:cover,error:coverError}=await supabase.from('product_images').select('id').eq('product_id',id).limit(1).maybeSingle()
        if(coverError)throw coverError
        if(!cover)return NextResponse.json({error:'Add a cover photo before publishing'},{status:400})
      }
    }


    // Update product
    const { data, error } = await supabase
      .from('products')
      .update({ ...updateData, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('seller_id', seller.id)
      .select()
      .single()

    if (error) throw error

    // Sync images if provided
    if (images !== undefined) {
      await supabase.from('product_images').delete().eq('product_id', id)
      if (images.length > 0) {
        const imageRows = images.map((url: string, i: number) => ({
          product_id: id,
          url,
          sort_order: i,
          is_primary: i === 0,
        }))
        const { error: imagesError } = await supabase.from('product_images').insert(imageRows)
        if (imagesError) throw imagesError
      }
    }

    // Sync videos if provided
    if (videos !== undefined) {
      await supabase.from('product_videos').delete().eq('product_id', id)
      if (videos.length > 0) {
        const videoRows = videos.map((url: string, i: number) => ({
          product_id: id,
          seller_id: seller.id,
          video_url: url,
        }))
        const { error: videosError } = await supabase.from('product_videos').insert(videoRows)
        if (videosError) throw videosError
      }
    }

    return NextResponse.json({ product: data })
  } catch (error) {
    console.error('Error updating product:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = createServerClient()
    const { id } = await params
    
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

    // Verify ownership
    const { data: existingProduct } = await supabase
      .from('products')
      .select('id,status,stock_quantity')
      .eq('id', id)
      .eq('seller_id', seller.id)
      .single()

    if (!existingProduct) {
      return NextResponse.json({ error: 'Product not found or not authorized' }, { status: 404 })
    }

    // Delete product first; media has ON DELETE CASCADE. Removing media separately
    // would destroy an existing listing before the foreign-key failure if it has been ordered.
    // Delete product
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
      .eq('seller_id', seller.id)

    if (error?.code === '23503') return NextResponse.json({error:'This product belongs to an order. Hide it instead of deleting it.'}, {status:409})
    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting product:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}