import { describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { render as rtlRender, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StoresProvider } from '@/store/StoresProvider'
import { AdminConfirm, AdminFilter, AdminLoadError, requireAdminUpdate } from './AdminUI'

const render = (node: React.ReactNode) => rtlRender(<StoresProvider>{node}</StoresProvider>)

describe('admin controls', () => {
  it('changes the selected filter with keyboard and exposes the selected state', async () => {
    const user = userEvent.setup()
    function Fixture() {
      const [value,setValue] = useState<'pending'|'all'>('pending')
      return <AdminFilter value={value} onChange={setValue} options={[{value:'pending',label:'Pending'},{value:'all',label:'All'}]}/>
    }
    render(<Fixture/>)
    expect(screen.getByRole('button',{name:'Pending'})).toHaveAttribute('aria-pressed','true')
    await user.tab(); await user.tab(); await user.keyboard('{Enter}')
    expect(screen.getByRole('button',{name:'All'})).toHaveAttribute('aria-pressed','true')
    expect(screen.getByRole('button',{name:'Pending'})).toHaveAttribute('aria-pressed','false')
  })
  it('traps focus, cancels on escape and restores focus without confirming', async () => {
    const confirmed=vi.fn(), user=userEvent.setup()
    function Fixture() {
      const [open,setOpen]=useState(false)
      return <><button onClick={()=>setOpen(true)}>Open</button><AdminConfirm open={open} title="Confirm" description="Review" onClose={()=>setOpen(false)} onConfirm={confirmed}/></>
    }
    render(<Fixture/>)
    const opener=screen.getByRole('button',{name:'Open'})
    await user.click(opener)
    const dialog=await screen.findByRole('dialog')
    expect(dialog).toHaveAccessibleName('Confirm')
    expect(dialog.contains(document.activeElement)).toBe(true)
    await user.keyboard('{Escape}')
    await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull())
    expect(confirmed).not.toHaveBeenCalled()
    await waitFor(()=>expect(opener).toHaveFocus())
  })
  it('prevents a busy confirmation from double submission or cancellation', async () => {
    const confirmed=vi.fn(),closed=vi.fn(), user=userEvent.setup()
    render(<AdminConfirm open title="Confirm" description="Review" busy onClose={closed} onConfirm={confirmed}/>)
    const dialog=screen.getByRole('dialog')
    expect(within(dialog).getByRole('button',{name:'Inahifadhi…'})).toBeDisabled()
    expect(within(dialog).getByRole('button',{name:'Ghairi'})).toBeDisabled()
    await user.keyboard('{Escape}')
    expect(closed).not.toHaveBeenCalled()
    expect(confirmed).not.toHaveBeenCalled()
  })
  it('distinguishes a failed read from an empty state and retries', async () => {
    const retry=vi.fn(),user=userEvent.setup()
    render(<AdminLoadError message="Read failed" retry={retry}/>)
    expect(screen.getByRole('alert')).toHaveTextContent('Read failed')
    await user.click(screen.getByRole('button',{name:'Jaribu tena'}))
    expect(retry).toHaveBeenCalledOnce()
  })
  it('requires a real updated row and rejects silent RLS failures', () => {
    expect(()=> requireAdminUpdate({data:null,error:null})).toThrow()
    expect(()=> requireAdminUpdate({data:null,error:{message:'permission denied'}})).toThrow('permission denied')
    expect(()=> requireAdminUpdate({data:{id:'1'},error:null})).not.toThrow()
    expect(()=> requireAdminUpdate({data:{id:'1',status:'pending'},error:null},{id:'1',status:'approved'})).toThrow()
    expect(()=> requireAdminUpdate({data:{id:'1',status:'approved'},error:null},{id:'1',status:'approved'})).not.toThrow()
  })
})
