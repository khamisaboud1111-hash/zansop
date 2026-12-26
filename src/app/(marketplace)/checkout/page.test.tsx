import React from 'react'
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest'
import {render,screen,waitFor,fireEvent,cleanup} from '@testing-library/react'
const mocks=vi.hoisted(()=>({replace:vi.fn(),clearSellerCart:vi.fn(),params:'',fetch:vi.fn(),cart:[{product:{id:'080c7e16-001f-4b66-aca7-269fc90f0410',name:'Test item',seller_id:'seller-1',price:30000,stock_quantity:5,images:[]},quantity:1}]}))
vi.mock('next/link',()=>({default:({href,children,...props}:any)=><a href={href} {...props}>{children}</a>}))
vi.mock('next/image',()=>({default:({src,alt}:any)=><img src={src} alt={alt}/> }))
vi.mock('@/store',()=>({useLangStore:(selector:any)=>selector({lang:'en'}),useCartStore:(selector:any)=>selector({hasHydrated:true,items:mocks.cart,clearSellerCart:mocks.clearSellerCart})}))
vi.mock('@/components/checkout/DeliveryZoneAutoDetect',()=>({DeliveryZoneAutoDetect:()=>null}))
import CheckoutPage from './page'
const details={delivery_name:'Test Buyer',delivery_phone:'0712345678',delivery_zone:'stone_town',delivery_address:'Market Road, Stone Town',notes:'Ring bell'}
const zones=[{zone:'stone_town',name_en:'Stone Town',name_sw:'Mjini',fee:2000,estimated_days:1}]
const quote={subtotal:30000,delivery_fee:2000,total:32000,estimated_days:1,items:[{product_id:mocks.cart[0].product.id,name:'Test item',seller_id:'seller-1',price:30000,quantity:1,stock_quantity:5}]}
function response(data:unknown,status=200){return Promise.resolve(new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}}))}
// Keep the mock router identity stable across state changes.
vi.mock('next/navigation',()=>{const router={replace:mocks.replace};return {useRouter:()=>router,useSearchParams:()=>new URLSearchParams(mocks.params)}})
beforeEach(()=>{vi.clearAllMocks();mocks.params='';sessionStorage.clear();localStorage.clear();vi.stubGlobal('fetch',mocks.fetch);mocks.fetch.mockImplementation((url:string)=>url==='/api/checkout/details'?response({details,zones,is_saved:true}):url==='/api/checkout/quote'?response(quote):response({data:{id:'order-1'}}))})
afterEach(()=>{cleanup();vi.unstubAllGlobals()})
describe('Bolt-inspired checkout',()=>{it('shows the saved address and server quoted total without forcing users into an address form',async()=>{render(<CheckoutPage/>);expect(await screen.findByText(details.delivery_address)).toBeVisible();expect(screen.getByText('Saved')).toBeVisible();await waitFor(()=>expect(screen.getAllByText(/32,000/).length).toBeGreaterThan(0));expect(screen.queryByPlaceholderText('0712345678')).not.toBeInTheDocument();expect(screen.getAllByRole('button',{name:'Place order'}).length).toBeGreaterThan(0)});it('opens a delivery editor only when the buyer chooses Change',async()=>{render(<CheckoutPage/>);await screen.findByText(details.delivery_address);fireEvent.click(screen.getByRole('button',{name:/Market Road, Stone Town/}));expect(await screen.findByRole('heading',{name:'Where should we deliver?'})).toBeVisible();expect(screen.getByDisplayValue(details.delivery_address)).toBeVisible()})})

it('keeps other stores outside the selected checkout',async()=>{mocks.cart.push({product:{id:'180c7e16-001f-4b66-aca7-269fc90f0410',name:'Other store item',seller_id:'seller-2',price:18000,stock_quantity:3,images:[]},quantity:1});mocks.params='seller=seller-1';try{render(<CheckoutPage/>);expect(await screen.findByText('Test item')).toBeVisible();expect(screen.queryByText('Other store item')).not.toBeInTheDocument();await waitFor(()=>expect(mocks.fetch).toHaveBeenCalledWith('/api/checkout/quote',expect.objectContaining({body:expect.stringContaining(mocks.cart[0].product.id)})))}finally{mocks.cart.pop()}})
