'use client'

import { useEffect,useRef,useState } from 'react'
import { MapPin,Navigation,Loader2,CheckCircle2,X } from 'lucide-react'

export type DeliveryPoint={latitude:number;longitude:number}
export default function DeliveryPin({value,onChange,sw,disabled}:{value:DeliveryPoint|null;onChange:(p:DeliveryPoint|null)=>void;sw:boolean;disabled?:boolean}){
  const [locating,setLocating]=useState(false),[error,setError]=useState('')
  const active=useRef(0)
  useEffect(()=>()=>{active.current++},[])
  function clear(){active.current++;setLocating(false);setError('');onChange(null)}
  function locate(){
    if(disabled||locating)return
    setError('')
    if(!navigator.geolocation){setError(sw?'GPS haipatikani kwenye kifaa hiki. Andika anwani.':'GPS is unavailable on this device. Use your address.');return}
    const key=++active.current
    setLocating(true)
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(key!==active.current)return
      setLocating(false)
      if(!Number.isFinite(coords.latitude)||!Number.isFinite(coords.longitude)||Math.abs(coords.latitude)>90||Math.abs(coords.longitude)>180||coords.accuracy>250){
        setError(sw?'Eneo haliko sahihi vya kutosha. Jaribu tena au tumia anwani.':'Location accuracy is too low. Try again or use your address.');return
      }
      onChange({latitude:Number(coords.latitude.toFixed(6)),longitude:Number(coords.longitude.toFixed(6))})
    },()=>{if(key===active.current){setLocating(false);setError(sw?'GPS haijapatikana. Unaweza kutumia anwani pekee.':'Location unavailable. You can still use your written address.')}},{enableHighAccuracy:true,timeout:12000,maximumAge:0})
  }
  return <div className="border-t border-border px-4 py-3">
    <div className="flex items-start gap-3"><div className="mt-1 text-primary">{value?<CheckCircle2 className="size-5"/>:<MapPin className="size-5"/>}</div><div className="min-w-0 flex-1">
      <p className="text-sm font-semibold">{value?(sw?'Eneo la GPS limeongezwa':'Delivery pin added'):(sw?'Eneo halisi la GPS (hiari)':'Exact delivery pin (optional)')}</p>
      <p className="mt-1 text-xs text-muted-foreground">{value?(sw?'Dereva wa agizo hili ataweza kuongoza safari kwa GPS.':'The assigned driver can navigate to this pin. Only this order uses it.'):(sw?'Tumia ukiwa mahali ambapo bidhaa zitapokelewa.':'Use only if you are at the delivery address. Your pin helps the driver navigate.')}</p>
      {!value&&<button type="button" disabled={locating||disabled} onClick={locate} className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-primary disabled:opacity-50">{locating?<Loader2 className="size-4 motion-safe:animate-spin"/>:<Navigation className="size-4"/>}{locating?(sw?'Inatafuta…':'Locating…'):(sw?'Tumia eneo langu':'Use my location')}</button>}
      {error&&<p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    </div>{value&&<button type="button" disabled={disabled} onClick={clear} aria-label={sw?'Ondoa eneo la GPS':'Remove delivery pin'} className="grid size-10 shrink-0 place-items-center rounded-lg border border-border"><X className="size-4"/></button>}</div>
  </div>
}
