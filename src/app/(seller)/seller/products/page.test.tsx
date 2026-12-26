import { describe,it,expect,vi,beforeEach } from 'vitest'
import { render,screen,fireEvent } from '@testing-library/react'
import SellerProductsPage from './page'
const {query,change}=vi.hoisted(()=>({query:vi.fn(),change:vi.fn()}))
const product={id:'p1',name:'Draft spice',status:'draft',slug:'draft-spice',price:1000,stock_quantity:5,images:[]}
vi.mock('@/store',()=>({useLangStore:(fn:any)=>fn({lang:'en'})}))
vi.mock('@/lib/query/hooks',()=>({useProducts:(params:any)=>query(params),useUpdateProduct:()=>({mutateAsync:change,isPending:false}),useDeleteProduct:()=>({mutateAsync:vi.fn(),isPending:false})}))
vi.mock('react-hot-toast',()=>({default:{success:vi.fn(),error:vi.fn()}}))
describe('Seller inventory',()=>{
 beforeEach(()=>{query.mockReset();change.mockReset();query.mockImplementation(()=>({data:{products:[product],pagination:{total:35,totalPages:2,page:1}},isLoading:false,isFetching:false,isPlaceholderData:false,refetch:vi.fn()}))})
 it('prevents the inventory shortcut publishing without a photo',async()=>{
  render(<SellerProductsPage/>)
  fireEvent.click(screen.getByRole('button',{name:'Actions for Draft spice'}))
  fireEvent.click(await screen.findByRole('button',{name:'Publish listing'}))
  expect(await screen.findByRole('alert')).toHaveTextContent('Add a cover photo')
  expect(change).not.toHaveBeenCalled()
 })
 it('queries by page and status',()=>{
  render(<SellerProductsPage/>)
  fireEvent.click(screen.getByRole('button',{name:'Drafts'}))
  expect(query).toHaveBeenLastCalledWith(expect.objectContaining({page:1,status:'draft'}))
  fireEvent.click(screen.getByRole('button',{name:'Next'}))
  expect(query).toHaveBeenLastCalledWith(expect.objectContaining({page:2,status:'draft'}))
 })
})
