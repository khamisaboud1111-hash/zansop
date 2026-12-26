import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ActiveJobOverlay from './ActiveJobOverlay'
vi.mock('@/store',()=>({useLangStore:(selector:(s:{lang:string})=>unknown)=>selector({lang:'en'})}))
const offer={id:'delivery',pickup_address:'Stone Town market',delivery_address:'Long destination address with landmarks',delivery_fee:7000,distance_meters:null,timeout_expires_at:null,status:'pending_dispatch'}
describe('incoming delivery offer',()=>{
  it('shows route and one clear action inside a modal',()=>{
    render(<ActiveJobOverlay offer={offer} onAccept={vi.fn()} onDecline={vi.fn()}/>)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Stone Town market')).toBeInTheDocument()
    expect(screen.getByRole('button',{name:'Accept'})).toBeEnabled()
  })
  it('blocks repeat taps while claim waits and restores action on failure',async()=>{
    let resolve: (value:boolean)=>void=()=>{}
    const onAccept=vi.fn(()=>new Promise<boolean>(r=>{resolve=r}))
    render(<ActiveJobOverlay offer={offer} onAccept={onAccept} onDecline={vi.fn()}/>)
    fireEvent.click(screen.getByRole('button',{name:'Accept'}))
    expect(screen.getByRole('button',{name:'Decline'})).toBeDisabled()
    expect(onAccept).toHaveBeenCalledTimes(1)
    resolve(false)
    await waitFor(()=>expect(screen.getByRole('alert')).toBeInTheDocument())
    expect(screen.getByRole('button',{name:'Accept'})).toBeEnabled()
  })
  it('prevents an expired offer from being accepted',async()=>{
    render(<ActiveJobOverlay offer={{...offer,timeout_expires_at:new Date(Date.now()-1000).toISOString()}} onAccept={vi.fn()} onDecline={vi.fn()}/>)
    await waitFor(()=>expect(screen.getByRole('button',{name:'Accept'})).toBeDisabled())
    expect(screen.getByRole('status')).toHaveTextContent('Offer expired.')
  })
})
