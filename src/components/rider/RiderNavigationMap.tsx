'use client'

import { riderCopy } from '@/i18n/rider-copy'

import { useEffect, useRef, useState, useCallback } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LocateFixed, MapPin, RefreshCw } from 'lucide-react'
import type { Language } from '@/i18n/translations'
import { coordinate, routeRequestUrl, type Coordinate, type RouteState } from './navigation'
import { SCOOTER_VECTOR } from './scooter'

interface Props {
  riderLocation: Coordinate | null
  routeOrigin: Coordinate | null
  destination: Coordinate | null
  online: boolean
  onRouteState: (state: RouteState) => void
  lang: Language
  presentation?: 'navigation' | 'drive'
  overview?: Coordinate | null
  riderHeading?: number | null
}

const icons = {
  rider: L.divIcon({
    className: 'rider-live-marker',
    html: '<span style="display:block;background:#0284c7;width:20px;height:20px;border-radius:50%;border:3px solid white;box-shadow:0 0 0 5px #0284c744,0 2px 8px #0005"></span>',
    iconSize: [20,20], iconAnchor: [10,10],
  }),
  scooter:L.divIcon({className:'rider-scooter-marker',html:SCOOTER_VECTOR,iconSize:[40,54],iconAnchor:[20,27]}),
  destination: L.divIcon({
    className: 'rider-destination-marker',
    html: '<span style="display:block;background:#007a51;width:20px;height:20px;border:3px solid white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 8px #0005"></span>',
    iconSize: [20,20], iconAnchor:[10,19],
  }),
}

type OsrmResult = {
  code: string
  routes?: Array<{ distance: number; duration: number; geometry?: { coordinates?: unknown[] } }>
}

export function RiderNavigationMap({ riderLocation, routeOrigin, destination, online, onRouteState, lang, presentation='navigation', overview=null, riderHeading=null }: Props) {
  const host = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const zoomControlRef = useRef<L.Control.Zoom | null>(null)
  const riderMarker = useRef<L.Marker | null>(null)
  const destinationMarker = useRef<L.Marker | null>(null)
  const line = useRef<L.Polyline | null>(null)
  const pending = useRef<AbortController | null>(null)
  const lastRequest = useRef<{ start: Coordinate; end: Coordinate; time: number } | null>(null)
  const routeFitKey = useRef<string | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const [mapUnavailable, setMapUnavailable] = useState(false)
  const [tileError, setTileError] = useState(false)
  const [following, setFollowing] = useState(true)
  const [retry, setRetry] = useState(0)

  const riderLat = riderLocation?.lat, riderLng = riderLocation?.lng
  const originLat = routeOrigin?.lat, originLng = routeOrigin?.lng
  const destLat = destination?.lat, destLng = destination?.lng
  const center = riderLocation ?? destination ?? overview
  const hasCenter = center !== null

  function clearLine() {
    line.current?.remove()
    line.current = null
  }

  // No default coordinates: initialize only after a valid rider/destination is known.
  useEffect(() => {
    if (!hasCenter || !center || !host.current) return
    let map: L.Map | null = null
    let observer: ResizeObserver | null = null
    try {
      map = L.map(host.current, {zoomControl: false}).setView([center.lat,center.lng], 15)
      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      })
      tiles.on('tileerror', () => setTileError(true))
      tiles.on('tileload', () => setTileError(false))
      tiles.addTo(map)
      zoomControlRef.current = L.control.zoom({position:presentation==='drive'?'bottomright':'topright'}).addTo(map)
      map.on('dragstart', () => setFollowing(false))
      mapRef.current = map
      setMapReady(true)
      setMapUnavailable(false)
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => map?.invalidateSize({pan:false}))
        observer.observe(host.current)
      }
    } catch {
      map?.remove()
      setMapUnavailable(true)
    }
    return () => {
      observer?.disconnect()
      pending.current?.abort()
      pending.current = null
      lastRequest.current = null
      routeFitKey.current = null
      map?.remove()
      zoomControlRef.current = null
      mapRef.current = null
      riderMarker.current = null
      destinationMarker.current = null
      line.current = null
      setMapReady(false)
    }
    // Map survives movement; the following effect updates marker positions.
  }, [hasCenter]) // eslint-disable-line react-hooks/exhaustive-deps

  const fitRoute = useCallback(() => {
    const map = mapRef.current
    if (!map) return
    const points = [coordinate(riderLat,riderLng), coordinate(destLat,destLng)].filter((p): p is Coordinate => p !== null)
    if (points.length === 2) {
      map.fitBounds(L.latLngBounds(points.map(p => L.latLng(p.lat,p.lng))), {padding:[42,42], maxZoom:17, animate:false})
    } else if (points.length === 1) {
      map.setView([points[0].lat,points[0].lng], 16, {animate:false})
    } else if (overview) {
      map.setView([overview.lat,overview.lng],12,{animate:false})
    }
  }, [riderLat,riderLng,destLat,destLng,overview?.lat,overview?.lng])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    function updateMarker(ref: typeof riderMarker, point: Coordinate | null, icon: L.DivIcon, title: string) {
      if (!point) { ref.current?.remove(); ref.current = null; return }
      if (ref.current) {
        ref.current.setLatLng([point.lat,point.lng])
        ref.current.options.title = title
        ref.current.options.alt = title
        const marker = ref.current.getElement()
        marker?.setAttribute('title',title)
        marker?.setAttribute('aria-label',title)
      }
      else ref.current = L.marker([point.lat,point.lng],{icon, title, alt:title}).addTo(map!)
    }
    const rider = coordinate(riderLat,riderLng)
    const dest = coordinate(destLat,destLng)
    updateMarker(riderMarker,rider,presentation==='drive'?icons.scooter:icons.rider,riderCopy(lang,'Your location'))
    if(presentation==='drive'){const svg=riderMarker.current?.getElement()?.querySelector('svg');if(svg)svg.style.transform=riderHeading!==null&&Number.isFinite(riderHeading)?`rotate(${riderHeading}deg)`:'none'}
    updateMarker(destinationMarker,dest,icons.destination,riderCopy(lang,'Next stop'))
    const key = `${destLat},${destLng}:${Boolean(rider)}`
    if (routeFitKey.current !== key) {
      routeFitKey.current = key
      setFollowing(true)
      fitRoute()
    } else if (following && rider && !map.getBounds().contains(L.latLng(rider.lat,rider.lng))) {
      map.panTo([rider.lat,rider.lng], {animate:false})
    }
  }, [riderLat,riderLng,destLat,destLng,mapReady,following,fitRoute,lang,presentation,riderHeading])

  useEffect(() => {
    const controls = zoomControlRef.current?.getContainer()
    for (const [selector,key] of [['.leaflet-control-zoom-in','Zoom in'],['.leaflet-control-zoom-out','Zoom out']] as const) {
      const button = controls?.querySelector(selector)
      const label = riderCopy(lang,key)
      button?.setAttribute('title',label)
      button?.setAttribute('aria-label',label)
    }
  },[lang,mapReady])

  useEffect(() => {
    const start = coordinate(originLat,originLng)
    const end = coordinate(destLat,destLng)
    if (!online || !end || !start) {
      pending.current?.abort()
      pending.current = null
      lastRequest.current = null
      clearLine()
      onRouteState({status: !online?'offline':!end?'missing_destination':'waiting'})
      return
    }
    const requestUrl=routeRequestUrl(start,end)
    if (!requestUrl) { pending.current?.abort();pending.current=null;lastRequest.current=null;clearLine();onRouteState({status:'not_configured'});return }
    if (!mapReady) {
      onRouteState({status: mapUnavailable?'error':'routing'})
      return
    }
    const previous = lastRequest.current
    const destinationChanged = !previous || end.lat !== previous.end.lat || end.lng !== previous.end.lng
    const moved = !previous || Math.abs(start.lat - previous.start.lat) > 0.0004 || Math.abs(start.lng - previous.start.lng) > 0.0004
    if (!destinationChanged && !(moved && previous && Date.now()-previous.time >= 12000)) return
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    lastRequest.current = {start,end,time:Date.now()}
    clearLine()
    onRouteState({status:'routing'})
    let timedOut = false
    const timeout = setTimeout(() => { timedOut=true; controller.abort() }, 12000)
    async function loadRoute() {
      try {
        const res = await fetch(requestUrl!, {signal:controller.signal})
        if (!res.ok) throw new Error('route unavailable')
        const body = await res.json() as OsrmResult
        const route = body.routes?.[0]
        const points = route?.geometry?.coordinates?.map(raw => Array.isArray(raw)?coordinate(raw[1],raw[0]):null)
        if (body.code !== 'Ok' || !route || !Number.isFinite(route.distance) || !Number.isFinite(route.duration) || route.distance<0 || route.duration<0 || !points || points.length<2 || points.some(p => !p)) throw new Error('invalid route')
        const map = mapRef.current
        if (pending.current!==controller || controller.signal.aborted || !map) return
        line.current = L.polyline((points as Coordinate[]).map(p=>[p.lat,p.lng]), { color:presentation==='drive'?'#202124':'#007a51',weight:6,opacity:0.9,lineCap:'round' }).addTo(map)
        onRouteState({status:'ready',distanceMeters:route.distance,durationSeconds:route.duration})
      } catch {
        if (pending.current===controller && (!controller.signal.aborted || timedOut)) onRouteState({status:'error'})
      } finally {
        clearTimeout(timeout)
        if (pending.current===controller) pending.current=null
      }
    }
    void loadRoute()
  }, [originLat,originLng,destLat,destLng,online,mapReady,mapUnavailable,retry,onRouteState,presentation])

  useEffect(() => () => { pending.current?.abort(); pending.current=null }, [])

  return (
    <div className={`relative h-full w-full bg-[#e4e8e6] isolate overflow-hidden ${presentation==='drive'?'[&_.leaflet-tile-pane]:saturate-[.65]':''}`}>
      <div ref={host} aria-label={riderCopy(lang,'Delivery navigation map')} className="absolute inset-0 z-0 h-full w-full" />
      {(!hasCenter || mapUnavailable) && <div className="absolute inset-0 grid place-items-center p-8 text-center text-neutral-700">
        <div><MapPin className="w-9 h-9 mx-auto mb-3 text-neutral-500"/><p className="font-semibold">{riderCopy(lang,'Map location not available yet')}</p></div>
      </div>}
      {mapReady && <div className={`absolute z-[500] flex flex-col items-start gap-2 ${presentation==='drive'?'bottom-8 left-3':'top-3 left-3'}`}>
        <button type="button" onClick={() => { setFollowing(true); fitRoute() }} className="flex min-h-12 items-center gap-2 rounded-2xl shadow-md border border-white/90 bg-white/95 backdrop-blur-xl px-3 text-neutral-900 font-semibold text-sm transition-transform motion-reduce:transform-none motion-safe:active:scale-95" aria-label={riderCopy(lang,'Recenter map')} aria-pressed={following}><LocateFixed className="w-5 h-5 text-emerald-700"/><span className={presentation==='drive'?'sr-only':''}>{riderCopy(lang,'Recenter')}</span></button>
        {routeOrigin && destination && online && <button type="button" className="flex min-h-11 items-center gap-2 rounded-xl shadow-md border border-neutral-200 bg-white px-3 text-neutral-900 text-sm font-medium" onClick={() => { lastRequest.current=null; setRetry(n=>n+1) }}><RefreshCw className="w-4 h-4"/>{riderCopy(lang,'Refresh route')}</button>}
      </div>}
      {tileError && <p role="status" className="absolute top-[88px] left-3 z-[500] rounded-md bg-white/95 px-3 py-2 text-xs font-medium text-neutral-800 shadow">{riderCopy(lang,'Some map tiles could not load.')}</p>}
    </div>
  )
}
