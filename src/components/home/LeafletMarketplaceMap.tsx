'use client'

import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from 'react'
import { Maximize, Minimize, MapPin, Satellite, Layers, Home, Loader2 } from 'lucide-react'
import 'leaflet/dist/leaflet.css'
import type * as Leaflet from 'leaflet'

export interface SellerPin {
  id: string
  store_name: string
  store_slug: string
  logo_url: string | null
  average_rating: number
  location_label: string | null
  latitude: number
  longitude: number
}

export interface LeafletMapHandle {
  refresh: () => void
  flyToZanzibar: () => void
}

// Main island (Unguja) is the primary view. The archipelago bounds below only
// cap how far the user can pan, so Pemba stays reachable to the north.
const UNGUJA_BOUNDS: [[number, number], [number, number]] = [
  [-6.55, 39.02],
  [-5.68, 39.62],
]
const ARCHIPELAGO_BOUNDS: [[number, number], [number, number]] = [
  [-6.9, 38.9],
  [-4.6, 39.9],
]
const ZANZIBAR_CENTER: [number, number] = [-6.1659, 39.2026]

type LayerKey = 'streets' | 'satellite'

const LeafletMarketplaceMap = forwardRef<LeafletMapHandle, { pins: SellerPin[]; fill?: boolean }>(
  function LeafletMarketplaceMap({ pins, fill = false }, ref) {
    const lang=useLangStore(s=>s.lang)
    const words=(en:string,sw:string)=>marketplaceCopy(lang,en,sw)
    const mapRef = useRef<HTMLDivElement | null>(null)
    const leafletMapRef = useRef<Leaflet.Map | null>(null)
    const leafletRef = useRef<typeof Leaflet | null>(null)
    const streetsLayerRef = useRef<Leaflet.TileLayer | null>(null)
    const satelliteLayerRef = useRef<Leaflet.TileLayer | null>(null)
    const containerRef = useRef<HTMLDivElement | null>(null)
    const userMarkerRef = useRef<Leaflet.Marker | null>(null)
    const [layer, setLayer] = useState<LayerKey>('streets')
    const [tilesReady, setTilesReady] = useState(false)
    const [isFullscreen, setIsFullscreen] = useState(false)
    const [expanded, setExpanded] = useState(false)
    const [notice, setNotice] = useState<string | null>(null)

    useEffect(() => {
      let map: Leaflet.Map | undefined
      let observer: ResizeObserver | undefined
      let cancelled = false
      let tileTimer: ReturnType<typeof setTimeout> | undefined
      let hasLoadedTile = false
      let satelliteLayer: Leaflet.TileLayer

      async function init() {
        const L = (await import('leaflet')).default
        if (cancelled || !mapRef.current || leafletMapRef.current) return
        leafletRef.current = L
        setTilesReady(false)

        map = L.map(mapRef.current, {
          scrollWheelZoom: true,
          dragging: true,
          touchZoom: true,
          doubleClickZoom: true,
          boxZoom: true,
          keyboard: true,
          zoomControl: false,
          minZoom: 9,
          maxZoom: 19,
          maxBounds: ARCHIPELAGO_BOUNDS,
          maxBoundsViscosity: 0.8,
          preferCanvas: true, // Use canvas renderer for better performance
        })
        leafletMapRef.current = map

        // The official street tiles use browser HTTP caching and visible attribution.
        const primaryLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
          maxZoom: 19,
        })

        // Preserve the existing optional imagery layer.
        satelliteLayer = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          {
            attribution: 'Tiles &copy; Esri | Source: Esri, Maxar, Earthstar Geographics',
            maxZoom: 19,
            maxNativeZoom: 17,
          }
        )

        streetsLayerRef.current = primaryLayer
        satelliteLayerRef.current = satelliteLayer
        const watchTiles = (tileLayer: Leaflet.TileLayer) => {
          let loaded = 0
          let failed = 0
          tileLayer.on('loading', () => { loaded = 0; failed = 0 })
          tileLayer.on('tileload', () => { loaded++; hasLoadedTile = true; if (!cancelled) setTilesReady(true) })
          tileLayer.on('tileerror', () => { failed++ })
          tileLayer.on('load', () => {
            if (cancelled || !map?.hasLayer(tileLayer)) return
            setTilesReady(true)
            if (!loaded && failed) setNotice('tiles')
            else setNotice(previous => previous==='tiles' ? null : previous)
          })
        }
        watchTiles(primaryLayer)
        watchTiles(satelliteLayer)
        primaryLayer.addTo(map)
        tileTimer = setTimeout(() => {
          if (!cancelled && !hasLoadedTile) {
            setTilesReady(true)
            setNotice('tiles')
          }
        }, 8000)

        // Initial view
        if (mapRef.current.clientHeight > 0) {
          map.fitBounds(UNGUJA_BOUNDS)
        } else {
          map.setView(ZANZIBAR_CENTER, 10)
        }

        L.control.zoom({ position: 'topleft', zoomInTitle: words('Zoom in','Kuza ramani'), zoomOutTitle: words('Zoom out','Punguza ramani') }).addTo(map)
        L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map)

        // Seller pins
        pins.forEach((pin) => {
          const initial = escapeHtml((pin.store_name.trim()[0] || 'S').toUpperCase())
          const icon = L.divIcon({
            className: '',
            html: `<div style="width:26px;height:26px;border-radius:50%;background:#14b8a6;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:800;transform:translateY(-7px)">${initial}</div>`,
            iconSize: [26, 34],
            iconAnchor: [13, 34],
          })
          const marker = L.marker([pin.latitude, pin.longitude], { icon }).addTo(map!)
          marker.bindPopup(
            `<div style="min-width:160px">
              <div style="font-weight:700;font-size:13px;margin-bottom:2px">${escapeHtml(pin.store_name)}</div>
              <div style="font-size:12px;color:#777;margin-bottom:6px">⭐ ${pin.average_rating?.toFixed(1) ?? '0.0'}${pin.location_label ? ' 📍 ' + escapeHtml(pin.location_label) : ''}</div>
              <a href="/sellers/${encodeURIComponent(pin.store_slug)}" style="font-size:12px;font-weight:600;color:#1da8ab">${escapeHtml(words('Visit store','Tembelea duka'))} →</a>
            </div>`
          )
        })

        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(() => map?.invalidateSize({pan:false}))
          observer.observe(mapRef.current)
        }
      }

      void init().catch(() => {
        if (!cancelled) { setTilesReady(true); setNotice('tiles') }
      })

      return () => {
        cancelled = true
        observer?.disconnect()
        if (tileTimer) clearTimeout(tileTimer)
        leafletRef.current = null
        userMarkerRef.current = null
        if (leafletMapRef.current) {
          leafletMapRef.current.remove()
          leafletMapRef.current = null
        }
      }
    }, [pins, lang])

    useImperativeHandle(ref, () => ({
      refresh() {
        const map = leafletMapRef.current
        if (!map) return
        map.invalidateSize()
        map.fitBounds(UNGUJA_BOUNDS)
      },
      flyToZanzibar() {
        leafletMapRef.current?.flyToBounds(UNGUJA_BOUNDS)
      },
    }))

    // Swap between the real street map and real satellite imagery.
    useEffect(() => {
      const map = leafletMapRef.current
      if (!map) return
      setNotice(null)
      if (layer === 'satellite') {
        streetsLayerRef.current?.remove()
        satelliteLayerRef.current?.addTo(map)
      } else {
        satelliteLayerRef.current?.remove()
        streetsLayerRef.current?.addTo(map)
      }
    }, [layer])

    function resetView() {
      leafletMapRef.current?.flyToBounds(UNGUJA_BOUNDS)
    }

    useEffect(() => {
      const changed = () => {
        setIsFullscreen(document.fullscreenElement === containerRef.current)
        leafletMapRef.current?.invalidateSize({pan:false})
      }
      document.addEventListener('fullscreenchange', changed)
      return () => document.removeEventListener('fullscreenchange', changed)
    }, [])

    async function toggleFullscreen() {
      const el = containerRef.current
      if (!el) return
      if (expanded) { setExpanded(false); return }
      if (document.fullscreenElement === el) { await document.exitFullscreen(); return }
      if (document.fullscreenEnabled && el.requestFullscreen) {
        try { await el.requestFullscreen(); return } catch { /* use the in-page fallback */ }
      }
      setExpanded(true)
    }

    function locateMe() {
      const map = leafletMapRef.current
      if (!map || typeof navigator === 'undefined' || !('geolocation' in navigator)) return
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords
          const L = leafletRef.current
          if (!L || leafletMapRef.current !== map) return
          if (!L.latLngBounds(ARCHIPELAGO_BOUNDS).contains([latitude, longitude])) {
            setNotice('outside')
            return
          }
          map.setView([latitude, longitude], 16)
          if (userMarkerRef.current) map.removeLayer(userMarkerRef.current)
          const icon = L.divIcon({
            className: '',
            html: `<div style="width:22px;height:22px;border-radius:50%;background:#0ea5e9;border:3px solid #fff;box-shadow:0 0 0 6px rgba(14,165,233,.25)"></div>`,
            iconSize: [22, 22],
            iconAnchor: [11, 11],
          })
          userMarkerRef.current = L.marker([latitude, longitude], { icon }).addTo(map)
          setNotice('located')
          setTimeout(() => setNotice(null), 3000)
        },
        () => {
          setNotice('no-location')
          setTimeout(() => setNotice(null), 3000)
        },
        { enableHighAccuracy: true, timeout: 8000 }
      )
    }

    const layerButton = (key: LayerKey, label: string, icon: ReactNode, active: boolean) => (
      <button
        type="button"
        onClick={() => setLayer(key)}
        className={`flex items-center gap-1 min-h-11 px-3 text-xs font-semibold transition-colors ${
          active ? 'bg-teal-500 text-white' : 'text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-700'
        }`}
        aria-pressed={active}
      >
        {icon} {label}
      </button>
    )

    return (
      <div className={fill ? 'relative h-full' : 'relative'}>
        <div ref={containerRef} className={expanded ? 'fixed inset-0 z-[1000] h-[100dvh] w-screen bg-background' : fill ? 'relative h-full' : 'relative'}>
          <div
            ref={mapRef}
            style={{
              background: 'linear-gradient(180deg, #b8dff0 0%, #d8eef7 100%)',
            }}
            className={
              (fill || expanded || isFullscreen)
                ? 'w-full h-full overflow-hidden z-0'
                : 'w-full h-[380px] sm:h-[460px] lg:h-[520px] rounded-2xl overflow-hidden border border-ink-100 dark:border-ink-800 z-0'
            }
          />

          {/* Layer toggle + fullscreen + locate controls */}
          <div className="absolute top-2 right-2 z-[500] flex flex-col gap-1.5 items-end">
            <div className="flex rounded-xl overflow-hidden bg-white dark:bg-ink-800 shadow-card border border-ink-200 dark:border-ink-700">
              {layerButton('streets', t('map',lang), <Layers className="w-3.5 h-3.5" />, layer === 'streets')}
              {layerButton('satellite', words('Satellite','Picha ya satelaiti'), <Satellite className="w-3.5 h-3.5" />, layer === 'satellite')}
            </div>

            <div className="flex rounded-xl overflow-hidden bg-white dark:bg-ink-800 shadow-card border border-ink-200 dark:border-ink-700">
              <button
                type="button"
                onClick={resetView}
                title={words("Show all of Zanzibar","Onyesha Zanzibar yote")}
                aria-label={words("Show all of Zanzibar","Onyesha Zanzibar yote")}
                className="grid size-11 place-items-center text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-700 transition-colors"
              >
                <Home className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={locateMe}
                title={words("Show my location","Onyesha eneo langu")}
                aria-label={words("Show my location","Onyesha eneo langu")}
                className="grid size-11 place-items-center text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-700 transition-colors"
              >
                <MapPin className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen || expanded ? words('Exit fullscreen','Ondoka kwenye skrini kamili') : words('Fullscreen','Skrini kamili')}
                aria-label={isFullscreen || expanded ? words('Exit fullscreen','Ondoka kwenye skrini kamili') : words('Fullscreen','Skrini kamili')}
                className="grid size-11 place-items-center text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-700 transition-colors"
              >
                {isFullscreen || expanded ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Loading indicator until real tiles arrive — never a blank screen */}
          {!tilesReady && (
            <div className="absolute top-2 left-1/2 -translate-x-1/2 z-[500]">
              <p className="flex items-center gap-2 text-xs font-semibold text-ink-700 dark:text-ink-100 bg-white/95 dark:bg-ink-800/95 backdrop-blur-sm border border-ink-200 dark:border-ink-700 rounded-full px-3.5 py-1.5 shadow-card">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
                {words("Loading Zanzibar map…","Inapakia ramani ya Zanzibar…")}
              </p>
            </div>
          )}

          {/* Locate feedback */}
          {notice && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[600] max-w-[90%]">
              <p className="text-xs text-white bg-teal-600 dark:bg-teal-700 rounded-full px-4 py-1.5 shadow-card text-center">
                {notice==='tiles'?words('Map failed to load.','Ramani haijapakiwa.'):notice==='outside'?words('Your location is outside the Zanzibar map.','Eneo lako liko nje ya ramani ya Zanzibar.'):notice==='located'?words('You are shown on the map','Eneo lako limeonyeshwa kwenye ramani'):words('We could not find your location','Imeshindikana kupata eneo lako')}{notice==='tiles' && <button type="button" className="ms-2 min-h-9 underline font-bold" onClick={() => { setNotice(null); (layer === 'streets' ? streetsLayerRef.current : satelliteLayerRef.current)?.redraw() }}>{t("retry",lang)}</button>}
              </p>
            </div>
          )}
        </div>
      </div>
    )
  }
)

export default LeafletMarketplaceMap

function escapeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
}

