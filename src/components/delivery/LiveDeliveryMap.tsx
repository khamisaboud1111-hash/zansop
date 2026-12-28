'use client'

import { Crosshair, MapPin } from 'lucide-react'
import { useEffect,useRef,useState,useCallback } from 'react'
import type { Map as LeafletMap, Marker, LatLngTuple, Polyline } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {useLangStore} from '@/store'
import {orderCopy} from '@/components/order/orderPresentation'
import { buyerRouteUrl,decodeRoadRoute,type RoadRoute } from './buyerRoadRoute'
import type { DeliveryLeg } from '@/components/rider/navigation'
import type {MapPoint} from '@/components/admin/mapPoint'

interface Props{
 deliveryId:string
 pickupLocation:MapPoint
 deliveryLocation:MapPoint|null
 initialRiderLocation?: (MapPoint&{ts?:number})|null
 /** Buyer's map-first presentation; default keeps the shared admin map layout. */
 compact?:boolean
 routeLeg?:DeliveryLeg
}

export default function LiveDeliveryMap({deliveryId,pickupLocation,deliveryLocation,initialRiderLocation:rider,compact=false,routeLeg}:Props){
 const ref=useRef<HTMLDivElement>(null)
 const lang=useLangStore(s=>s.lang)
 const co=(en:string,sw:string,fr:string,ar:string)=>orderCopy(lang,en,sw,fr,ar)
 const [map,setMap]=useState<LeafletMap|null>(null)
 const [failed,setFailed]=useState(false)
 const [tileError,setTileError]=useState(false)
 const [route,setRoute]=useState<{url:string;route:RoadRoute}|null>(null)
 const [routeUnavailable,setRouteUnavailable]=useState(false)
 const [now,setNow]=useState(Date.now)
 const markerRef=useRef<Marker|null>(null)
 const {lat,lng}=pickupLocation
 const y=deliveryLocation?.lat,x=deliveryLocation?.lng
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),5000); return()=>clearInterval(timer)},[])
 useEffect(()=>{
  let ended=false,instance:LeafletMap|undefined,observer:ResizeObserver|undefined
  setFailed(false);setTileError(false)
  import('leaflet').then(({default:L})=>{
   if(!ref.current||ended)return
   const m=instance=L.map(ref.current,{scrollWheelZoom:false,zoomControl:!compact}).setView([lat,lng],14)
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',maxZoom:19}).on('tileerror',()=>setTileError(true)).addTo(m)
   const pin=(pos:LatLngTuple,label:string,color:string,icon:string)=>L.marker(pos,{title:label,icon:L.divIcon({className:'',html:`<span style="display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:${color};color:white;border:3px solid white;box-shadow:0 3px 8px #0003">${icon}</span>`,iconSize:[34,34]})}).addTo(m).bindTooltip(label)
   pin([lat,lng],orderCopy(lang,'Store','Duka','Magasin','المتجر'),'#b45b31','<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9l2-5h12l2 5v10H4z"/><path d="M4 9h16M10 19v-6h4v6"/></svg>')
   if(y!=null&&x!=null){pin([y,x],orderCopy(lang,'Destination','Anwani','Destination','الوجهة'),'#17483c','<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22s7-6 7-13A7 7 0 0 0 5 9c0 7 7 13 7 13Z"/><circle cx="12" cy="9" r="2.5"/></svg>');m.fitBounds([[lat,lng],[y,x]],{padding:[42,42],maxZoom:16,animate:false})}
   if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(()=>m.invalidateSize({pan:false}));observer.observe(ref.current)}
   setMap(m)
  }).catch(()=>{if(!ended)setFailed(true)})
  return()=>{ended=true;observer?.disconnect();markerRef.current=null;instance?.remove();setMap(null)}
 },[lat,lng,y,x,deliveryId,lang,compact])
 const age=rider?.ts==null?null:Math.max(0,Math.floor((now-rider.ts)/1000))
 const visible=!!rider&&(age==null||age<120)
 const ry=rider?.lat,rx=rider?.lng
 // Only the buyer's authorized, fresh assignment can request a road route.
 // The helper rejects unconfigured/public-demo providers, and never draws a direct line.
 const roadUrl=compact?buyerRouteUrl(rider,routeLeg,pickupLocation,deliveryLocation,now):null
 const routeTick=Math.floor((rider?.ts??0)/60000)
 const displayedRoute=roadUrl&&route?.url===roadUrl?route.route:null
 useEffect(()=>{
  setRoute(null);setRouteUnavailable(false)
  if(!roadUrl||!map)return
  const controller=new AbortController()
  let ended=false
  const timeout=setTimeout(()=>controller.abort(),12000)
  fetch(roadUrl,{signal:controller.signal,cache:'no-store'}).then(async response=>{
   if(!response.ok)throw new Error('route unavailable')
   const decoded=decodeRoadRoute(await response.json())
   if(!decoded)throw new Error('invalid route')
   if(!ended&&!controller.signal.aborted)setRoute({url:roadUrl,route:decoded})
  }).catch(()=>{if(!ended)setRouteUnavailable(true)}).finally(()=>clearTimeout(timeout))
  return()=>{ended=true;controller.abort();clearTimeout(timeout)}
 },[roadUrl,map,routeTick])
 useEffect(()=>{
  if(!map||!displayedRoute)return
  let ended=false,line:Polyline|undefined
  import('leaflet').then(({default:L})=>{
   if(ended)return
   line=L.polyline(displayedRoute.points.map(p=>[p.lat,p.lng]),{color:'#287a4a',weight:6,opacity:.9,lineCap:'round'}).addTo(map)
  }).catch(()=>{})
  return()=>{ended=true;line?.remove()}
 },[map,displayedRoute])
 const fit=useCallback(()=>{
  if(!map)return
  const points:LatLngTuple[]=[[lat,lng]]
  if(y!=null&&x!=null)points.push([y,x])
  if(visible&&ry!=null&&rx!=null)points.push([ry,rx])
  if(displayedRoute)points.push(...displayedRoute.points.map((p):LatLngTuple=>[p.lat,p.lng]))
  if(points.length===1)map.setView(points[0],14,{animate:false})
  else map.fitBounds(points,{padding:[42,42],maxZoom:16,animate:false})
 },[map,lat,lng,x,y,visible,ry,rx,displayedRoute])
 useEffect(()=>{
  if(!map)return
  if(!visible||ry==null||rx==null){markerRef.current?.remove();markerRef.current=null;return}
  if(markerRef.current){markerRef.current.setLatLng([ry,rx]);return}
  let ended=false
  import('leaflet').then(({default:L})=>{
   if(ended)return
   markerRef.current=L.marker([ry,rx],{title:orderCopy(lang,'Rider','Dereva','Livreur','المندوب'),icon:L.divIcon({className:'',html:'<span style="display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#143e35;color:white;border:3px solid white;box-shadow:0 4px 12px #0005"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M9 17.5h4L16 8h3M11 5h4l2 3M7 10h6l3 7"/></svg></span>',iconSize:[38,38]})}).addTo(map)
   if(!map.getBounds().contains([ry,rx]))fit()
  }).catch(()=>{})
  return()=>{ended=true}
 },[map,visible,ry,rx,lang,fit])
 return <div className={compact?'relative':''}>
  <div className="relative">
   <div ref={ref} aria-label={co('Delivery map','Ramani ya usafirishaji','Carte de livraison','خريطة التوصيل')} className={`relative z-0 w-full overflow-hidden bg-muted ${compact?'h-[43vh] min-h-[270px] max-h-[430px] rounded-t-[24px] sm:h-[410px]':'h-72 rounded-2xl border border-border sm:h-[420px]'}`}/>
   {failed&&<div className="absolute inset-0 z-10 grid place-items-center bg-card p-6 text-center text-sm text-muted-foreground"><div><MapPin className="mx-auto mb-2 size-8"/>{co('Map unavailable. Delivery status is still available.','Ramani haipatikani. Hali ya agizo bado inaonekana.','Carte indisponible. Le statut reste accessible.','الخريطة غير متاحة. حالة الطلب لا تزال متاحة.')}</div></div>}
   {compact&&displayedRoute&&<div className="absolute start-4 top-4 z-[400] max-w-[180px] rounded-2xl bg-card px-4 py-3 text-foreground shadow-md">
     <p className="text-2xl font-bold tabular-nums">{Math.ceil(displayedRoute.durationSeconds/60)} <span className="text-sm font-medium">{co('min','dak','min','د')}</span></p>
     <p className="text-xs text-muted-foreground">{routeLeg==='to_pickup'?co('Estimated to store','Makadirio hadi dukani','Estimation jusqu’au magasin','الوقت المقدر للمتجر'):co('Estimated to destination','Makadirio hadi unakoelekea','Estimation jusqu’à destination','الوقت المقدر للوجهة')}</p>
   </div>}
   {tileError&&!failed&&<p className="absolute bottom-7 start-3 end-3 z-[350] rounded-lg bg-card/95 p-2 text-xs text-muted-foreground" role="status">{co('Some map tiles could not load.','Sehemu za ramani hazijapakia.','Certaines tuiles de la carte n’ont pas chargé.','تعذر تحميل بعض أجزاء الخريطة.')}</p>}
   {!failed&&map&&<button type="button" onClick={fit} aria-label={co('Recenter map','Rudisha ramani katikati','Recentrer la carte','إعادة توسيط الخريطة')} className="absolute end-4 top-4 z-[400] grid size-11 place-items-center rounded-full bg-card text-foreground shadow-md focus-visible:ring-2 focus-visible:ring-emerald-700"><Crosshair className="size-5" aria-hidden/></button>}
  </div>
  <div className={compact?'px-4 pt-3 pb-1 text-xs text-muted-foreground':'mt-2 text-sm font-medium'} role="status">
    {visible?co('Last known rider position','Eneo la mwisho la dereva','Dernière position connue du livreur','آخر موقع معروف للمندوب')+(age===null?'':co(` · ${age}s ago`,` · sekunde ${age} zilizopita`,` · il y a ${age}s`,` · منذ ${age} ث`)):co('Waiting for rider location','Tunasubiri eneo la dereva','En attente de la position du livreur','في انتظار موقع المندوب')}
    {compact&&<p className="mt-1">{displayedRoute?co('Travel time is an estimate and may change.','Muda wa safari ni makadirio na unaweza kubadilika.','Le temps de trajet est une estimation et peut changer.','وقت الرحلة تقديري وقد يتغير.'):routeUnavailable?co('Road route unavailable; only reported locations are shown.','Njia haipatikani; maeneo yaliyopatikana pekee yanaonekana.','Itinéraire indisponible ; seules les positions signalées sont affichées.','المسار غير متاح؛ تظهر المواقع المسجّلة فقط.'):co('Map shows reported locations; route not available yet.','Ramani inaonyesha maeneo yaliyopatikana; njia bado haipatikani.','La carte affiche les positions signalées ; itinéraire indisponible.','تعرض الخريطة المواقع المسجّلة؛ المسار غير متاح بعد.')}</p>}
  </div>
 </div>
}
