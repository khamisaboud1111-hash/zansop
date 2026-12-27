import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { coordinate, getDestination, mapsLink, routeRequestUrl } from './navigation'
import ActiveDeliveryNavigation from './ActiveDeliveryNavigation'
import type { RouteState } from './navigation'
const mapCapture = vi.hoisted(()=>({props:null as null|{destination:unknown;routeOrigin:unknown;riderLocation:unknown;onRouteState:(state:RouteState)=>void;online:boolean}}))
vi.mock('next/dynamic',()=>({
  default:()=>function MapFixture(props:NonNullable<typeof mapCapture.props>) {
    mapCapture.props=props
    return <div data-testid="map-fixture" />
  },
}))
const delivery={
  status:'accepted' as 'accepted'|'picked_up',
  pickup_lat:-6.162,
  pickup_lng:39.192,
  delivery_lat:-6.17,
  delivery_lng:39.21,
  pickup_address:'Stone Town dispatch shop',
  delivery_address:'Customer house by the mosque',
  customer_name:'Test customer',
  customer_phone:'0712345678',
}
let providePosition:PositionCallback
let provideError:PositionErrorCallback
beforeEach(()=>{
  mapCapture.props=null
  Object.defineProperty(navigator,'onLine',{configurable:true,value:true})
  Object.defineProperty(navigator,'geolocation',{
    configurable:true,
    value:{
      watchPosition:vi.fn((success:PositionCallback,error:PositionErrorCallback)=>{providePosition=success;provideError=error;return 1}),
      clearWatch:vi.fn(),
    },
  })
})
function fixture(overrides:Partial<Parameters<typeof ActiveDeliveryNavigation>[0]>={}) {
  const props={delivery,lang:'en' as const,sharingLocation:true,togglingOnline:false,onGoOnline:vi.fn(),onPrimaryAction:vi.fn(),confirmDelivery:false,onCancelConfirmation:vi.fn(),updating:false,...overrides}
  return {props,...render(<ActiveDeliveryNavigation {...props}/>)}
}
function gpsFix(accuracy=10) {
  act(()=>providePosition({coords:{latitude:-6.16,longitude:39.19,accuracy},timestamp:1} as GeolocationPosition))
}

describe('active rider full-screen trip',()=>{
  it('opens the full viewport navigation modal with the real pickup target and no fake origin',()=>{
    fixture()
    const dialog=screen.getByRole('dialog')
    expect(dialog).toHaveClass('fixed','inset-0','h-[100dvh]')
    expect(screen.getByRole('region',{name:'Full-screen route map'})).toContainElement(screen.getByTestId('map-fixture'))
    expect(mapCapture.props?.destination).toEqual({lat:-6.162,lng:39.192})
    expect(mapCapture.props?.routeOrigin).toBeNull()
    expect(screen.getByRole('button',{name:'Confirm pickup'})).toBeEnabled()
    gpsFix()
    expect(mapCapture.props?.routeOrigin).toEqual({lat:-6.16,lng:39.19})
    act(()=>mapCapture.props?.onRouteState({status:'ready',distanceMeters:1800,durationSeconds:245}))
    expect(screen.getByRole('status')).toHaveTextContent('5 min · 1.8 km · estimate')
  })
  it('expands route details on a button and keeps the next action clear',()=>{
    const {props}=fixture()
    const expand=screen.getByRole('button',{name:'Expand trip details'})
    expect(expand).toHaveAttribute('aria-expanded','false')
    fireEvent.click(expand)
    expect(screen.getByRole('button',{name:'Collapse trip details'})).toHaveAttribute('aria-expanded','true')
    expect(screen.getByText(delivery.delivery_address)).toBeVisible()
    fireEvent.click(screen.getByRole('button',{name:'Confirm pickup'}))
    expect(props.onPrimaryAction).toHaveBeenCalledOnce()
  })
  it('never substitutes the pickup location if the delivery destination was not pinned',()=>{
    fixture({delivery:{...delivery,status:'picked_up',delivery_lat:null as unknown as number,delivery_lng:null as unknown as number}})
    gpsFix()
    expect(mapCapture.props?.destination).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('This address has no map pin.')
    const fallback=screen.getByRole('link',{name:'Find address in Maps'})
    expect(new URL(fallback.getAttribute('href')!).searchParams.get('query')).toBe(delivery.delivery_address)
    expect(screen.getByRole('button',{name:'Mark delivered'})).toBeEnabled()
  })
  it('removes fake routing when GPS permission is denied, allowing retry',()=>{
    fixture()
    act(()=>provideError({code:1,message:'Denied'} as GeolocationPositionError))
    expect(mapCapture.props?.riderLocation).toBeNull()
    expect(mapCapture.props?.routeOrigin).toBeNull()
    expect(screen.getByText('Allow location in browser settings, then retry.')).toBeVisible()
    fireEvent.click(screen.getByRole('button',{name:'Retry'}))
    expect(navigator.geolocation.watchPosition).toHaveBeenCalledTimes(2)
  })
  it('does not use a very weak fix as a route origin',()=>{
    fixture()
    gpsFix(650)
    expect(mapCapture.props?.riderLocation).toEqual({lat:-6.16,lng:39.19})
    expect(mapCapture.props?.routeOrigin).toBeNull()
    expect(screen.getByText(/Waiting for accurate GPS/)).toBeVisible()
  })
  it('renders Arabic route actions without changing active delivery destination',()=>{
    fixture({lang:'ar',delivery:{...delivery,status:'picked_up'},confirmDelivery:true})
    expect(screen.getByRole('button',{name:'تأكيد التسليم'})).toBeEnabled()
    expect(screen.getByRole('region',{name:'خريطة المسار بملء الشاشة'})).toContainElement(screen.getByTestId('map-fixture'))
    expect(mapCapture.props?.destination).toEqual({lat:-6.17,lng:39.21})
  })
  it('keeps explicit handover confirmation and disables status changes offline',async()=>{
    const {props}=fixture({delivery:{...delivery,status:'picked_up'},confirmDelivery:true})
    expect(screen.getByRole('alert')).toHaveTextContent('Confirm the goods have been handed to the customer.')
    fireEvent.click(screen.getByRole('button',{name:'Cancel'}))
    expect(props.onCancelConfirmation).toHaveBeenCalledOnce()
    Object.defineProperty(navigator,'onLine',{configurable:true,value:false})
    act(()=>window.dispatchEvent(new Event('offline')))
    await waitFor(()=>expect(screen.getByRole('button',{name:'Confirm handover'})).toBeDisabled())
    expect(screen.getByText('Reconnect to update the delivery.')).toBeVisible()
  })
})

describe('navigation coordinates and links',()=>{
  it('keeps valid zero coordinates and rejects missing or invalid points',()=>{
    expect(coordinate(0,0)).toEqual({lat:0,lng:0})
    expect(coordinate(null,0)).toBeNull()
    expect(coordinate(91,0)).toBeNull()
    expect(getDestination('to_delivery',{lat:1,lng:2},null)).toBeNull()
    expect(mapsLink(null,'')).toBeNull()
    expect(routeRequestUrl({lat:-6.16,lng:39.19},{lat:-6.17,lng:39.21},'https://routing.example.test')).toContain('39.19,-6.16;39.21,-6.17')
  })
})

it('does not send coordinates to a public demo or unconfigured provider',()=>{const a={lat:-6.16,lng:39.19},b={lat:-6.17,lng:39.21};expect(routeRequestUrl(a,b,'')).toBeNull();expect(routeRequestUrl(a,b,'https://router.project-osrm.org')).toBeNull()})
