'use client'


import { sellerCopy } from '@/i18n/seller-copy'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useQueryClient } from '@tanstack/react-query'
import { useForm, type FieldErrors, type FieldPath } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronLeft, CircleAlert, Image as ImageIcon, Loader2, Package, Save } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import ListingMedia, { type ListingMediaItem, type ListingMediaKind } from './ListingMedia'
import { cn, formatTZS, slugify, generateSKU } from '@/utils'
import type { Product, Category, Seller } from '@/types'
import { useLangStore } from '@/store'
import toast from 'react-hot-toast'

import type { Language } from '@/i18n/translations'
type Copy=(en:string,sw:string)=>string
function productSchema(copy:Copy){
  const validAmount=copy('Enter a whole number.','Weka namba kamili.')
  return z.object({
    name:z.string().trim().min(2,copy('Enter a product name.','Weka jina la bidhaa.')).max(120,copy('Use at most 120 characters.','Tumia herufi zisizozidi 120.')),
    description:z.string().trim().min(10,copy('Describe the product in at least 10 characters.','Eleza bidhaa kwa angalau herufi 10.')).max(5000,copy('Use at most 5,000 characters.','Tumia herufi zisizozidi 5,000.')),
    category_id:z.string().min(1,copy('Choose a category.','Chagua aina ya bidhaa.')),
    price:z.coerce.number({invalid_type_error:validAmount}).int(validAmount).min(100,copy('Price must be at least TSh 100.','Bei lazima iwe angalau TSh 100.')).max(2147483647,validAmount),
    compare_at_price:z.preprocess(value=>value==null||value===''?0:value,z.coerce.number({invalid_type_error:validAmount}).int(validAmount).min(0,validAmount).max(2147483647,validAmount)),
    stock_quantity:z.coerce.number({invalid_type_error:validAmount}).int(validAmount).min(0,copy('Stock cannot be negative.','Idadi haiwezi kuwa chini ya sifuri.')).max(2147483647,validAmount),
    sku:z.string().trim().max(80,copy('Use at most 80 characters.','Tumia herufi zisizozidi 80.')).optional(),
    weight_grams:z.preprocess(value=>value==null||value===''?0:value,z.coerce.number({invalid_type_error:validAmount}).int(validAmount).min(0,validAmount).max(2147483647,validAmount)),
    is_made_in_zanzibar:z.boolean(),
    location_area:z.string().trim().max(120,copy('Use at most 120 characters.','Tumia herufi zisizozidi 120.')).optional(),
    pickup_available:z.boolean(),
    delivery_available:z.boolean(),
  }).superRefine((data,ctx)=>{
    if(data.compare_at_price>0&&data.compare_at_price<=data.price)ctx.addIssue({code:'custom',path:['compare_at_price'],message:copy('The original price must be higher than the selling price.','Bei ya awali lazima iwe juu ya bei ya kuuza.')})
  })
}
type FormData=z.infer<ReturnType<typeof productSchema>>
type SaveMode='draft'|'active'|'rejected'
const STEP_FIELDS: FieldPath<FormData>[][]=[[],['name','category_id','description','location_area'],['price','compare_at_price','stock_quantity','sku','weight_grams'],[]]
const EXTENSION:Record<string,string>={
  'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif',
  'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov','video/x-matroska':'mkv',
}
function initialImages(product?:Product):ListingMediaItem[]{
  return [...(product?.images??[])].sort((a,b)=>Number(b.is_primary)-Number(a.is_primary)||a.sort_order-b.sort_order).map(item=>({id:item.id,preview:item.url,url:item.url}))
}
function initialVideos(product?:Product):ListingMediaItem[]{
  return (product?.videos??[]).map(item=>{
    const url=(item as typeof item & {video_url?:string}).video_url||item.url
    return {id:item.id,preview:url,url}
  }).filter(item=>!!item.url)
}
const firstStepForError=(errors:FieldErrors<FormData>)=>STEP_FIELDS.findIndex(fields=>fields.some(field=>!!errors[field]))

interface Props { seller:Seller; product?:Product }
export default function ProductForm({seller,product}:Props){
  const router=useRouter()
  const queryClient=useQueryClient()
  const supabase=useMemo(()=>createClient(),[])
  const lang:Language=useLangStore(s=>s.lang)
  const copy:Copy=(en,sw)=>sellerCopy(lang,en,sw)
  const schema=useMemo(()=>productSchema((en,sw)=>sellerCopy(lang,en,sw)),[lang])
  const [step,setStep]=useState(0)
  const [highest,setHighest]=useState(0)
  const [categories,setCategories]=useState<Category[]>([])
  const [categoryLoading,setCategoryLoading]=useState(true)
  const [categoryError,setCategoryError]=useState(false)
  const [categoryRetry,setCategoryRetry]=useState(0)
  const [images,setImages]=useState<ListingMediaItem[]>(()=>initialImages(product))
  const [videos,setVideos]=useState<ListingMediaItem[]>(()=>initialVideos(product))
  const [mediaDirty,setMediaDirty]=useState(false)
  const [mediaError,setMediaError]=useState('')
  const [showVideo,setShowVideo]=useState(!!product?.videos?.length)
  const [showAdvanced,setShowAdvanced]=useState(!!product?.sku||!!product?.weight_grams)
  const [saving,setSaving]=useState(false)
  const [progress,setProgress]=useState('')
  const [saveError,setSaveError]=useState('')
  const [exitConfirm,setExitConfirm]=useState(false)
  const draftId=useRef<string|null>(product?.id??null)
  const draftCreated=useRef(!!product)
  const attemptedInsert=useRef(false)
  const generatedSku=useRef<string>(product?.sku??'')
  const busy=useRef(false)
  const completed=useRef(false)
  const heading=useRef<HTMLHeadingElement|null>(null)
  const previews=useRef<Set<string>>(new Set())
  const firstMount=useRef(true)
  const {register,handleSubmit,watch,trigger,setValue,setError,clearErrors,formState:{errors,isDirty}}=useForm<FormData>({
    resolver:zodResolver(schema),
    defaultValues:{
      name:product?.name??'',description:product?.description??'',category_id:product?.category_id??'',
      price:product?.price??undefined,compare_at_price:product?.compare_at_price??undefined,stock_quantity:product?.stock_quantity??0,
      sku:product?.sku??'',weight_grams:product?.weight_grams??undefined,is_made_in_zanzibar:product?.is_made_in_zanzibar??false,
      location_area:product?.location_area??'',pickup_available:product?.pickup_available??false,delivery_available:product?.delivery_available??true,
    }
  })
  const values=watch()
  const steps=[
    {name:copy('Photos','Picha'),title:copy('Show your product','Onyesha bidhaa yako'),hint:copy('Add clear photos. Pick the first one customers will see.','Weka picha zilizo wazi. Chagua picha ya kwanza ambayo wateja wataona.')},
    {name:copy('Details','Maelezo'),title:copy('Describe what you sell','Eleza unachouza'),hint:copy('Use a searchable name and explain exactly what the customer receives.','Tumia jina linalopatikana kwa utafutaji na eleza anachopata mteja.')},
    {name:copy('Price & stock','Bei na idadi'),title:copy('Set your price and availability','Weka bei na upatikanaji'),hint:copy('Set the selling price in Tanzanian shillings and available units.','Weka bei kwa shilingi za Tanzania na idadi ya bidhaa zilizopo.')},
    {name:copy('Review','Kagua'),title:copy('Ready to list?','Uko tayari kuchapisha?'),hint:copy('Check the customer preview, then decide whether to publish or keep a draft.','Kagua mwonekano wa mteja, kisha chapisha au hifadhi rasimu.')},
  ]
  const category=categories.find(c=>c.id===values.category_id)

  useEffect(()=>{
    let mounted=true
    setCategoryLoading(true);setCategoryError(false)
    supabase.from('categories').select('*').order('sort_order').then(({data,error}:{data:Category[]|null;error:any})=>{
      if(!mounted)return
      if(error)setCategoryError(true);else setCategories(data??[])
      setCategoryLoading(false)
    },()=>{if(mounted){setCategoryError(true);setCategoryLoading(false)}})
    return()=>{mounted=false}
  },[supabase,categoryRetry])

  useEffect(()=>{
    if(firstMount.current){firstMount.current=false;return}
    heading.current?.focus()
    heading.current?.scrollIntoView?.({block:'start'})
  },[step])

  useEffect(()=>{
    const pool=previews.current
    return()=>{for(const preview of pool)URL.revokeObjectURL(preview);pool.clear()}
  },[])
  useEffect(()=>{
    function protect(event:BeforeUnloadEvent){
      if(!completed.current&&(isDirty||mediaDirty||saving)){event.preventDefault();event.returnValue=''}
    }
    window.addEventListener('beforeunload',protect)
    return()=>window.removeEventListener('beforeunload',protect)
  },[isDirty,mediaDirty,saving])

  function changeMedia(kind:ListingMediaKind,items:ListingMediaItem[]){
    const current=kind==='image'?images:videos
    for(const item of current)if(item.preview.startsWith('blob:')&&!items.some(next=>next.id===item.id)){
      URL.revokeObjectURL(item.preview);previews.current.delete(item.preview)
    }
    for(const item of items)if(item.preview.startsWith('blob:'))previews.current.add(item.preview)
    if(kind==='image')setImages(items);else setVideos(items)
    setMediaDirty(true);setMediaError('')
  }

  function go(index:number){setStep(index);setHighest(prev=>Math.max(prev,index));setExitConfirm(false)}
  async function next(){
    if(saving)return
    setSaveError('')
    if(step===1&&(categoryLoading||categoryError))return
    if(STEP_FIELDS[step].length>0&&!(await trigger(STEP_FIELDS[step],{shouldFocus:true})))return
    go(Math.min(step+1,3))
  }
  function leave(){
    if(saving)return
    if((isDirty||mediaDirty)&&!exitConfirm){setExitConfirm(true);return}
    completed.current=true
    router.push('/seller/products')
  }

  async function uploadItems(kind:ListingMediaKind,items:ListingMediaItem[],counter:{done:number;total:number}){
    const bucket=kind==='image'?'product-images':'product-videos'
    const result:string[]=[]
    for(const item of items){
      if(item.url){result.push(item.url);continue}
      if(!item.file)throw new Error(copy('A selected file is missing. Select it again.','Faili iliyochaguliwa haipo. Ichague tena.'))
      counter.done++
      setProgress(sellerCopy(lang,"Uploading media {0} of {1}…","Inapakia faili {0} kati ya {1}…",[counter.done,counter.total]))
      const extension=EXTENSION[item.file.type]
      if(!extension)throw new Error(copy('The selected file format is unsupported.','Aina ya faili iliyochaguliwa haitumiki.'))
      const path=`${seller.id}/${item.id}.${extension}`
      const storage=supabase.storage.from(bucket)
      const {data,error}=await storage.upload(path,item.file,{upsert:true,contentType:item.file.type})
      if(error||!data)throw new Error(sellerCopy(lang,"Couldn't upload {0}. Retry to continue.","Imeshindwa kupakia {0}. Jaribu tena.",[item.file.name]))
      const {data:urlData}=storage.getPublicUrl(data.path)
      if(!urlData.publicUrl)throw new Error(copy('Uploaded file could not be read.','Faili iliyopakiwa haipatikani.'))
      const url=urlData.publicUrl
      result.push(url)
      // Retain successful uploads across network failures; retry only unsaved media.
      const set=kind==='image'?setImages:setVideos
      set(previous=>previous.map(existing=>existing.id===item.id?{...existing,url,file:undefined}:existing))
    }
    return Array.from(new Set(result))
  }

  async function saveListing(data:FormData,requestedMode:SaveMode){
    if(busy.current)return
    const mode=product?.status==='rejected'?'rejected':requestedMode
    if(seller.status!=='approved'){setSaveError(copy('Store approval is required before saving.','Duka lazima liidhinishwe kabla ya kuhifadhi.'));return}
    if(mode==='active'&&images.length===0){setMediaError(copy('Add at least one photo before publishing.','Ongeza angalau picha moja kabla ya kuchapisha.'));go(0);return}
    if(mode==='active'&&data.stock_quantity===0){setError('stock_quantity',{message:copy('Add at least one available unit before publishing.','Ongeza angalau bidhaa moja kabla ya kuchapisha.')});go(2);return}
    // Pickup is informational in the current application; online checkout
    // still uses delivery. Store preferences remain editable fields.
    busy.current=true;setSaving(true);setSaveError('')
    setProgress(copy('Preparing listing…','Inaandaa bidhaa…'))
    try {
      if(!generatedSku.current)generatedSku.current=generateSKU(seller.store_name,data.name)
      const payload={...data,sku:data.sku||generatedSku.current,compare_at_price:data.compare_at_price||null,weight_grams:data.weight_grams||null}
      if(!draftCreated.current){
        if(!draftId.current)draftId.current=crypto.randomUUID()
        if(attemptedInsert.current){
          const {data:existing,error}=await supabase.from('products').select('id').eq('id',draftId.current).eq('seller_id',seller.id).maybeSingle()
          if(error)throw new Error(copy('Could not check the draft. Please retry.','Imeshindwa kukagua rasimu. Jaribu tena.'))
          if(existing)draftCreated.current=true
        }
        if(!draftCreated.current){
          attemptedInsert.current=true
          const {data:created,error}=await supabase.from('products').insert({id:draftId.current,...payload,status:'draft',seller_id:seller.id,slug:slugify(data.name)+'-'+draftId.current.slice(0,8)}).select('id').single()
          if(error||!created)throw new Error(copy('Could not start your listing. Please retry.','Imeshindwa kuunda rasimu. Jaribu tena.'))
          draftCreated.current=true
        }
      }
      const productId=draftId.current!
      const counter={done:0,total:[...images,...videos].filter(item=>!item.url).length}
      const urls=await uploadItems('image',images,counter)
      const videoUrls=await uploadItems('video',videos,counter)
      setProgress(copy('Saving listing details…','Inahifadhi maelezo ya bidhaa…'))
      const {data:oldImages,error:readImagesError}=await supabase.from('product_images').select('id,url,is_primary,sort_order').eq('product_id',productId)
      if(readImagesError)throw readImagesError
      for(let i=0;i<urls.length;i++){
        const url=urls[i],old=oldImages?.find((img:any)=>img.url===url)
        if(old){
          const {error}=await supabase.from('product_images').update({sort_order:i}).eq('id',old.id)
          if(error)throw error
        }else{
          const {error}=await supabase.from('product_images').insert({product_id:productId,url,sort_order:i,is_primary:false})
          if(error)throw error
        }
      }
      if(urls[0]){
        const currentCover=oldImages?.find((img:any)=>img.is_primary)
        if(currentCover?.url!==urls[0]){
          if(currentCover){
            const {error}=await supabase.from('product_images').update({is_primary:false}).eq('id',currentCover.id)
            if(error)throw error
          }
          const {error}=await supabase.from('product_images').update({is_primary:true}).eq('product_id',productId).eq('url',urls[0])
          if(error){
            if(currentCover)await supabase.from('product_images').update({is_primary:true}).eq('id',currentCover.id)
            throw error
          }
        }
      }
      // Only remove old media after replacements have been inserted.
      const removed=(oldImages??[]).filter((img:any)=>!urls.includes(img.url)).map((img:any)=>img.id)
      if(removed.length){const {error}=await supabase.from('product_images').delete().in('id',removed);if(error)throw error}

      const {data:oldVideos,error:videoError}=await supabase.from('product_videos').select('id,video_url').eq('product_id',productId)
      if(videoError)throw videoError
      for(const url of videoUrls){
        if(!oldVideos?.some((item:any)=>item.video_url===url)){
          const {error}=await supabase.from('product_videos').insert({product_id:productId,seller_id:seller.id,video_url:url})
          if(error)throw error
        }
      }
      const obsolete=(oldVideos??[]).filter((item:any)=>!videoUrls.includes(item.video_url)).map((item:any)=>item.id)
      if(obsolete.length){const {error}=await supabase.from('product_videos').delete().in('id',obsolete);if(error)throw error}

      // Publish only after every requested media and listing write succeeds.
      const {error}=await supabase.from('products').update({...payload,status:mode,updated_at:new Date().toISOString()}).eq('id',productId).eq('seller_id',seller.id).select('id').single()
      if(error)throw error
      await queryClient.invalidateQueries({queryKey:['seller','products']})
      await queryClient.invalidateQueries({queryKey:['seller','dashboard','stats']})
      completed.current=true
      toast.success(mode==='active'?copy('Product published','Bidhaa imechapishwa'):copy('Listing saved','Bidhaa imehifadhiwa'))
      router.push('/seller/products')
    }catch(err){
      const message=err instanceof Error?err.message:copy('Your changes could not be saved. Try again.','Mabadiliko hayajahifadhiwa. Jaribu tena.')
      setSaveError(message+(draftCreated.current&&!product?' '+copy('Your draft was started; retry here to finish without a duplicate.','Rasimu imeundwa; jaribu tena hapa bila kuunda nakala.'):''));
    }finally{busy.current=false;setSaving(false);setProgress('')}
  }

  function submit(mode:SaveMode){
    if(saving||categoryLoading||categoryError)return
    clearErrors('stock_quantity')
    return handleSubmit(data=>saveListing(data,mode), errs=>{
      const errorStep=firstStepForError(errs)
      if(errorStep>=0){go(errorStep);if(errs.sku||errs.weight_grams)setShowAdvanced(true)}
    })()
  }
  const rejected=product?.status==='rejected'
  const field=(name:FieldPath<FormData>)=>cn('input min-h-12 text-base sm:text-sm',errors[name]&&'border-destructive focus:border-destructive')
  const showError=(name:FieldPath<FormData>)=>errors[name]?<p id={`error-${name}`} role="alert" className="text-xs mt-1.5 text-destructive">{errors[name]?.message}</p>:null
  const fieldA11y=(name:FieldPath<FormData>)=>({'aria-invalid':Boolean(errors[name]),'aria-describedby':errors[name]?`error-${name}`:undefined})
  function stockStep(delta:number){
    const quantity=Number(values.stock_quantity)||0
    setValue('stock_quantity',Math.max(0,Math.min(2147483647,quantity+delta)),{shouldDirty:true,shouldValidate:true})
  }
  const preview=<ListingPreview values={values} images={images} lang={lang} category={category?sellerCopy(lang,category.name_en,category.name_sw):undefined} store={seller.store_name}/>
  return (
    <form noValidate onSubmit={e=>{e.preventDefault();if(step<3)void next()}} className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button type="button" disabled={saving} className="inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-muted-foreground hover:text-foreground" onClick={leave}><ArrowLeft className="w-4 h-4"/>{copy('All products','Bidhaa zote')}</button>
        <span className="text-xs text-muted-foreground rounded-full border border-border px-3 py-1.5">{rejected?copy('Rejected listing','Bidhaa iliyokataliwa'):product?.status==='active'?copy('Published listing','Bidhaa iliyochapishwa'):copy('Draft editor','Kihariri cha rasimu')}</span>
      </div>
      {exitConfirm&&<div role="alert" className="rounded-xl border border-border bg-card p-4 space-y-3"><p className="text-sm font-medium">{copy('Leave the editor? Unsaved changes will be lost.','Toka kwenye kihariri? Mabadiliko ambayo hayajahifadhiwa yatapotea.')}</p><div className="flex items-center gap-2"><button className="btn-secondary" type="button" onClick={()=>setExitConfirm(false)}>{copy('Keep editing','Endelea kuhariri')}</button><button className="btn-danger" type="button" onClick={leave}>{copy('Discard changes','Ondoa mabadiliko')}</button></div></div>}
      <header>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{product?copy('Edit product','Hariri bidhaa'):copy('Add product','Ongeza bidhaa')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{seller.store_name} · {sellerCopy(lang,"Step {0} of 4","Hatua ya {0} kati ya 4",[step+1])}</p>
      </header>
      <nav aria-label={copy('Listing steps','Hatua za bidhaa')} className="grid grid-cols-4 gap-1.5 sm:gap-3">
        {steps.map((item,index)=><button key={index} type="button" disabled={saving||index>highest} aria-current={index===step?'step':undefined} className="min-w-0 text-left min-h-11 rounded-md focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-default" onClick={()=>go(index)}>
          <span className={cn('block h-1.5 rounded-full mb-2 transition-colors',index<=step?'bg-brand-600':'bg-muted')}/>
          <span className={cn('flex gap-1 items-center text-[11px] leading-tight sm:text-xs font-medium',index===step?'text-foreground':index<step?'text-brand-700 dark:text-brand-300':'text-muted-foreground')}>{index<step?<Check className="h-3 w-3 shrink-0"/>:null}<span>{item.name}</span></span>
        </button>)}
      </nav>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(250px,0.6fr)] items-start">
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-5 min-w-0">
          <header className="space-y-1"><h2 ref={heading} tabIndex={-1} className="text-lg sm:text-xl font-semibold tracking-tight focus:outline-none scroll-mt-20">{steps[step].title}</h2><p className="text-sm text-muted-foreground">{steps[step].hint}</p></header>
          <fieldset disabled={saving} className="space-y-5 min-w-0">
            {step===0&&<>
              <ListingMedia kind="image" items={images} onChange={items=>changeMedia('image',items)} lang={lang} disabled={saving} error={mediaError}/>
              <p className="text-xs text-muted-foreground">{copy('A photo is required to publish. You can finish a draft without one.','Picha inahitajika ili kuchapisha. Unaweza kuhifadhi rasimu bila picha.')}</p>
              <div className="pt-4 border-t border-border">
                <button type="button" onClick={()=>setShowVideo(v=>!v)} aria-expanded={showVideo} className="w-full flex gap-2 justify-between items-center min-h-11 text-left"><span className="text-sm font-semibold">{copy('Add product video (optional)','Ongeza video ya bidhaa (hiari)')}</span><ChevronDown aria-hidden="true" className={cn('h-4 w-4 text-muted-foreground motion-safe:transition-transform',showVideo&&'rotate-180')}/></button>
                {showVideo&&<div className="pt-2"><ListingMedia kind="video" items={videos} onChange={items=>changeMedia('video',items)} lang={lang} disabled={saving}/></div>}
              </div>
            </>}
            {step===1&&<>
              <div>
                <label className="label" htmlFor="listing-name">{copy('Product name','Jina la bidhaa')} *</label>
                <input id="listing-name" {...register('name')} {...fieldA11y('name')} className={field('name')} placeholder={copy('e.g. Zanzibar handmade soap','Mf. Sabuni ya asili Zanzibar')} maxLength={120}/>
                {showError('name')}
              </div>
              <div>
                <label className="label" htmlFor="listing-category">{copy('Category','Aina ya bidhaa')} *</label>
                <select id="listing-category" {...register('category_id')} {...fieldA11y('category_id')} className={field('category_id')} disabled={categoryLoading||categoryError||saving}>
                  <option value="">{categoryLoading?copy('Loading categories…','Inapakia aina za bidhaa…'):copy('Choose a category','Chagua aina ya bidhaa')}</option>
                  {categories.map(c=><option key={c.id} value={c.id}>{sellerCopy(lang,c.name_en,c.name_sw)}</option>)}
                  {values.category_id&&!categories.some(c=>c.id===values.category_id)&&<option value={values.category_id}>{copy('Current category','Aina ya sasa')}</option>}
                </select>
                {showError('category_id')}
                {categoryError&&<div className="mt-2 flex flex-wrap items-center gap-2 text-sm" role="alert"><span>{copy('Categories could not load.','Aina za bidhaa hazijapakiwa.')}</span><button type="button" onClick={()=>setCategoryRetry(v=>v+1)} className="underline font-semibold min-h-9">{copy('Retry','Jaribu tena')}</button></div>}
              </div>
              <div>
                <div className="flex justify-between items-baseline gap-2"><label className="label" htmlFor="listing-description">{copy('Description','Maelezo')} *</label><span className="text-xs tabular-nums text-muted-foreground">{values.description?.length??0}/5000</span></div>
                <textarea id="listing-description" {...register('description')} {...fieldA11y('description')} className={cn(field('description'),'min-h-32 resize-y')} rows={4} maxLength={5000} placeholder={copy('Colour, size, materials, condition, or what is included…','Rangi, ukubwa, malighafi, hali au vitu vilivyojumuishwa…')}/>
                {showError('description')}
              </div>
              <label className="flex items-center gap-3 p-3 border border-border rounded-xl cursor-pointer min-h-14">
                <input type="checkbox" {...register('is_made_in_zanzibar')} className="w-5 h-5 accent-brand-600 shrink-0"/>
                <div><p className="text-sm font-medium">{copy('Made in Zanzibar','Imetengenezwa Zanzibar')}</p><p className="text-xs text-muted-foreground mt-0.5">{copy('Select only if the product is made locally.','Chagua tu ikiwa bidhaa imetengenezwa Zanzibar.')}</p></div>
              </label>
              <div><label className="label" htmlFor="listing-location">{copy('Location (optional)','Eneo (hiari)')}</label><input id="listing-location" {...register('location_area')} {...fieldA11y('location_area')} className={field('location_area')} placeholder={copy('e.g. Stone Town, Zanzibar','Mf. Mji Mkongwe, Zanzibar')}/>{showError('location_area')}</div>
            </>}
            {step===2&&<>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label htmlFor="listing-price" className="label">{copy('Selling price','Bei ya kuuza')} *</label><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">TSh</span><input id="listing-price" type="number" inputMode="numeric" min={100} step={1} {...register('price')} {...fieldA11y('price')} className={cn(field('price'),'pl-12 tabular-nums')} placeholder="15000"/></div>{showError('price')}</div>
                <div><label htmlFor="listing-original-price" className="label">{copy('Original price (optional)','Bei ya awali (hiari)')}</label><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">TSh</span><input id="listing-original-price" type="number" min={0} inputMode="numeric" step={1} {...register('compare_at_price')} {...fieldA11y('compare_at_price')} className={cn(field('compare_at_price'),'pl-12 tabular-nums')} placeholder="20000"/></div>{showError('compare_at_price')}</div>
              </div>
              {Number(values.compare_at_price)>Number(values.price)&&Number(values.price)>0&&<p className="text-sm text-brand-700 dark:text-brand-300 bg-muted rounded-xl p-3">{copy('Discount shown to customers:','Punguzo litakaloonekana kwa wateja:')} {Math.round((Number(values.compare_at_price)-Number(values.price))/Number(values.compare_at_price)*100)}%</p>}
              <div>
                <label className="label" htmlFor="listing-stock">{copy('Units available','Idadi ya bidhaa zilizopo')} *</label>
                <div className="flex items-center gap-2 max-w-xs"><button type="button" disabled={Number(values.stock_quantity)<=0||saving} aria-label={copy('Decrease stock','Punguza idadi')} onClick={()=>stockStep(-1)} className="w-12 h-12 shrink-0 rounded-xl border border-border bg-background font-semibold text-lg disabled:opacity-40">−</button><input id="listing-stock" type="number" inputMode="numeric" min={0} step={1} {...register('stock_quantity')} {...fieldA11y('stock_quantity')} className={cn(field('stock_quantity'),'text-center tabular-nums')}/><button type="button" disabled={saving} aria-label={copy('Increase stock','Ongeza idadi')} onClick={()=>stockStep(1)} className="w-12 h-12 shrink-0 rounded-xl border border-border bg-background font-semibold text-lg">+</button></div>
                <p className="text-xs text-muted-foreground mt-1.5">{copy('0 units can be saved as a draft. Publishing requires at least one unit.','Unaweza kuhifadhi rasimu yenye idadi 0. Kuchapisha kunahitaji angalau bidhaa moja.')}</p>{showError('stock_quantity')}
              </div>
              <section className="border-t border-border pt-4 space-y-2">
                <button type="button" onClick={()=>setShowAdvanced(v=>!v)} aria-expanded={showAdvanced} className="w-full flex min-h-11 items-center justify-between text-left text-sm font-semibold">{copy('More inventory details (optional)','Maelezo zaidi ya bidhaa (hiari)')}<ChevronDown aria-hidden="true" className={cn('h-4 w-4 text-muted-foreground motion-safe:transition-transform',showAdvanced&&'rotate-180')}/></button>
                {showAdvanced&&<div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="listing-sku">{copy('SKU / stock code','SKU / msimbo wa bidhaa')}</label><input id="listing-sku" {...register('sku')} {...fieldA11y('sku')} className={field('sku')} placeholder={copy('Generated automatically','Hutengenezwa kiotomatiki')}/>{showError('sku')}</div><div><label className="label" htmlFor="listing-weight">{copy('Weight (grams)','Uzito (gramu)')}</label><input id="listing-weight" type="number" inputMode="numeric" min={0} step={1} {...register('weight_grams')} {...fieldA11y('weight_grams')} className={field('weight_grams')} placeholder="500"/>{showError('weight_grams')}</div></div>}
              </section>
              <section className="border-t border-border pt-4 space-y-3">
                <h3 className="text-sm font-semibold">{copy('Fulfilment preferences','Mapendeleo ya usafirishaji')}</h3>
                <p className="text-xs text-muted-foreground">{copy('These are store listing preferences. Online checkout currently uses delivery.','Haya ni mapendeleo ya bidhaa. Malipo ya mtandaoni kwa sasa hutumia usafirishaji.')}</p>
                <label className="flex gap-3 items-center min-h-11"><input type="checkbox" {...register('delivery_available')} className="w-5 h-5 accent-brand-600"/><span className="text-sm">{copy('Delivery available','Usafirishaji unapatikana')}</span></label>
                <label className="flex gap-3 items-center min-h-11"><input type="checkbox" {...register('pickup_available')} className="w-5 h-5 accent-brand-600"/><span className="text-sm">{copy('Pickup available','Kuchukua dukani kunapatikana')}</span></label>
              </section>
            </>}
            {step===3&&<>
              <div className="lg:hidden">{preview}</div>
              <dl className="divide-y divide-border text-sm rounded-xl border border-border overflow-hidden">
                {[
                  {label:copy('Photos & videos','Picha na video'),value:sellerCopy(lang,"{0} photos · {1} videos","Picha {0} · Video {1}",[images.length,videos.length]),step:0},
                  {label:copy('Product details','Maelezo ya bidhaa'),value:values.name||'—',step:1},
                  {label:copy('Price & stock','Bei na idadi'),value:`${formatTZS(Number(values.price)||0,lang)} · ${values.stock_quantity??0} ${copy('units','bidhaa')}`,step:2},
                ].map(row=><div key={row.step} className="p-3 flex items-center gap-3 justify-between"><div className="min-w-0"><dt className="text-xs text-muted-foreground">{row.label}</dt><dd className="mt-0.5 font-medium break-words">{row.value}</dd></div><button type="button" className="text-brand-600 dark:text-brand-300 font-medium min-h-10 px-2 shrink-0" onClick={()=>go(row.step)} aria-label={sellerCopy(lang,"Edit {0}","Hariri {0}",[row.label])}>{copy('Edit','Hariri')}</button></div>)}
              </dl>
              {rejected?<p role="status" className="flex gap-2 items-start p-3 text-sm rounded-xl bg-muted"><CircleAlert className="w-4 h-4 shrink-0 mt-0.5"/>{copy('This listing was rejected. You can save edits but it stays hidden until support reviews it.','Bidhaa hii imekataliwa. Unaweza kuhifadhi mabadiliko, lakini itabaki imefichwa hadi ikaguliwe.')}</p>:<div className="space-y-2">
                <div className="rounded-xl border border-border p-3"><p className="text-sm font-semibold">{copy('Publish listing','Chapisha bidhaa')}</p><p className="text-xs text-muted-foreground mt-1">{copy('Customers can see and order it after all uploads and validation finish.','Wateja wataiona na kuiagiza baada ya upakiaji na ukaguzi kukamilika.')}</p></div>
                <div className="rounded-xl border border-border p-3"><p className="text-sm font-semibold">{copy('Save as draft','Hifadhi rasimu')}</p><p className="text-xs text-muted-foreground mt-1">{copy('Keep it hidden and return to finish or publish later.','Itaendelea kufichwa hadi utakapokamilisha au kuchapisha.')}</p></div>
              </div>}
            </>}
          </fieldset>
          {saveError&&<div role="alert" className="rounded-xl border border-destructive/40 p-3 bg-destructive/5 text-sm text-destructive">{saveError}</div>}
          {saving&&<p role="status" aria-live="polite" className="min-h-11 rounded-xl border border-border bg-muted/50 p-3 flex items-center gap-2 text-sm"><Loader2 className="w-4 h-4 motion-safe:animate-spin shrink-0"/>{progress}</p>}
          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 px-4 bg-card/95 backdrop-blur-sm border-t border-border py-3 flex flex-wrap gap-2 items-center sm:static sm:mx-0 sm:px-0 sm:pt-4 sm:pb-0">
            {step>0&&<button type="button" disabled={saving} onClick={()=>go(step-1)} className="btn-secondary min-h-12 gap-1.5"><ChevronLeft className="w-4 h-4"/>{copy('Back','Nyuma')}</button>}
            {step<3?<button type="button" onClick={()=>void next()} disabled={saving||(step===1&&(categoryLoading||categoryError))} className="btn-primary flex-1 ml-auto min-h-12 gap-2">{copy('Continue','Endelea')}<ArrowRight className="w-4 h-4" /></button>:rejected? <button type="button" onClick={()=>void submit('rejected')} disabled={saving||categoryLoading||categoryError} className="btn-primary flex-1 min-h-12">{copy('Save changes','Hifadhi mabadiliko')}</button>:<div className="flex flex-1 flex-col sm:flex-row gap-2 min-w-[180px]">
              <button type="button" disabled={saving||categoryLoading||categoryError} onClick={()=>void submit('draft')} className="btn-secondary flex-1 min-h-12 gap-1.5"><Save className="w-4 h-4"/>{copy('Save draft','Hifadhi rasimu')}</button>
              <button type="button" disabled={saving||categoryLoading||categoryError} onClick={()=>void submit('active')} className="btn-primary flex-1 min-h-12">{product?.status==='active'?copy('Update listing','Sasisha bidhaa'):copy('Publish product','Chapisha bidhaa')}</button>
            </div>}
          </div>
        </section>
        <aside className="hidden lg:block sticky top-6 min-w-0">{preview}</aside>
      </div>
    </form>
  )
}

function ListingPreview({values,images,store,category,lang}:{values:FormData;images:ListingMediaItem[];store:string;category?:string;lang:Language}){
  const copy=(en:string,sw:string)=>sellerCopy(lang,en,sw)
  return <section className="rounded-2xl border border-border bg-card p-3.5 space-y-3">
    <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">{copy('Customer preview','Mwonekano kwa mteja')}</h3><span className="text-[10px] font-medium text-muted-foreground">{copy('Preview only','Mwonekano tu')}</span></div>
    <div className="relative aspect-[4/3] rounded-xl bg-muted overflow-hidden border border-border flex items-center justify-center">
      {images[0]?<Image src={images[0].preview} alt={copy('Product cover','Picha kuu ya bidhaa')} fill unoptimized sizes="(max-width: 639px) 80vw, 320px" className="object-contain"/>:<ImageIcon className="w-9 h-9 text-muted-foreground"/>}
    </div>
    <div className="min-w-0 p-1 space-y-2">
      <p className="text-xs text-muted-foreground truncate">{store}{category?' · '+category:''}</p>
      <h4 className="font-semibold break-words text-base">{values.name?.trim()||copy('Your product name','Jina la bidhaa yako')}</h4>
      <div className="flex gap-2 items-center flex-wrap"><span className="text-lg font-semibold tabular-nums">{Number(values.price)>0?formatTZS(Number(values.price),lang):copy('Price not set','Bei haijawekwa')}</span>{Number(values.compare_at_price)>Number(values.price)&&Number(values.price)>0&&<span className="text-xs line-through text-muted-foreground">{formatTZS(Number(values.compare_at_price),lang)}</span>}</div>
      <p className="text-xs text-muted-foreground inline-flex gap-1.5 items-center"><Package className="w-3.5 h-3.5"/>{Number(values.stock_quantity)>0?sellerCopy(lang,"{0} units available","Bidhaa {0} zinapatikana",[values.stock_quantity]):copy('Not in stock yet','Haipo kwa sasa')}</p>
      {values.description&&<p className="text-xs text-muted-foreground line-clamp-3 break-words">{values.description}</p>}
    </div>
  </section>
}
