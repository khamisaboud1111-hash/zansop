import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HomePageClient } from './HomePageClient'
vi.mock('@/store',()=>({useLangStore:(f:Function)=>f({lang:'sw'})}))
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}))
vi.mock('@/components/layout/Footer',()=>({default:()=>null}))
vi.mock('@/hooks/useWishlist',()=>({useWishlist:()=>({})}))
vi.mock('@/components/product/ProductCard',()=>({default:()=>null}))
describe('marketplace sector navigation',()=>{
  it('keeps category and location filters in the real links, and exposes grid state',()=>{
    render(<HomePageClient products={[]} categories={[{slug:'fashion',name_sw:'Mitindo',name_en:'Fashion'},{slug:'electronics',name_sw:'Elektroniki',name_en:'Electronics'}]} areas={['Stone Town']} area="Stone Town" category="fashion" page={1} hasNext={false} failed={false}/>)
    expect(screen.getByRole('link',{name:'Mitindo'})).toHaveAttribute('aria-current','page')
    expect(screen.getByRole('link',{name:'Elektroniki'})).toHaveAttribute('href','/?area=Stone+Town&category=electronics')
    expect(screen.getByRole('link',{name:'Zote'})).toHaveAttribute('href','/?area=Stone+Town')
    const grid=screen.getByRole('button',{name:'Onyesha gridi'})
    expect(grid).toHaveAttribute('aria-pressed','false')
    fireEvent.click(grid)
    expect(screen.getByRole('button',{name:'Onyesha machapisho'})).toHaveAttribute('aria-pressed','true')
  })
})
