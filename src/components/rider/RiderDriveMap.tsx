'use client'

import dynamic from 'next/dynamic'
import { useEffect,useState } from 'react'
import { MapPin } from 'lucide-react'
import { riderCopy,riderT } from '@/i18n/rider-copy'
import type { Language } from '@/i18n/translations'
import { formatTZS } from '@/utils'
import type { Coordinate,RouteState } from './navigation'

const LiveMap=dynamic(()=>import('./RiderNavigationMap').then(m=>m.RiderNavigationMap),{
  ssr:false,loading:()=> <div className="h-full w-full bg-[#e4e8e6] motion-safe:animate-pulse"/>
})

// Public geographic overview, not a rider position or an inferred address.
const ZANZIBAR_OVERVIEW:Coordinate={lat:-6.165,lng:39.200}
export type RiderMapPosition={point:Coordinate;accuracy:number;heading:number|null}

interface Props {
  lang:Language
  name?:string
  isOnline?:boolean
  todayEarnings?:number
  position?:RiderMapPosition|null
  pickup?:Coordinate|null
}

export function RiderDriveMap({lang,name,isOnline,todayEarnings,position,pickup=null}:Props) {
  const [route,setRoute]=useState<RouteState>({status:'waiting'})
  const [connected,setConnected]=useState(true)
  useEffect(()=>{
    const update=()=>setConnected(navigator.onLine)
    update()
    window.addEventListener('online',update);window.addEventListener('offline',update)
    return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update)}
  },[])
  const actualPoint=position?.point??null
  const origin=position&&position.accuracy<=100?position.point:null
  return <div className="relative flex-1 min-h-0 h-full isolate bg-[#e4e8e6]">
    <LiveMap lang={lang} riderLocation={actualPoint} routeOrigin={origin} destination={pickup}
      online={Boolean(isOnline)&&connected} presentation="drive" overview={ZANZIBAR_OVERVIEW}
      riderHeading={position?.heading??null} onRouteState={setRoute}/>
    <div className="absolute top-3 left-3 right-3 z-[600] rounded-[20px] border border-white/90 bg-white/95 backdrop-blur-xl shadow-[0_8px_28px_rgba(22,31,39,.15)] px-3 py-2.5 flex items-center gap-3 text-[#18212a]">
      <div className="w-10 h-10 shrink-0 rounded-full grid place-items-center bg-gradient-to-br from-[#dceeff] to-[#bad8f6] text-[#2461a8] border border-white font-bold text-sm">{name?.trim().charAt(0).toUpperCase()||'Z'}</div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-neutral-500 font-medium truncate">{name||riderCopy(lang,'Driver')}</p>
        {isOnline!==undefined&&<p className="text-sm font-bold flex items-center gap-1.5"><span aria-hidden className={`w-2 h-2 rounded-full shrink-0 ${isOnline&&connected?'bg-[#68863b] motion-safe:animate-pulse':'bg-neutral-400'}`}/>{isOnline?(connected?riderT('online',lang):riderCopy(lang,'Connection lost')):riderT('offline',lang)}</p>}
      </div>
      {typeof todayEarnings==='number'&&Number.isFinite(todayEarnings)&&<div className="text-end shrink-0"><p className="text-[11px] text-neutral-500">{riderT('todayEarnings',lang)}</p><p className="font-bold text-base tabular-nums leading-tight">{formatTZS(todayEarnings,lang)}</p></div>}
    </div>
    {actualPoint&&pickup&&(route.status==='not_configured'||route.status==='error'||route.status==='offline'||!origin)&&<div className="absolute left-3 top-[80px] z-[600] max-w-[calc(100%_-_24px)] bg-white/95 rounded-xl shadow-sm border border-white/90 p-2 flex gap-1.5 items-center text-neutral-700 font-medium text-[11px]">
      <MapPin aria-hidden className="w-3.5 h-3.5 shrink-0 text-[#2872bc]"/>{!origin?riderCopy(lang,'Weak GPS; showing pickup only.'):riderCopy(lang,'Road route unavailable; pickup is pinned.')}
    </div>}
    {!actualPoint&&<div className="absolute left-3 top-[80px] z-[600] max-w-[calc(100%_-_24px)] bg-white/95 rounded-xl shadow-sm border border-white/90 p-2 flex gap-1.5 items-center text-neutral-700 font-medium text-[11px]">
      <MapPin aria-hidden className="w-3.5 h-3.5 shrink-0 text-[#2872bc]"/>{pickup?riderCopy(lang,'Pickup shown; your GPS is unavailable.'):riderCopy(lang,'Zanzibar overview · GPS unavailable')}
    </div>}
  </div>
}
