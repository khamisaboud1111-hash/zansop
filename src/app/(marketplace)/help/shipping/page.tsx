'use client'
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
  <h1 className="text-3xl font-semibold">{sw?'Usafirishaji':'Delivery and shipping'}</h1>
  <p className="mt-2 text-muted-foreground">{sw?'Angalia maeneo, makadirio ya gharama na muda wa usafirishaji.':'Check our available delivery zones, estimated fees and delivery times.'}</p>
  <section className="mt-6 rounded-xl border border-border bg-card p-4 sm:p-6">
   <h2 className="text-xl font-semibold">{sw?'Gharama kwa eneo':'Delivery by zone'}</h2>
   {loading?<p role="status" className="mt-4 text-sm text-muted-foreground">{sw?'Inapakia…':'Loading fees…'}</p>:error?<div role="alert" className="mt-4"><p>{sw?'Gharama hazijapatikana.':'Delivery rates are unavailable.'}</p><button type="button" onClick={()=>setAttempt(v=>v+1)} className="btn-secondary mt-3">{sw?'Jaribu tena':'Try again'}</button></div>:!zones.length?<p className="mt-4 text-sm text-muted-foreground">{sw?'Hakuna maeneo yaliyowekwa.':'No delivery zones are currently available.'}</p>:<div className="mt-4 overflow-x-auto"><table className="w-full border-collapse text-start text-sm"><thead><tr className="border-b border-border"><th scope="col" className="p-2 text-start">{sw?'Eneo':'Region'}</th><th scope="col" className="p-2 text-start">{sw?'Siku':'Days'}</th><th scope="col" className="p-2 text-end">{sw?'Gharama':'Fee'}</th></tr></thead><tbody>{zones.map(z=><tr key={z.zone} className="border-b border-border/60"><td className="p-2">{sw?z.name_sw:z.name_en}</td><td className="p-2">{z.estimated_days}</td><td className="whitespace-nowrap p-2 text-end font-semibold">{formatTZS(z.fee,lang)}</td></tr>)}</tbody></table></div>}
   <p className="mt-4 text-sm text-muted-foreground">{sw?'Gharama kamili inathibitishwa kabla ya kuagiza.':'Your final delivery fee is confirmed at checkout before placing your order.'}</p>
  </section>
  <div className="mt-5 grid gap-4 sm:grid-cols-2"><section className="rounded-xl border border-border bg-card p-5"><h2 className="text-lg font-semibold">{sw?'Fuatilia agizo':'Track your order'}</h2><p className="mt-2 text-sm text-muted-foreground">{sw?'Angalia hali ya agizo lako kutoka kwenye akaunti yako.':'Check the status of your delivery from your account.'}</p><Link href="/orders" className="mt-4 inline-block text-sm font-semibold text-primary underline">{sw?'Maagizo yangu':'My orders'}</Link></section><section className="rounded-xl border border-border bg-card p-5"><h2 className="text-lg font-semibold">{sw?'Tatizo la usafirishaji?':'Delivery problem?'}</h2><p className="mt-2 text-sm text-muted-foreground">{sw?'Wasiliana nasi ikiwa agizo limechelewa, limeharibika au halijafika.':'Contact us if your order is delayed, damaged or missing.'}</p><Link href="/contact" className="mt-4 inline-block text-sm font-semibold text-primary underline">{sw?'Wasiliana nasi':'Contact support'}</Link></section></div>
 </main>
}
