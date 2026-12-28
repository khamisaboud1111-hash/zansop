import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ProductImageGallery from './ProductImageGallery'
import type { Product,ProductImage } from '@/types'

vi.mock('next/image',()=>({default:({src,alt}:{src:string;alt:string})=><img src={src} alt={alt}/>})) 
vi.mock('@/store',()=>({useLangStore:(selector:(s:{lang:string})=>unknown)=>selector({lang:'en'})}))
vi.mock('@/components/shared/LText',()=>({default:()=>null}))
const product={name:'Viatu',is_made_in_zanzibar:false} as Product
const images:ProductImage[]=[
 {id:'two',product_id:'p',url:'/second.webp',is_primary:false,sort_order:2},
 {id:'one',product_id:'p',url:'/first.webp',is_primary:true,sort_order:1},
 {id:'three',product_id:'p',url:'/third.webp',is_primary:false,sort_order:3},
]
describe('native product gallery',()=>{
 it('orders actual images with primary first and makes scrolling keyboard selectable',()=>{
  const { container }=render(<ProductImageGallery product={product} images={images}/>)
  expect(screen.getByAltText('Viatu · Photo 1')).toHaveAttribute('src','/first.webp')
  expect(screen.getByRole('button',{name:'Photo 1 / 3'})).toHaveAttribute('aria-pressed','true')
  const view=container.querySelector('.product-photo-scroll') as HTMLElement
  Object.defineProperty(view,'clientWidth',{value:200})
  const scroll=vi.fn()
  view.scrollTo=scroll
  fireEvent.click(screen.getByRole('button',{name:'Viatu · Photo 2'}))
  expect(scroll).toHaveBeenCalledWith(expect.objectContaining({left:200}))
  expect(screen.getByRole('button',{name:'Photo 2 / 3'})).toHaveAttribute('aria-pressed','true')
  fireEvent.keyDown(view,{key:'ArrowRight'})
  expect(screen.getByRole('button',{name:'Photo 3 / 3'})).toHaveAttribute('aria-pressed','true')
  expect(screen.getByRole('button',{name:'Next photo'})).toBeDisabled()
 })
 it('tracks swipe scroll position without inventing images or variants',()=>{
  const {container}=render(<ProductImageGallery product={product} images={images}/>)
  const view=container.querySelector('.product-photo-scroll') as HTMLElement
  Object.defineProperty(view,'clientWidth',{value:200})
  view.scrollLeft=400
  fireEvent.scroll(view)
  expect(screen.getByRole('button',{name:'Photo 3 / 3'})).toHaveAttribute('aria-pressed','true')
  expect(screen.getAllByRole('img',{name:/Viatu · Photo/})).toHaveLength(3)
 })
 it('has no inactive photo controls when seller supplies one photo',()=>{
  render(<ProductImageGallery product={product} images={[images[1]]}/>)
  expect(screen.queryByRole('button',{name:'Next photo'})).not.toBeInTheDocument()
  expect(screen.getByAltText('Viatu · Photo 1')).toBeVisible()
 })
})
