import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import AddToCartSection from './AddToCartSection'
import type { Product } from '@/types'

const mock=vi.hoisted(()=>({push:vi.fn(),add:vi.fn(),items:[] as Array<{product:{id:string};quantity:number}>,hydrated:true}))
vi.mock('next/navigation',()=>({useRouter:()=>({push:mock.push})}))
vi.mock('@/store',()=>({
  useCartStore:(selector:(state:unknown)=>unknown)=>selector({addItem:mock.add,items:mock.items,hasHydrated:mock.hydrated}),
  useLangStore:(selector:(state:unknown)=>unknown)=>selector({lang:'en'}),
}))
vi.mock('react-hot-toast',()=>({default:{success:vi.fn()}}))

const product={id:'actual',name:'Viatu',price:45000,stock_quantity:2,status:'active',delivery_available:true} as Product
beforeEach(()=>{mock.items=[];mock.hydrated=true;vi.clearAllMocks()})

describe('product detail bag action',()=>{
  it('only shows added state after the real cart action, then opens the bag',()=>{
    render(<AddToCartSection product={product}/>)
    fireEvent.click(screen.getByRole('button',{name:'Increase quantity'}))
    fireEvent.click(screen.getByRole('button',{name:/Add to bag/i}))
    expect(mock.add).toHaveBeenCalledWith(product,2)
    expect(screen.getByRole('button',{name:'Added to bag · View bag'})).toBeEnabled()
    fireEvent.click(screen.getByRole('button',{name:'Added to bag · View bag'}))
    expect(mock.push).toHaveBeenCalledWith('/cart')
    expect(mock.add).toHaveBeenCalledTimes(1)
  })
  it('preserves stock cap and never adds unavailable stock',()=>{
    mock.items=[{product:{id:'actual'},quantity:2}]
    render(<AddToCartSection product={product}/>)
    expect(screen.getByRole('button',{name:'Increase quantity'})).toBeDisabled()
    fireEvent.click(screen.getByRole('button',{name:'View bag'}))
    expect(mock.add).not.toHaveBeenCalled()
    expect(mock.push).toHaveBeenCalledWith('/cart')
  })
  it('prevents a sold-out product and pre-hydration actions',()=>{
    mock.hydrated=false
    render(<AddToCartSection product={{...product,stock_quantity:0}}/>)
    expect(screen.getByRole('button',{name:'Sold out'})).toBeDisabled()
    expect(mock.add).not.toHaveBeenCalled()
  })
})
