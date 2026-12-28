'use client'

import { sellerCopy } from '@/i18n/seller-copy'
import Image from 'next/image'
import Link from 'next/link'
import {Star,MapPin,Store,BadgeCheck,ArrowRight} from 'lucide-react'
import {useLangStore} from '@/store'
import type {Seller} from '@/types'

export default function SellerCard({seller}:{seller:Seller}){
 const lang = useLangStore(s=>s.lang)

 return <Link href={`/sellers/${seller.store_slug}`} className="group block overflow-hidden market-surface rounded-[22px] transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-primary">
  {seller.banner_url&&<div className="relative aspect-[3/1] overflow-hidden bg-muted"><Image src={seller.banner_url} fill sizes="(max-width:640px) 100vw,33vw" alt="" className="object-cover"/></div>}
  <div className="flex items-start gap-3 p-4">
   <div className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-[16px] bg-sky-100 text-[#0758A7] dark:bg-sky-900/50 dark:text-sky-300">{seller.logo_url?<Image src={seller.logo_url} alt="" fill sizes="56px" className="object-cover"/>:<Store className="size-6"/>}</div>
   <div className="min-w-0 flex-1">
    <h2 className="flex items-center gap-1.5 font-sans text-[17px] font-semibold"><span className="truncate">{seller.store_name}</span>{seller.national_id_verified&&<BadgeCheck className="size-4 shrink-0 text-primary" aria-label={sellerCopy(lang,"Verified","Imethibitishwa")}/>}</h2>
    {seller.location_area&&<p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5"/>{seller.location_area}</p>}
    {(seller.review_count??0)>0&&<p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Star className="size-3.5 fill-amber-400 text-amber-500"/>{Number(seller.average_rating).toFixed(1)} ({seller.review_count})</p>}
    {seller.description&&<p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{seller.description}</p>}
    <p className="mt-3 flex items-center gap-1 text-sm font-semibold text-primary">{sellerCopy(lang,"Visit store","Tembelea duka")}<ArrowRight className="size-4"/></p>
   </div>
  </div>
 </Link>
}
