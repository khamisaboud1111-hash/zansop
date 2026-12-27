'use client'

import { checkoutError } from '@/i18n/checkout-copy'
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import {useState} from 'react'
import {Loader2,Smartphone} from 'lucide-react'
import {useLangStore} from '@/store'
export type MobileProvider='mpesa'|'tigopesa'|'airtel'|'halopesa'
export default function MobileMoneyCheckout({orderId}:{amount:number;currency?:string;orderId?:string;onPaymentSuccess?:(reference:string)=>void}){
 const lang = useLangStore(s=>s.lang); const sw = lang === "sw";const[busy,setBusy]=useState(false);const[error,setError]=useState('')
 async function pay(){if(!orderId||busy)return;setBusy(true);try{const r=await fetch('/api/payments/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order_id:orderId})});const j=await r.json();if(!r.ok||!j.payment_link)throw new Error(j.error||'Payment unavailable');window.location.assign(j.payment_link)}catch(e){setError(e instanceof Error?e.message:'Payment unavailable')}finally{setBusy(false)}}
 return <div className="rounded-2xl border border-border bg-card p-5"><p className="mb-3 font-medium">{marketplaceCopy(lang,"Pay with Flutterwave","Malipo kupitia Flutterwave")}</p>{error&&<p role="alert" className="mb-3 text-sm text-red-600">{checkoutError(lang,error)}</p>}<button className="btn-primary" onClick={pay} disabled={!orderId||busy}>{busy?<Loader2 className="size-4 animate-spin"/>:<Smartphone className="size-4"/>}{marketplaceCopy(lang,"Pay now","Lipa sasa")}</button></div>
}
