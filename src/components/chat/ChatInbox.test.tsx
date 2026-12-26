import { fireEvent, render,screen } from '@testing-library/react'
import {describe,expect,it,vi} from 'vitest'
import ChatInbox from './ChatInbox'
import type {ChatRoom} from '@/hooks/useChat'
vi.mock('@/store',()=>({useLangStore:(selector:Function)=>selector({lang:'en'})}))
const base:ChatRoom={id:'a',participant_type:'buyer_seller',buyer_id:'b',seller_id:'s',rider_id:null,product_id:null, buyer_name:'Customer One',seller_name:'Store One',last_message_at:'2026-12-24T08:00:00Z',last_message:'Is the item available?',unread_count:3}
describe('chat inbox',()=>{
  it('filters unread and searches real preview; passes exact room id',()=>{
    const onSelect=vi.fn()
    const second={...base,id:'product-room',product_id:'p1',product_name:'Bicycle',last_message:'Blue bicycle',unread_count:0}
    render(<ChatInbox rooms={[base,second]} loading={false} error={false} audience="seller" onSelect={onSelect} onRetry={()=>{}}/>)
    expect(screen.getByText('3 unread')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button',{name:'Unread'}))
    expect(screen.queryByText('Blue bicycle')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button',{name:'All'}))
    fireEvent.change(screen.getByRole('textbox',{name:'Search conversations'}),{target:{value:'bicycle'}})
    fireEvent.click(screen.getByRole('button',{name:/Blue bicycle/}))
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({id:'product-room'}))
  })
})
