'use client'


import { sellerCopy } from '@/i18n/seller-copy'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Plus, Pencil, Package, Search, ChevronLeft, ChevronRight, Ellipsis, RefreshCw } from 'lucide-react'
import { useProducts, useUpdateProduct, useDeleteProduct } from '@/lib/query/hooks'
import type { Product } from '@/lib/query/hooks'
import { ProductStatusBadge } from '@/components/ui/Badge'
import { Sheet, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { SellerActionSheet } from '@/components/seller/SellerActionSheet'
import { formatTZS } from '@/utils'
import { useLangStore } from '@/store'
import toast from 'react-hot-toast'

const TABS = [['all','All','Zote'],['active','Published','Zinauzwa'],['draft','Drafts','Rasimu'],['out_of_stock','Out of stock','Zimeisha'],['rejected','Rejected','Zimekataliwa']] as const
export default function SellerProductsPage() {
  const lang = useLangStore(s=>s.lang)

  const copy=(en:string,kiswahili:string)=>sellerCopy(lang,en,kiswahili)
  const [search,setSearch]=useState('')
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState('all')
  const [page,setPage]=useState(1)
  const opener = useRef<HTMLButtonElement|null>(null)
  const [activeId,setActiveId]=useState<string|null>(null)
  const [confirmDelete,setConfirmDelete]=useState(false)
  const [actionError,setActionError]=useState<string|null>(null)
  const result=useProducts({page,limit:24,search:query,status,sortBy:'created_at',sortOrder:'desc'})
  const change=useUpdateProduct()
  const remove=useDeleteProduct()
  const products=result.data?.products??[]
  const active=products.find(p=>p.id===activeId)
  const pagination=result.data?.pagination
  const busy=change.isPending||remove.isPending||result.isPlaceholderData
  useEffect(()=>{if(search===query)return; const t=setTimeout(()=>{setQuery(search.trim());setPage(1);setActiveId(null)},250);return()=>clearTimeout(t)},[search,query])
  const close=()=>{setActiveId(null);setConfirmDelete(false);setActionError(null)}
  async function updateStatus(product:Product) {
    if(product.status==='rejected' || busy) return
    setActionError(null)
    const next=product.status==='active'?'draft':'active'
    if(next==='active'&&!(product.images??[]).length){setActionError(copy('Add a cover photo in the editor before publishing.','Ongeza picha kuu kwenye kihariri kabla ya kuchapisha.'));return}
    if(next==='active'&&product.stock_quantity<=0){setActionError(copy('Add stock before publishing.','Ongeza hisa kabla ya kuchapisha.'));return}
    try {await change.mutateAsync({id:product.id,data:{status:next}});toast.success(copy('Product updated','Bidhaa imesasishwa'));close()}catch(err){setActionError(copy('Please try again','Jaribu tena'))}
  }
  async function deleteProduct(product:Product) {
    if(busy)return
    setActionError(null)
    try {await remove.mutateAsync(product.id);toast.success(copy('Product removed','Bidhaa imeondolewa'));if(products.length===1&&page>1)setPage(p=>p-1);close()}catch(err){setActionError(copy('Please try again','Jaribu tena'))}
  }
  return (
    <section className="p-4 sm:p-6 lg:p-8 mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl sm:text-3xl tracking-tight font-semibold">{copy('Inventory','Bidhaa zako')}</h1><p className="text-sm text-muted-foreground">{pagination ? sellerCopy(lang,"{0} matching products","Bidhaa {0}",[pagination.total]) : copy('Manage your store catalogue','Dhibiti bidhaa za duka')}</p></div>
        <Link href="/seller/products/new" className="btn-primary gap-2 min-h-11"><Plus className="w-4 h-4" />{copy('Add product','Ongeza bidhaa')}</Link>
      </header>
      <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true"/><input className="input pl-10 min-h-11 w-full" aria-label={copy('Search products','Tafuta bidhaa')} value={search} onChange={e=>setSearch(e.target.value)} placeholder={copy('Search your inventory','Tafuta bidhaa zako')}/></div>
      <div className="flex gap-1.5 overflow-x-auto pb-1" aria-label={copy('Filter products','Chuja bidhaa')}>{TABS.map(([id,en,swa])=><button aria-pressed={status===id} key={id} onClick={()=>{setStatus(id);setPage(1);close()}} className={'whitespace-nowrap min-h-10 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 '+(status===id?'bg-foreground text-background border-foreground':'bg-card text-muted-foreground border-border')}>{copy(en,swa)}</button>)}</div>
      {result.error ? <div role="alert" className="card p-5"><p>{copy('Could not load products.','Bidhaa hazijapakiwa.')}</p><button className="btn-secondary mt-3 gap-2" onClick={()=>result.refetch()}><RefreshCw className="w-4 h-4"/>{copy('Retry','Jaribu tena')}</button></div> : result.isLoading ? <div aria-label={copy("Loading products","Inapakia bidhaa")} className="grid grid-cols-2 lg:grid-cols-4 gap-3">{Array.from({length:8},(_,i)=><div key={i} className="h-52 bg-muted rounded-xl motion-safe:animate-pulse"/>)}</div> : !products.length ? <div className="card text-center p-10"><Package className="w-9 h-9 mx-auto text-muted-foreground mb-3" /><h2 className="font-semibold">{query||status!=='all'?copy('No matching products','Hakuna bidhaa zinazolingana'):copy('No products yet','Hakuna bidhaa bado')}</h2><p className="text-sm text-muted-foreground mt-2">{copy('Add products or try a different filter.','Ongeza bidhaa au badilisha kichujio.')}</p></div> : (
        <ul className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3" aria-busy={result.isFetching}>{products.map(product=>{
          const img=product.images?.find(i=>i.is_primary)||product.images?.[0]
          return <li key={product.id} className="card overflow-hidden flex flex-col min-w-0">
            <Link href={'/seller/products/edit/'+product.id} className="relative aspect-[4/3] bg-muted flex items-center justify-center">{img?<Image src={img.url} alt="" fill sizes="(max-width:640px) 50vw, 25vw" className="object-cover" />:<Package className="w-10 h-10 text-muted-foreground"/>}</Link>
            <div className="p-3 flex-1 flex flex-col"><div className="mb-2"><ProductStatusBadge status={product.status}/></div><p className="font-semibold text-sm line-clamp-2">{product.name}</p><p className="mt-1 font-semibold tabular-nums text-sm">{formatTZS(product.price,lang)}</p><p className={'text-xs mt-1 '+(product.stock_quantity<=5?'text-amber-700 dark:text-amber-300':'text-muted-foreground')}>{sellerCopy(lang,"{0} in stock","{0} zimebaki",[product.stock_quantity])}</p>
              <div className="flex gap-2 mt-auto pt-3"><Link href={'/seller/products/edit/'+product.id} className="btn-secondary flex-1 min-w-0 justify-center gap-1.5 min-h-10 text-xs"><Pencil className="h-3.5 w-3.5"/>{copy('Edit','Hariri')}</Link><button aria-label={sellerCopy(lang,"Actions for {0}","Vitendo vya {0}",[product.name])} disabled={busy} onClick={e=>{opener.current=e.currentTarget;setActiveId(product.id);setActionError(null);setConfirmDelete(false)}} className="min-h-10 min-w-10 border border-border rounded-xl flex justify-center items-center hover:bg-muted transition-colors focus-visible:ring-2 focus-visible:ring-brand-500"><Ellipsis className="w-5 h-5" /></button></div>
            </div>
          </li>
        })}</ul>
      )}
      {!!pagination&&pagination.totalPages>1&&<nav className="flex justify-between items-center" aria-label={copy('Inventory pages','Kurasa za bidhaa')}><button className="btn-secondary gap-1.5" disabled={page<=1||busy} onClick={()=>setPage(p=>p-1)}><ChevronLeft className="w-4 h-4"/>{copy('Previous','Iliyopita')}</button><span className="text-sm text-muted-foreground">{page} / {pagination.totalPages}</span><button className="btn-secondary gap-1.5" disabled={page>=pagination.totalPages||busy} onClick={()=>setPage(p=>p+1)}>{copy('Next','Ifuatayo')}<ChevronRight className="w-4 h-4"/></button></nav>}
      <Sheet open={!!active} onOpenChange={v=>{if(!v&&!busy)close()}}>{active&&<SellerActionSheet className="sm:max-w-sm" onCloseAutoFocus={e=>{if(opener.current){e.preventDefault();opener.current.focus()}}}>
        <SheetHeader><SheetTitle>{active.name}</SheetTitle><SheetDescription>{copy('Manage this listing','Dhibiti bidhaa hii')}</SheetDescription></SheetHeader>
        <div className="mt-6 space-y-3">
          <Link href={'/seller/products/edit/'+active.id} className="btn-secondary w-full justify-center">{copy('Edit product','Hariri bidhaa')}</Link>
          {active.status==='active'&&<Link href={'/products/'+active.slug} className="btn-secondary w-full justify-center">{copy('View in shop','Tazama dukani')}</Link>}
          {active.status!=='rejected'&&<button disabled={busy} className="btn-secondary w-full" onClick={()=>updateStatus(active)}>{active.status==='active'?copy('Hide listing','Ficha bidhaa'):copy('Publish listing','Chapisha bidhaa')}</button>}
          {active.status==='rejected'&&<p className="text-sm text-muted-foreground">{copy('This listing was rejected. Contact support before publishing.','Bidhaa imekataliwa. Wasiliana na msaada kabla ya kuchapisha.')}</p>}
          {actionError&&<p className="text-sm text-destructive" role="alert">{actionError}</p>}
          {!confirmDelete?<button className="btn-secondary w-full" disabled={busy} onClick={()=>setConfirmDelete(true)}>{copy('Delete product','Futa bidhaa')}</button>:<div className="rounded-xl border border-destructive p-3 space-y-3"><p className="text-sm">{copy('Delete this listing permanently? Products in customer orders cannot be deleted.','Futa bidhaa hii kabisa? Bidhaa zilizo kwenye maagizo haziwezi kufutwa.')}</p><div className="flex gap-2"><button className="btn-secondary flex-1" disabled={busy} onClick={()=>setConfirmDelete(false)}>{copy('Keep','Hifadhi')}</button><button className="btn-danger flex-1" disabled={busy} onClick={()=>deleteProduct(active)}>{copy('Delete','Futa')}</button></div></div>}
        </div>
      </SellerActionSheet>}</Sheet>
    </section>
  )
}
