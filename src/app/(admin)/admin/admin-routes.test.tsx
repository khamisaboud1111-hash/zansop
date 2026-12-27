import {beforeEach,describe,expect,it,vi} from 'vitest'
import {render,screen,waitFor,within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {StoresProvider,useLangStore} from '@/store/StoresProvider'
import Dashboard from './dashboard/page'
import Commissions from './commissions/page'
import Deliveries from './deliveries/page'
import Orders from './orders/page'
import Products from './products/page'
import Riders from './riders/page'
import Sellers from './sellers/page'
import Verification from './verification/page'
import AdminLayout from '../layout'
const m=vi.hoisted(()=>({from:vi.fn(),rpc:vi.fn(),mutate:vi.fn(),notify:vi.fn(),success:vi.fn(),error:vi.fn(),user:vi.fn(),signed:vi.fn()}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({from:m.from,rpc:m.rpc,storage:{from:()=>({createSignedUrl:m.signed})}})}))
vi.mock('react-hot-toast',()=>({default:{success:m.success,error:m.error}}))
vi.mock('@/hooks/useUser',()=>({useUser:m.user}))
vi.mock('next/navigation',()=>({usePathname:()=>'/admin/orders',useRouter:()=>({refresh:vi.fn()})}))
vi.mock('@/components/delivery/LiveDeliveryMap',()=>({default:({pickupLocation,initialRiderLocation}:{pickupLocation:{lat:number;lng:number};initialRiderLocation:{lat:number;lng:number}})=><div>Map {pickupLocation.lat},{pickupLocation.lng} rider {initialRiderLocation?.lat}</div>}))
const date='2026-01-01'
const seller={id:'s1',user_id:'u1',status:'pending',store_name:'Sample store',created_at:date,whatsapp_number:'255777000000',average_rating:0}
const product={id:'p1',name:'Sample product',status:'draft',seller:{user_id:'u1',store_name:'Sample store'},category:{name_sw:'Sample category'},price:500,stock_quantity:3,created_at:date}
const rider={id:'r1',is_verified:false,account_status:'active',profile:{full_name:'Sample driver'},created_at:date,total_deliveries:1,rating_average:4.5,selfie_url:'r1/selfie.jpg',license_scan_url:'r1/license.jpg'}
const order={id:'order12345678',status:'confirmed',delivery_name:'Sample recipient',delivery_phone:'255777000000',delivery_address:'Sample address',total_amount:1000,subtotal:800,delivery_fee:200,payment_method:'cod',payment_confirmed:true,created_at:date,items:[{id:'i1'}]}
const doc={id:'d1',status:'pending',doc_type:'national_id',seller:{id:'s1',store_name:'Sample store'},file_url:'sample.pdf',created_at:date}
const commission={id:'c1',seller_id:'s1',seller:{store_name:'Sample store'},commission_amount:100,order_amount:1000,commission_rate:10,order_id:'order12345678',is_paid:false,created_at:date}
const data:Record<string,unknown[]>={sellers:[seller],products:[product],orders:[order],rider_profiles:[rider],seller_verification_documents:[doc],commissions:[commission],deliveries:[{id:'del1',pickup_location:{coordinates:[39.2,-6.1]},delivery_location:{coordinates:[39.3,-6.2]}}]}
let fail=false
beforeEach(()=>{
 vi.resetAllMocks();fail=false
 m.user.mockReturnValue({profile:{id:'admin',role:'admin',full_name:'Administrator'},loading:false,error:null})
 m.rpc.mockImplementation(async(name)=>name==='list_online_riders'?{data:[{rider_id:'r1',full_name:'Sample driver',rating_average:4.5,total_deliveries:1,lat:-6.1,lng:39.1,active_delivery_id:'del1',active_delivery_status:'accepted'}],error:fail?{message:'read error'}:null}:{data:'d1',error:null})
 m.mutate.mockResolvedValue({data:{id:'p1'},error:null})
 m.notify.mockResolvedValue({error:null})
 m.signed.mockReturnValue(Promise.resolve({data:{signedUrl:'https://example.invalid/document'},error:null}))
 m.from.mockImplementation((table:string)=>{
  if(table==='notifications') return {insert:m.notify}
  let mode='read'
  const result=()=>({data:fail?null:(data[table]??[]),count:(data[table]??[]).length,error:fail?{message:'read failure'}:null})
  const q={
    select:vi.fn(()=>q),order:vi.fn(()=>q),eq:vi.fn(()=>q),not:vi.fn(()=>q),in:vi.fn(()=>q),
    limit:vi.fn(async()=>result()),range:vi.fn(async()=>result()),
    single:vi.fn(async()=>({data:data[table]?.[0],error:null})),maybeSingle:m.mutate,
    update:vi.fn(()=>{mode='write';return q}),
    then:(resolve:Function,reject:Function)=>Promise.resolve(mode==='write'?m.mutate():result()).then(x=>resolve(x),e=>reject(e))
  }
  return q
 })
})
const mount=(node:React.ReactNode)=>render(<StoresProvider>{node}</StoresProvider>)
const routes:[
 string,React.ComponentType,string
][]=[
 ['dashboard',Dashboard,'Kazi za ukaguzi'],['sellers',Sellers,'Sample store'],['products',Products,'Sample product'],['orders',Orders,'Sample recipient'],['riders',Riders,'Sample driver'],['verification',Verification,'Sample store'],['commissions',Commissions,'Sample store'],['deliveries',Deliveries,'Sample driver']
]
describe('all eight admin workflows',()=>{
 for(const [name,Component,fixture] of routes){
  it(name+' renders authenticated fixture records',async()=>{mount(<Component/>);expect(await screen.findByText(fixture)).toBeInTheDocument()})
  it(name+' reports read failure instead of fake empty/success state',async()=>{fail=true;mount(<Component/>);expect(await screen.findByRole('alert')).toBeInTheDocument()})
 }
 it('guards the admin workspace from buyer accounts',()=>{m.user.mockReturnValue({profile:{role:'buyer'},loading:false,error:null});mount(<AdminLayout><p>Admin fixture</p></AdminLayout>);expect(screen.queryByText('Admin fixture')).toBeNull()})
 it('renders admin workspace when role is authorized',()=>{mount(<AdminLayout><p>Admin fixture</p></AdminLayout>);expect(screen.getByText('Admin fixture')).toBeInTheDocument()})
 it('product approval requires confirmation and rejects zero writes',async()=>{
  m.mutate.mockResolvedValue({data:null,error:null});const u=userEvent.setup();mount(<Products/>);await screen.findByText('Sample product')
  await u.click(screen.getByRole('button',{name:'Idhinisha'}));expect(m.mutate).not.toHaveBeenCalled()
  await u.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Idhinisha'}));await waitFor(()=>expect(m.error).toHaveBeenCalled());expect(m.notify).not.toHaveBeenCalled()
 })
 it('rider approval reports actual matching row only',async()=>{
  m.mutate.mockResolvedValue({data:{id:'r1',is_verified:true,account_status:'active'},error:null})
  const u=userEvent.setup();mount(<Riders/>);await screen.findByText('Sample driver')
  await u.click(screen.getByRole('button',{name:'Thibitisha'}));await u.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Thibitisha'}))
  await waitFor(()=>expect(m.success).toHaveBeenCalledWith('Dereva amethibitishwa'))
 })
 it('rider verification requires both application documents',async()=>{
  const original=data.rider_profiles
  data.rider_profiles=[{...rider,selfie_url:null}]
  try {
    mount(<Riders/>);await screen.findByText('Sample driver')
    expect(screen.getByRole('button',{name:'Thibitisha'})).toBeDisabled()
    expect(screen.getByText(/Picha binafsi na leseni zinahitajika/)).toBeInTheDocument()
    expect(m.mutate).not.toHaveBeenCalled()
  } finally {data.rider_profiles=original}
 })
 it('verification rejection requires explanation and sends typed RPC',async()=>{
  const u=userEvent.setup();mount(<Verification/>);await screen.findByText('Sample store');await u.click(screen.getByRole('button',{name:'Kataa'}))
  const dialog=screen.getByRole('dialog');expect(within(dialog).getByRole('button',{name:'Kataa'})).toBeDisabled()
  await u.type(within(dialog).getByRole('textbox'),'Unreadable scan');await u.click(within(dialog).getByRole('button',{name:'Kataa'}))
  await waitFor(()=>expect(m.rpc).toHaveBeenCalledWith('review_seller_document',{p_document_id:'d1',p_decision:'rejected',p_reason:'Unreadable scan'}))
 })
 it('order detail sheet opens from list and search filters orders',async()=>{
  const u=userEvent.setup();mount(<Orders/>);await screen.findByText('Sample recipient')
  await u.click(screen.getByRole('button',{name:/12345678/}));expect(within(screen.getByRole('dialog')).getByText('Sample address')).toBeInTheDocument()
  await u.keyboard('{Escape}');await u.type(screen.getByRole('searchbox'),'unknown order');expect(await screen.findByText('Hakuna agizo linalolingana')).toBeInTheDocument()
 })
 it('delivery monitor parses coordinates and passes correct markers',async()=>{
  const u=userEvent.setup();mount(<Deliveries/>);await screen.findByText('Sample driver');await u.click(screen.getByRole('button',{name:/Sample driver/}));expect(await screen.findByText('Map -6.1,39.2 rider -6.1')).toBeInTheDocument()
 })
 it('commission confirmation clearly records an external payment, not sends money',async()=>{
  m.mutate.mockResolvedValue({data:[{id:'c1'}],error:null});const u=userEvent.setup();mount(<Commissions/>);await screen.findByText('Sample store')
  await u.click(screen.getByRole('button',{name:/Weka zote/}));const d=screen.getByRole('dialog');expect(d).toHaveTextContent(/haitumi pesa/)
  await u.click(within(d).getByRole('button',{name:'Weka kama zimelipwa'}));await waitFor(()=>expect(m.success).toHaveBeenCalled())
 })
})

describe('administrator locale continuity', () => {
  const titles = [
    { en: 'Dashboard', sw: 'Dashibodi', fr: 'Tableau de bord', ar: 'لوحة التحكم' },
    { en: 'Sellers', sw: 'Wauzaji', fr: 'Vendeurs', ar: 'البائعون' },
    { en: 'Product review', sw: 'Ukaguzi wa bidhaa', fr: 'Vérification des produits', ar: 'مراجعة المنتجات' },
    { en: 'All orders', sw: 'Maagizo yote', fr: 'Toutes les commandes', ar: 'جميع الطلبات' },
    { en: 'Riders', sw: 'Madereva', fr: 'Livreurs', ar: 'المندوبون' },
    { en: 'Verification review', sw: 'Ukaguzi wa hati za uthibitisho', fr: 'Vérification des documents', ar: 'مراجعة التحقق' },
    { en: 'Commission management', sw: 'Usimamizi wa kamisheni', fr: 'Gestion des commissions', ar: 'إدارة العمولات' },
    { en: 'Delivery tracking', sw: 'Ufuatiliaji wa usafirishaji', fr: 'Suivi des livraisons', ar: 'تتبع التوصيل' },
  ] as const
  it.each(routes.map(([name, Component], index) => ({name, Component, titles: titles[index]})))('switches $name through all four languages without remounting', async ({ Component, titles }) => {
    const user = userEvent.setup()
    function Fixture() {
      const setLang = useLangStore(s => s.setLang)
      return <><button onClick={() => setLang('en')}>EN test</button><button onClick={() => setLang('fr')}>FR test</button><button onClick={() => setLang('ar')}>AR test</button><button onClick={() => setLang('sw')}>SW test</button><Component /></>
    }
    mount(<Fixture />)
    expect(screen.getByRole('heading', {level: 1, name: titles.sw})).toBeInTheDocument()
    for (const lang of ['en', 'fr', 'ar', 'sw'] as const) {
      await user.click(screen.getByRole('button', {name: lang.toUpperCase()+' test'}))
      expect(screen.getByRole('heading', {level: 1, name: titles[lang]})).toBeInTheDocument()
    }
  })
  it('shows translated payment and confirmation labels with existing records', async () => {
    const user = userEvent.setup()
    render(<StoresProvider initialLang="fr"><Orders/></StoresProvider>)
    await screen.findByText('Sample recipient')
    await user.click(screen.getByRole('button', {name:/12345678/}))
    const detail = screen.getByRole('dialog')
    expect(within(detail).getByText('Paiement à la livraison')).toBeInTheDocument()
    expect(within(detail).getByText('Paiement confirmé')).toBeInTheDocument()
    expect(within(detail).getByText('Sample address')).toBeInTheDocument()
  })
})
