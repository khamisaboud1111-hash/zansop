import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ActiveJobOverlay from './ActiveJobOverlay'
import { pointFromPostgis } from './navigation'

vi.mock('@/store',()=>({useLangStore:(selector:(s:{lang:string})=>unknown)=>selector({lang:'en'})}))
const mapCapture=vi.hoisted(()=>({props:null as Record<string,unknown>|null}))
vi.mock('next/dynamic',()=>({default:()=>function MockMap(props:Record<string,unknown>){mapCapture.props=props;return <div data-testid="live-offer-map"/>}}))
const offer={id:'delivery',pickup_address:'Stone Town market',delivery_address:'Long destination address with landmarks',pickup:{lat:-6.163,lng:39.192},delivery_fee:7000,distance_meters:1600,timeout_expires_at:null,status:'pending_dispatch'}

describe('incoming delivery offer',()=>{
  it('shows actual pickup map, confirmed fee, distance, and protects the private dropoff',()=>{
    render(<ActiveJobOverlay offer={offer} onAccept={vi.fn()} onDecline={vi.fn()} driverName="Fixture driver" todayEarnings={8600} isOnline position={{point:{lat:-6.15,lng:39.19},heading:45,accuracy:12}}/>)
    expect(screen.getByRole('dialog')).toHaveClass('h-[100dvh]')
    expect(screen.getByTestId('live-offer-map')).toBeInTheDocument()
    expect(mapCapture.props?.destination).toEqual(offer.pickup)
    expect(mapCapture.props?.routeOrigin).toEqual({lat:-6.15,lng:39.19})
    expect(screen.getByText('Stone Town market')).toBeInTheDocument()
    expect(screen.getByText(/1.6 km/)).toBeVisible()
    expect(screen.getByText('Address available after acceptance')).toBeVisible()
    expect(screen.queryByText('Long destination address with landmarks')).not.toBeInTheDocument()
    expect(screen.getByText(/7,000/)).toBeVisible()
    expect(screen.getByText(/8,600/)).toBeVisible()
    expect(screen.getByRole('button',{name:'Accept'})).toBeEnabled()
  })
  it('uses only a labeled overview, not a guessed rider/pickup pin or route, without actual location data',()=>{
    render(<ActiveJobOverlay offer={{...offer,pickup:null,distance_meters:null}} onAccept={vi.fn()} onDecline={vi.fn()}/>)
    expect(mapCapture.props?.riderLocation).toBeNull()
    expect(mapCapture.props?.destination).toBeNull()
    expect(mapCapture.props?.routeOrigin).toBeNull()
    expect(screen.getByText('Zanzibar overview · GPS unavailable')).toBeVisible()
    expect(screen.queryByText('Approx. distance to pickup')).not.toBeInTheDocument()
  })
  it('does not calculate a route from a weak fix',()=>{
    render(<ActiveJobOverlay offer={offer} onAccept={vi.fn()} onDecline={vi.fn()} position={{point:{lat:-6.15,lng:39.19},heading:null,accuracy:150}}/>)
    expect(mapCapture.props?.riderLocation).toEqual({lat:-6.15,lng:39.19})
    expect(mapCapture.props?.routeOrigin).toBeNull()
  })
  it('blocks repeat taps while claim waits and restores action on failure',async()=>{
    let resolve:(value:boolean)=>void=()=>{}
    const onAccept=vi.fn(()=>new Promise<boolean>(r=>{resolve=r}))
    render(<ActiveJobOverlay offer={offer} onAccept={onAccept} onDecline={vi.fn()}/>)
    fireEvent.click(screen.getByRole('button',{name:'Accept'}))
    expect(screen.getByRole('button',{name:'Decline'})).toBeDisabled()
    expect(onAccept).toHaveBeenCalledTimes(1)
    resolve(false)
    await waitFor(()=>expect(screen.getByRole('alert')).toBeInTheDocument())
    expect(screen.getByRole('button',{name:'Accept'})).toBeEnabled()
  })
  it('uses the actual offer timeout and prevents expired acceptance',async()=>{
    const onAccept=vi.fn()
    render(<ActiveJobOverlay offer={{...offer,timeout_expires_at:new Date(Date.now()-1000).toISOString()}} onAccept={onAccept} onDecline={vi.fn()}/>)
    await waitFor(()=>expect(screen.getByRole('button',{name:'Accept'})).toBeDisabled())
    expect(screen.getByRole('status')).toHaveTextContent('Offer expired.')
    fireEvent.click(screen.getByRole('button',{name:'Accept'}))
    expect(onAccept).not.toHaveBeenCalled()
  })
})

describe('PostGIS pickup projection',()=>{
  it('reads only valid geographic Point values, including standard EWKB',()=>{
    expect(pointFromPostgis({type:'Point',coordinates:[39.192,-6.163]})).toEqual(offer.pickup)
    const b=new Uint8Array(25)
    const view=new DataView(b.buffer)
    b[0]=1;view.setUint32(1,0x20000001,true);view.setUint32(5,4326,true)
    view.setFloat64(9,39.192,true);view.setFloat64(17,-6.163,true)
    const hex=Array.from(b,byte=>byte.toString(16).padStart(2,'0')).join('')
    expect(pointFromPostgis(hex)).toEqual(offer.pickup)
    expect(pointFromPostgis({type:'LineString',coordinates:[39.192,-6.163]})).toBeNull()
    expect(pointFromPostgis('Stone Town market')).toBeNull()
  })
})
