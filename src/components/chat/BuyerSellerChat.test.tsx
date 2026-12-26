import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import {describe,expect,it,vi} from 'vitest'
import BuyerSellerChat from './BuyerSellerChat'
import type {ChatMessage} from '@/hooks/useChat'
vi.mock('@/store',()=>({useLangStore:(selector:Function)=>selector({lang:'en'})}))
const props={messages:[] as ChatMessage[],currentUserId:'buyer',otherPartyName:'Zanzibar traders',loading:false,sending:false,onSend:vi.fn(),onMarkRead:vi.fn().mockResolvedValue(true)}
describe('conversation composer',()=>{
  it('keeps the draft after failed send and clears only confirmed messages',async()=>{
    const onSend=vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    render(<BuyerSellerChat {...props} onSend={onSend}/>)
    const input=screen.getByRole('textbox')
    fireEvent.change(input,{target:{value:'Is this in stock?'}})
    fireEvent.click(screen.getByRole('button',{name:'Send message'}))
    expect(await screen.findByRole('alert')).toHaveTextContent('Not sent')
    expect(input).toHaveValue('Is this in stock?')
    fireEvent.click(screen.getByRole('button',{name:'Send message'}))
    await waitFor(()=>expect(input).toHaveValue(''))
    expect(onSend).toHaveBeenCalledTimes(2)
  })
  it('allows newline and avoids sending while IME is composing',()=>{
    const onSend=vi.fn()
    render(<BuyerSellerChat {...props} onSend={onSend}/>)
    const input=screen.getByRole('textbox')
    fireEvent.change(input,{target:{value:'Hello'}})
    fireEvent.keyDown(input,{key:'Enter',shiftKey:true})
    fireEvent.keyDown(input,{key:'Enter',isComposing:true,keyCode:229})
    expect(onSend).not.toHaveBeenCalled()
  })
  it('shows dates and receipt state with semantic time labels',()=>{
    const message:ChatMessage={id:'m1',room_id:'r1',sender_id:'buyer',body:'Thank you',message_type:'text',attachment_url:null,created_at:'2026-12-25T08:30:00Z',read_at:'2026-12-25T08:45:00Z'}
    render(<BuyerSellerChat {...props} messages={[message]}/>)
    expect(screen.getByText('Thank you')).toBeInTheDocument()
    expect(screen.getByText(/25.*Dec.*2026|Dec.*25.*2026/i)).toBeInTheDocument()
    expect(screen.getByLabelText('Read')).toBeInTheDocument()
    expect(document.querySelector('time')).toHaveAttribute('datetime',message.created_at)
  })
})
