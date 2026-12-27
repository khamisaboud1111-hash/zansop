'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'
import {useEffect,useRef,useState} from 'react'
import type {Map as LeafletMap,Marker} from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {useLangStore} from '@/store'
import type {MapPoint} from '@/components/admin/mapPoint'

interface Props{
 deliveryId:string
 pickupLocation:MapPoint
 deliveryLocation:MapPoint|null
 initialRiderLocation?: (MapPoint&{ts?:number})|null
}

export default function LiveDeliveryMap({deliveryId,pickupLocation,deliveryLocation,initialRiderLocation:rider}:Props){
 const ref=useRef<HTMLDivElement>(null)
 const lang = useLangStore(s=>s.lang); const sw = lang === "sw"
 const [map,setMap]=useState<LeafletMap|null>(null)
 const [now,setNow]=useState(Date.now)
 const {lat,lng}=pickupLocation
 const y=deliveryLocation?.lat,x=deliveryLocation?.lng
 useEffect(()=>{
 const timer=setInterval(()=>setNow(Date.now()),5000)
 return()=>clearInterval(timer)
 },[])
 useEffect(()=>{
 let ended=false,instance:LeafletMap|undefined
 import('leaflet').then(({default:L})=>{
 if(!ref.current||ended)return
 const m=instance=L.map(ref.current,{scrollWheelZoom:false}).setView([lat,lng],14)
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',maxZoom:19}).addTo(m)
 const pin=(pos:[number,number],label:string,color:string)=>L.circleMarker(pos,{color:'white',weight:3,radius:8,fillColor:color,fillOpacity:1}).addTo(m).bindTooltip(label)
 pin([lat,lng],marketplaceCopy(lang,"Store","Duka"),'#d85b16')
 if(y!=null&&x!=null){pin([y,x],marketplaceCopy(lang,"Destination","Anwani"),'#09493f');m.fitBounds([[lat,lng],[y,x]],{padding:[38,38],maxZoom:16})}
 setMap(m)
 })
 return()=>{ended=true;instance?.remove();setMap(null)}
 },[lat,lng,y,x,deliveryId,sw])
 const age=rider?.ts==null?null:Math.max(0,Math.floor((now-rider.ts)/1000))
 const visible=!!rider&&(age==null||age<120)
 const ry=rider?.lat,rx=rider?.lng
 useEffect(()=>{
 if(!map||!visible||ry==null||rx==null)return
 let ended=false,marker:Marker|undefined
 import('leaflet').then(({default:L})=>{
 if(ended)return
 marker=L.marker([ry,rx],{title:marketplaceCopy(lang,"Rider","Dereva"),icon:L.divIcon({className:'rounded-full border-[3px] border-white bg-blue-600 shadow-lg',iconSize:[20,20]})}).addTo(map)
 if(!map.getBounds().contains([ry,rx]))map.fitBounds([[lat,lng],[ry,rx],...(y!=null&&x!=null?[[y,x] as [number,number]]:[])],{padding:[28,28],animate:false})
 })
 return()=>{ended=true;marker?.remove()}
 },[map,visible,ry,rx,lat,lng,x,y,sw])
 return <div><div ref={ref} className="relative z-0 h-72 w-full overflow-hidden rounded-2xl border border-border sm:h-[420px]"/>
 <p className="mt-2 text-sm font-medium">{visible?(marketplaceCopy(lang,"Last known rider position","Eneo la mwisho la dereva"))+(age===null?'':marketplaceCopy(lang,' · {n}s ago',' · sekunde {n} zilizopita',{n:age})):(marketplaceCopy(lang,"Waiting for rider location","Tunasubiri eneo la dereva"))}</p></div>
}
