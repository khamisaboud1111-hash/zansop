'use client'

import { zoneLabel } from '@/i18n/category-label'
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import {useEffect,useMemo,useState} from 'react'
import Link from 'next/link'
import {createClient} from '@/lib/supabase/client'
import {useLangStore} from '@/store'
import {formatTZS} from '@/utils'
import type {DeliveryZoneConfig} from '@/types'

export default function ShippingPolicyPage(){
 const lang=useLangStore(s=>s.lang);const sw=lang==='sw';const db=useMemo(()=>createClient(),[])
 const [zones,setZones]=useState<DeliveryZoneConfig[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState(false);const [attempt,setAttempt]=useState(0)
 useEffect(()=>{let live=true;setLoading(true);setError(false);async function load(){try{const {data,error}=await db.from('delivery_zones').select('zone,name_en,name_sw,fee,estimated_days').order('fee');if(error)throw error;if(live)setZones(data??[])}catch{if(live)setError(true)}finally{if(live)setLoading(false)}}void load();return()=>{live=false}},[db,attempt])
 return <main className="page-container max-w-3xl py-8 sm:py-12">
  <h1 className="text-3xl font-semibold">{marketplaceCopy(lang,"Delivery and shipping","Usafirishaji")}</h1>
  <p className="mt-2 text-muted-foreground">{marketplaceCopy(lang,"Check our available delivery zones, estimated fees and delivery times.","Angalia maeneo, makadirio ya gharama na muda wa usafirishaji.")}</p>
  <section className="mt-6 rounded-xl border border-border bg-card p-4 sm:p-6">
   <h2 className="text-xl font-semibold">{marketplaceCopy(lang,"Delivery by zone","Gharama kwa eneo")}</h2>
   {loading?<p role="status" className="mt-4 text-sm text-muted-foreground">{marketplaceCopy(lang,"Loading fees…","Inapakia…")}</p>:error?<div role="alert" className="mt-4"><p>{marketplaceCopy(lang,"Delivery rates are unavailable.","Gharama hazijapatikana.")}</p><button type="button" onClick={()=>setAttempt(v=>v+1)} className="btn-secondary mt-3">{marketplaceCopy(lang,"Try again","Jaribu tena")}</button></div>:!zones.length?<p className="mt-4 text-sm text-muted-foreground">{marketplaceCopy(lang,"No delivery zones are currently available.","Hakuna maeneo yaliyowekwa.")}</p>:<div className="mt-4 overflow-x-auto"><table className="w-full border-collapse text-start text-sm"><thead><tr className="border-b border-border"><th scope="col" className="p-2 text-start">{marketplaceCopy(lang,"Region","Eneo")}</th><th scope="col" className="p-2 text-start">{marketplaceCopy(lang,"Days","Siku")}</th><th scope="col" className="p-2 text-end">{marketplaceCopy(lang,"Fee","Gharama")}</th></tr></thead><tbody>{zones.map(z=><tr key={z.zone} className="border-b border-border/60"><td className="p-2">{zoneLabel(z,lang)}</td><td className="p-2">{z.estimated_days}</td><td className="whitespace-nowrap p-2 text-end font-semibold">{formatTZS(z.fee,lang)}</td></tr>)}</tbody></table></div>}
   <p className="mt-4 text-sm text-muted-foreground">{marketplaceCopy(lang,"Your final delivery fee is confirmed at checkout before placing your order.","Gharama kamili inathibitishwa kabla ya kuagiza.")}</p>
  </section>
  <div className="mt-5 grid gap-4 sm:grid-cols-2"><section className="rounded-xl border border-border bg-card p-5"><h2 className="text-lg font-semibold">{marketplaceCopy(lang,"Track your order","Fuatilia agizo")}</h2><p className="mt-2 text-sm text-muted-foreground">{marketplaceCopy(lang,"Check the status of your delivery from your account.","Angalia hali ya agizo lako kutoka kwenye akaunti yako.")}</p><Link href="/orders" className="mt-4 inline-block text-sm font-semibold text-primary underline">{marketplaceCopy(lang,"My orders","Maagizo yangu")}</Link></section><section className="rounded-xl border border-border bg-card p-5"><h2 className="text-lg font-semibold">{marketplaceCopy(lang,"Delivery problem?","Tatizo la usafirishaji?")}</h2><p className="mt-2 text-sm text-muted-foreground">{marketplaceCopy(lang,"Contact us if your order is delayed, damaged or missing.","Wasiliana nasi ikiwa agizo limechelewa, limeharibika au halijafika.")}</p><Link href="/contact" className="mt-4 inline-block text-sm font-semibold text-primary underline">{marketplaceCopy(lang,"Contact support","Wasiliana nasi")}</Link></section></div>
 </main>
}
