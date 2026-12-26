'use client'
import {useState} from 'react'
import Link from 'next/link'
import {Mail,Phone,MapPin,ArrowRight} from 'lucide-react'
import {useLangStore} from '@/store'

const email='info@zanshop.co.tz'
const phone='+255719488073'
export default function ContactPage(){
 const sw=useLangStore(s=>s.lang)==='sw'
 const [subject,setSubject]=useState('');const [message,setMessage]=useState('')
 const [prepared,setPrepared]=useState(false)
 function openDraft(e:React.FormEvent){
  e.preventDefault()
  if(!message.trim())return
  setPrepared(true)
  window.location.href='mailto:'+email+'?subject='+encodeURIComponent(subject.trim()||'Zanshop support')+'&body='+encodeURIComponent(message.trim())
 }
 return <main className="page-container max-w-5xl py-8 sm:py-12">
  <h1 className="text-3xl font-semibold">{sw?'Wasiliana nasi':'Contact us'}</h1>
  <p className="mt-2 max-w-xl text-muted-foreground">{sw?'Unahitaji msaada wa agizo, akaunti au duka? Chagua njia hapa chini.':'Need help with an order, account or store? Choose a contact method below.'}</p>
  <div className="mt-6 grid gap-3 sm:grid-cols-3">
   <a href={'tel:'+phone} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-muted"><Phone className="size-5 shrink-0 text-primary"/><span><strong className="block text-sm">{sw?'Piga simu':'Call'}</strong><span className="text-sm text-muted-foreground">0719 488 073</span></span></a>
   <a href={'mailto:'+email} className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-muted"><Mail className="size-5 shrink-0 text-primary"/><span className="min-w-0"><strong className="block text-sm">{sw?'Barua pepe':'Email'}</strong><span className="break-all text-sm text-muted-foreground">{email}</span></span></a>
   <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4"><MapPin className="size-5 shrink-0 text-primary"/><span><strong className="block text-sm">{sw?'Eneo':'Location'}</strong><span className="text-sm text-muted-foreground">Zanzibar, Tanzania</span></span></div>
  </div>
  <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
   <form onSubmit={openDraft} className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
    <h2 className="text-xl font-semibold">{sw?'Andika barua pepe':'Prepare an email'}</h2>
    <p className="text-sm text-muted-foreground">{sw?'Tutafungua programu yako ya barua pepe. Utakagua na kutuma ujumbe mwenyewe.':'We’ll open your email application. Review and send the message there.'}</p>
    <label className="block text-sm font-semibold">{sw?'Mada':'Subject'}<input value={subject} onChange={e=>{setSubject(e.target.value);setPrepared(false)}} className="input mt-1.5" maxLength={120} placeholder={sw?'Msaada wa agizo':'Order support'}/></label>
    <label className="block text-sm font-semibold">{sw?'Ujumbe':'Message'}<textarea value={message} onChange={e=>{setMessage(e.target.value);setPrepared(false)}} className="input mt-1.5 min-h-36 text-base" maxLength={2000} required rows={5}/></label>
    {prepared&&<p role="status" className="rounded-lg bg-muted p-3 text-sm">{sw?'Kagua programu yako ya barua pepe. Ujumbe bado haujatumwa.':'Check your email application. Your message has not been sent yet.'}</p>}
    <button disabled={!message.trim()} className="btn-primary min-h-12 w-full justify-center" type="submit">{sw?'Fungua barua pepe':'Open email draft'}<ArrowRight className="size-4"/></button>
   </form>
   <aside className="rounded-xl border border-border bg-card p-5"><h2 className="text-lg font-semibold">{sw?'Msaada wa haraka':'Quick help'}</h2><div className="mt-4 grid gap-3 text-sm font-medium"><Link href="/orders" className="rounded-lg bg-muted p-3">{sw?'Fuata maagizo yako':'Track your orders'}</Link><Link href="/help/shipping" className="rounded-lg bg-muted p-3">{sw?'Usafirishaji na gharama':'Delivery and fees'}</Link><Link href="/help/returns" className="rounded-lg bg-muted p-3">{sw?'Marejesho':'Returns'}</Link></div></aside>
  </div>
 </main>
}
