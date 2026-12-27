'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'

import { useEffect,useRef,useState } from 'react'
import { MapPin,Navigation,Loader2,CheckCircle2,X } from 'lucide-react'

export type DeliveryPoint={latitude:number;longitude:number}
export default function DeliveryPin({value,onChange,sw,locale,disabled}:{value:DeliveryPoint|null;onChange:(p:DeliveryPoint|null)=>void;sw:boolean;locale?:import('@/i18n/translations').Language;disabled?:boolean}){
  const lang = locale ?? (sw ? 'sw' : 'en')
  const [locating,setLocating]=useState(false),[error,setError]=useState('')
  const active=useRef(0)
  useEffect(()=>()=>{active.current++},[])
  function clear(){active.current++;setLocating(false);setError('');onChange(null)}
  function locate(){
    if(disabled||locating)return
    setError('')
    if(!navigator.geolocation){setError(marketplaceCopy(lang,"GPS is unavailable on this device. Use your address.","GPS haipatikani kwenye kifaa hiki. Andika anwani."));return}
    const key=++active.current
    setLocating(true)
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(key!==active.current)return
      setLocating(false)
      if(!Number.isFinite(coords.latitude)||!Number.isFinite(coords.longitude)||Math.abs(coords.latitude)>90||Math.abs(coords.longitude)>180||coords.accuracy>250){
        setError(marketplaceCopy(lang,"Location accuracy is too low. Try again or use your address.","Eneo haliko sahihi vya kutosha. Jaribu tena au tumia anwani."));return
      }
      onChange({latitude:Number(coords.latitude.toFixed(6)),longitude:Number(coords.longitude.toFixed(6))})
    },()=>{if(key===active.current){setLocating(false);setError(marketplaceCopy(lang,"Location unavailable. You can still use your written address.","GPS haijapatikana. Unaweza kutumia anwani pekee."))}},{enableHighAccuracy:true,timeout:12000,maximumAge:0})
  }
  return <div className="border-t border-border px-4 py-3">
    <div className="flex items-start gap-3"><div className="mt-1 text-primary">{value?<CheckCircle2 className="size-5"/>:<MapPin className="size-5"/>}</div><div className="min-w-0 flex-1">
      <p className="text-sm font-semibold">{value?(marketplaceCopy(lang,"Delivery pin added","Eneo la GPS limeongezwa")):(marketplaceCopy(lang,"Exact delivery pin (optional)","Eneo halisi la GPS (hiari)"))}</p>
      <p className="mt-1 text-xs text-muted-foreground">{value?(marketplaceCopy(lang,"The assigned driver can navigate to this pin. Only this order uses it.","Dereva wa agizo hili ataweza kuongoza safari kwa GPS.")):(marketplaceCopy(lang,"Use only if you are at the delivery address. Your pin helps the driver navigate.","Tumia ukiwa mahali ambapo bidhaa zitapokelewa."))}</p>
      {!value&&<button type="button" disabled={locating||disabled} onClick={locate} className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-primary disabled:opacity-50">{locating?<Loader2 className="size-4 motion-safe:animate-spin"/>:<Navigation className="size-4"/>}{locating?(marketplaceCopy(lang,"Locating…","Inatafuta…")):(marketplaceCopy(lang,"Use my location","Tumia eneo langu"))}</button>}
      {error&&<p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    </div>{value&&<button type="button" disabled={disabled} onClick={clear} aria-label={marketplaceCopy(lang,"Remove delivery pin","Ondoa eneo la GPS")} className="grid size-10 shrink-0 place-items-center rounded-lg border border-border"><X className="size-4"/></button>}</div>
  </div>
}
