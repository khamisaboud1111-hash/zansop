'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'

import { useEffect, useMemo, useState } from 'react'
import { Heart } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import ProductCard from '@/components/product/ProductCard'
import { PageLoader, EmptyState } from '@/components/ui'
import { PageHeader } from '@/components/shared/PageHeader'
import { SkeletonGrid } from '@/components/shared/SkeletonComposites'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import type { WishlistItem } from '@/types'

export default function WishlistPage() {
  const { profile, loading: authLoading } = useUser()
  const lang = useLangStore((s) => s.lang)
  const supabase = useMemo(() => createClient(), [])
  const [items, setItems] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [failed,setFailed]=useState(false)
  const [attempt,setAttempt]=useState(0)

  useEffect(() => {
    if (!profile) {setItems([]);return}
    let live=true
    setLoading(true);setFailed(false)
    ;(async () => {
      try {
        const { data, error } = await supabase
          .from('wishlists')
          .select(`*, product:products(*, seller:sellers(store_name, status, national_id_verified), images:product_images(*))`)
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false })
        if (error) throw error
        if(live)setItems((data??[]).filter((item:WishlistItem)=>Boolean(item.product)))
      } catch (err) {
        if(live)setFailed(true)
      } finally {
        if(live)setLoading(false)
      }
    })()
    function changed(event:Event){
      const detail=(event as CustomEvent).detail
      if(detail?.saved===false)setItems(prev=>prev.filter(item=>item.product_id!==detail.productId))
    }
    window.addEventListener('zanshop:wishlist-change',changed)
    return()=>{live=false;window.removeEventListener('zanshop:wishlist-change',changed)}
  }, [profile?.id,supabase,attempt])

  if (authLoading) return <PageLoader />
  if (!profile) return (
    <main className="pb-20 sm:pb-8 min-h-screen">
      <div className="page-container py-4 sm:py-8">
        <PageHeader title={<span className="flex items-center gap-3"><Heart className="w-6 h-6 text-red-400 fill-red-400" />{t('savedItems', lang)}</span>} className="mb-6" />
        <EmptyState
          icon={<Heart className="w-10 h-10" />}
          title={t('loginToViewWishlist', lang)}
          action={<Link href="/login?redirect=%2Fwishlist" className="btn-primary">{t('login', lang)}</Link>}
        />
      </div>
    </main>
  )

  return (
    <main className="pb-20 sm:pb-8 min-h-screen">
      <div className="page-container py-4 sm:py-8">
        <PageHeader
          title={<span className="flex items-center gap-3"><Heart className="w-6 h-6 text-red-400 fill-red-400" />{t('savedItems', lang)}</span>}
          subtitle={<span className="text-muted-foreground">{items.length} {t('items', lang)}</span>}
          className="mb-6"
        />

        {loading ? (
          <SkeletonGrid count={8} />
        ) : failed ? (<div role="alert" className="rounded-xl border border-border bg-card p-6 text-center"><p className="font-semibold">{marketplaceCopy(lang,"Unable to load saved products","Imeshindwa kupakia orodha")}</p><button onClick={()=>setAttempt(v=>v+1)} className="btn-primary mt-4">{marketplaceCopy(lang,"Try again","Jaribu tena")}</button></div>) : items.length === 0 ? (
          <EmptyState
            icon={<Heart className="w-10 h-10" />}
            title={t('emptyWishlist', lang)}
            description={t('emptyWishlistDesc', lang)}
            action={<Link href="/search" className="btn-primary">{t('searchProducts', lang)}</Link>}
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {items.map((item) => item.product && (
              <ProductCard key={item.id} product={item.product as any} />
            ))}
          </div>
        )}
      </div>
    </main>
  )
}

