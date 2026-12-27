import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ProductForm from './ProductForm'
import type { Seller, Product } from '@/types'
import { validateListingFile } from './ListingMedia'

const mock=vi.hoisted(()=>({
  push:vi.fn(),invalidate:vi.fn().mockResolvedValue(undefined),from:vi.fn(),storageFrom:vi.fn(),upload:vi.fn(),productInsert:vi.fn(),productUpdate:vi.fn(),imageInsert:vi.fn(),photoUpdates:vi.fn(),
  lang:'en' as 'en'|'sw'|'fr'|'ar',
}))
vi.mock('next/navigation',()=>({useRouter:()=>({push:mock.push})}))
vi.mock('@tanstack/react-query',()=>({useQueryClient:()=>({invalidateQueries:mock.invalidate})}))
vi.mock('@/store',()=>({useLangStore:(selector:any)=>selector({lang:mock.lang})}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({from:mock.from,storage:{from:mock.storageFrom}})}))
vi.mock('next/image',()=>({default:({src,alt}:any)=><img src={src} alt={alt}/>}))
vi.mock('react-hot-toast',()=>({default:{success:vi.fn()}}))

const seller={id:'seller-1',store_name:'Zanzibar Store',status:'approved'} as Seller
const category={id:'spices',name_en:'Spices',name_sw:'Viungo',slug:'spices',sort_order:1}

function chain(result:{data:unknown;error:unknown}){
 const value:any={eq:vi.fn(()=>value),in:vi.fn(()=>value),select:vi.fn(()=>value),single:vi.fn(()=>Promise.resolve(result)),maybeSingle:vi.fn(()=>Promise.resolve(result)),then:(resolve:any,reject:any)=>Promise.resolve(result).then(resolve,reject)}
 return value
}
const getContinue=()=>screen.getByRole('button',{name:'Continue'})
async function fillDetails(){
 await userEvent.click(getContinue())
 const categoryInput=await screen.findByLabelText(/Category/)
 await waitFor(()=>expect(categoryInput).not.toBeDisabled())
 await userEvent.type(screen.getByLabelText(/Product name/),'Fresh cloves')
 await userEvent.selectOptions(categoryInput,'spices')
 await userEvent.type(screen.getByLabelText(/Description/),'Locally grown aromatic Zanzibar cloves.')
 await userEvent.click(getContinue())
 await screen.findByLabelText(/Selling price/)
}
async function fillPrice(stock=2){
 await userEvent.type(screen.getByLabelText(/Selling price/),'15000')
 const stockInput=screen.getByLabelText(/Units available/)
 await userEvent.clear(stockInput);await userEvent.type(stockInput,String(stock))
 await userEvent.click(getContinue())
 await screen.findByRole('heading',{name:'Ready to list?'})
}
async function goReview(stock=2){await fillDetails();await fillPrice(stock)}

beforeEach(()=>{
 vi.clearAllMocks();mock.lang='en'
 vi.stubGlobal('URL',class extends URL {static createObjectURL=vi.fn((file:File)=>'blob:'+file.name);static revokeObjectURL=vi.fn()})
 mock.productInsert.mockImplementation((payload:any)=>chain({data:{id:payload.id},error:null}))
 mock.productUpdate.mockImplementation(()=>chain({data:{id:'p1'},error:null}))
 mock.imageInsert.mockResolvedValue({error:null})
 mock.photoUpdates.mockImplementation(()=>chain({data:null,error:null}))
 mock.upload.mockResolvedValue({data:{path:'seller-1/upload.jpg'},error:null})
 mock.storageFrom.mockImplementation(()=>({upload:mock.upload,getPublicUrl:(path:string)=>({data:{publicUrl:'https://storage.example/'+path}})}))
 mock.from.mockImplementation((table:string)=>{
  if(table==='categories')return {select:()=>({order:()=>Promise.resolve({data:[category],error:null})})}
  if(table==='products')return {insert:mock.productInsert,update:mock.productUpdate,select:()=>chain({data:null,error:null})}
  if(table==='product_images')return {select:()=>chain({data:[],error:null}),update:mock.photoUpdates,insert:mock.imageInsert,delete:()=>chain({data:null,error:null})}
  if(table==='product_videos')return {select:()=>chain({data:[],error:null}),insert:()=>Promise.resolve({error:null}),delete:()=>chain({data:null,error:null})}
  throw new Error('Unexpected table '+table)
 })
})

describe('seller product editor',()=>{
 it('validates details, preserves values between stages and keeps drafts private',async()=>{
  render(<ProductForm seller={seller}/>)
  expect(screen.getByRole('heading',{name:'Show your product'})).toBeInTheDocument()
  await userEvent.click(getContinue())
  await userEvent.click(getContinue())
  expect(await screen.findByText('Enter a product name.')).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText(/Product name/),'Fresh cloves')
  await userEvent.selectOptions(screen.getByLabelText(/Category/),'spices')
  await userEvent.type(screen.getByLabelText(/Description/),'Locally grown aromatic Zanzibar cloves.')
  await userEvent.click(getContinue())
  await fillPrice(0)
  await userEvent.click(screen.getByRole('button',{name:'Edit Product details'}))
  expect(screen.getByLabelText(/Product name/)).toHaveValue('Fresh cloves')
  await userEvent.click(getContinue());await userEvent.click(getContinue())
  await userEvent.click(screen.getByRole('button',{name:'Save draft'}))
  await waitFor(()=>expect(mock.push).toHaveBeenCalledWith('/seller/products'))
  expect(mock.productInsert).toHaveBeenCalledTimes(1)
  expect(mock.productInsert).toHaveBeenCalledWith(expect.objectContaining({status:'draft',seller_id:'seller-1'}))
  expect(mock.productUpdate).toHaveBeenCalledWith(expect.objectContaining({status:'draft',name:'Fresh cloves',stock_quantity:0}))
  expect(mock.upload).not.toHaveBeenCalled()
 })
 it('prevents publication without a cover photo',async()=>{
  render(<ProductForm seller={seller}/>)
  await goReview()
  await userEvent.click(screen.getByRole('button',{name:'Publish product'}))
  expect(await screen.findByText('Add at least one photo before publishing.')).toBeInTheDocument()
  expect(mock.productInsert).not.toHaveBeenCalled()
 })
 it('supports multiple image selection and cover changes, saving active only after media upload',async()=>{
  render(<ProductForm seller={seller}/>)
  const files=[new File(['a'],'first.jpg',{type:'image/jpeg'}),new File(['b'],'second.png',{type:'image/png'})]
  await userEvent.upload(screen.getByLabelText('Choose product images'),files)
  expect(await screen.findByRole('button',{name:'View photo 2'})).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button',{name:'View photo 2'}))
  await userEvent.click(screen.getByRole('button',{name:'Make cover'}))
  expect(screen.getByAltText('Selected product photo')).toHaveAttribute('src','blob:second.png')
  expect(mock.upload).not.toHaveBeenCalled()
  mock.upload.mockImplementation((path:string)=>Promise.resolve({data:{path},error:null}))
  await goReview()
  await userEvent.click(screen.getByRole('button',{name:'Publish product'}))
  await waitFor(()=>expect(mock.push).toHaveBeenCalledWith('/seller/products'))
  expect(mock.upload).toHaveBeenCalledTimes(2)
  expect(mock.upload.mock.calls[0][0]).toMatch(/^seller-1\/.+\.png$/)
  expect(mock.upload.mock.calls[1][0]).toMatch(/^seller-1\/.+\.jpg$/)
  expect(mock.productInsert).toHaveBeenCalledWith(expect.objectContaining({status:'draft'}))
  expect(mock.productUpdate).toHaveBeenCalledWith(expect.objectContaining({status:'active',stock_quantity:2}))
 })
 it('retries a failed upload on the same draft, without re-uploading completed photos',async()=>{
  render(<ProductForm seller={seller}/>)
  await userEvent.upload(screen.getByLabelText('Choose product images'),[new File(['a'],'one.jpg',{type:'image/jpeg'}),new File(['b'],'two.jpg',{type:'image/jpeg'})])
  mock.upload.mockImplementationOnce((path:string)=>Promise.resolve({data:{path},error:null})).mockResolvedValueOnce({data:null,error:{message:'Network'}}).mockImplementation((path:string)=>Promise.resolve({data:{path},error:null}))
  await goReview()
  await userEvent.click(screen.getByRole('button',{name:'Publish product'}))
  expect(await screen.findByText(/Couldn't upload two.jpg/)).toBeInTheDocument()
  expect(mock.productUpdate).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button',{name:'Publish product'}))
  await waitFor(()=>expect(mock.push).toHaveBeenCalledWith('/seller/products'))
  expect(mock.productInsert).toHaveBeenCalledTimes(1)
  expect(mock.upload).toHaveBeenCalledTimes(3)
  expect(mock.upload.mock.calls[1][0]).toEqual(mock.upload.mock.calls[2][0])
 })

 it('updates the complete listing step after switching to French and Arabic',async()=>{
  mock.lang='fr'
  const {rerender}=render(<ProductForm seller={seller}/>)
  expect(screen.getByRole('heading',{name:'Présentez votre produit'})).toBeInTheDocument()
  expect(screen.getByRole('button',{name:'Continuer'})).toBeInTheDocument()
  mock.lang='ar'
  rerender(<ProductForm seller={seller}/>)
  expect(screen.getByRole('heading',{name:'اعرض منتجك'})).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button',{name:'متابعة'}))
  expect(screen.getByRole('heading',{name:'صف ما تبيعه'})).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button',{name:'متابعة'}))
  expect(await screen.findByText('أدخل اسم المنتج.')).toBeInTheDocument()
 })
 it('shows Swahili copy and validates MIME and file size rules',()=>{
  mock.lang='sw';render(<ProductForm seller={seller}/>)
  expect(screen.getByRole('heading',{name:'Onyesha bidhaa yako'})).toBeInTheDocument()
  expect(screen.getByRole('button',{name:'Endelea'})).toBeInTheDocument()
  expect(validateListingFile(new File(['x'],'file.exe',{type:'application/octet-stream'}),'image')).toBe('fileType')
  const large=new File(['x'],'photo.jpg',{type:'image/jpeg'})
  Object.defineProperty(large,'size',{value:6*1024*1024})
  expect(validateListingFile(large,'image')).toBe('fileSize')
 })
})
