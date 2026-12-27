'use client'


import { sellerCopy } from '@/i18n/seller-copy'
import { useEffect, useRef, useState } from 'react'
import { Camera, Check, ImagePlus, Trash2, Upload, Video } from 'lucide-react'
import Image from 'next/image'
import { cn } from '@/utils'

export type ListingMediaItem = {
  id: string
  preview: string
  url?: string
  file?: File
}
export type ListingMediaKind = 'image' | 'video'
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska']
export type ListingMediaError = 'fileType' | 'fileSize' | 'tooMany'
const LIMITS = {image:6,video:2} as const
const MB = {image:5,video:50} as const

export function validateListingFile(file: File, kind:ListingMediaKind): ListingMediaError|null {
  if (!(kind==='image'?PHOTO_TYPES:VIDEO_TYPES).includes(file.type)) return 'fileType'
  if(file.size>MB[kind]*1024*1024) return 'fileSize'
  return null
}

interface Props {
  kind: ListingMediaKind
  items: ListingMediaItem[]
  onChange: (items: ListingMediaItem[]) => void
  lang: import('@/i18n/translations').Language
  disabled?:boolean
  error?: string
}
export default function ListingMedia({kind,items,onChange,lang,disabled,error}:Props){

  const copy=(en:string,swa:string)=>sellerCopy(lang,en,swa)
  const fileInput=useRef<HTMLInputElement>(null)
  const cameraInput=useRef<HTMLInputElement>(null)
  const [localError,setLocalError]=useState<string|null>(null)
  const [dragging,setDragging]=useState(false)
  const [previewIndex,setPreviewIndex]=useState(0)
  const selected=items[previewIndex]??items[0]
  // Keep previews alive while navigating the editor. The parent owns the
  // media objects and revokes previews on editor unmount/removal instead.
  useEffect(()=>{
    if(previewIndex>=items.length)setPreviewIndex(Math.max(0,items.length-1))
  },[items.length,previewIndex])

  function addFiles(files:FileList|null){
    if(disabled||!files?.length)return
    setLocalError(null)
    const accepted:ListingMediaItem[]=[]
    const rejected:string[]=[]
    for(const file of Array.from(files)){
      const failure=validateListingFile(file,kind)
      if(failure==='fileType'){rejected.push(sellerCopy(lang,"{0}: unsupported format","{0}: aina ya faili haitumiki",[file.name]));continue}
      if(failure==='fileSize'){rejected.push(sellerCopy(lang,"{0}: exceeds {1} MB","{0}: linazidi MB {1}",[file.name,MB[kind]]));continue}
      if(items.length+accepted.length>=LIMITS[kind]){rejected.push(sellerCopy(lang,"Maximum {0} files","Faili zisizozidi {0}",[LIMITS[kind]]));break}
      const preview=URL.createObjectURL(file)
      accepted.push({id:crypto.randomUUID(),preview,file})
    }
    if(accepted.length>0)onChange([...items,...accepted])
    if(rejected.length>0)setLocalError(rejected.join(' · '))
    if(fileInput.current)fileInput.current.value=''
    if(cameraInput.current)cameraInput.current.value=''
  }
  const noun=kind==='image'?copy('photo','picha'):copy('video','video')
  function remove(index:number){
    let next=items.filter((_,i)=>i!==index)
    onChange(next)
    setPreviewIndex(Math.min(index,Math.max(next.length-1,0)))
    setLocalError(null)
  }
  function makeCover(index:number){
    if(index===0)return
    const next=[...items]
    const [item]=next.splice(index,1)
    next.unshift(item);onChange(next);setPreviewIndex(0)
  }
  return <div className="space-y-3">
    <div className="flex items-center justify-between gap-2">
      <p className="font-medium text-sm text-foreground">{kind==='image'?copy('Product photos','Picha za bidhaa'):copy('Product videos (optional)','Video za bidhaa (hiari)')}</p>
      <span className="text-xs tabular-nums text-muted-foreground">{items.length} / {LIMITS[kind]}</span>
    </div>
    {selected&&kind==='image'&&<div className="relative aspect-[4/3] sm:aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-muted">
      <Image src={selected.preview} alt={copy('Selected product photo','Picha ya bidhaa iliyochaguliwa')} fill unoptimized sizes="(max-width: 639px) 100vw, 520px" className="object-contain" />
      <span className="absolute top-3 left-3 rounded-full bg-background/95 border border-border px-3 py-1.5 text-xs font-medium shadow-sm">{previewIndex===0?copy('Cover photo','Picha kuu'):sellerCopy(lang,"Photo {0}","Picha {0}",[previewIndex+1])}</span>
      {previewIndex!==0&&<button type="button" className="absolute bottom-3 right-3 rounded-full bg-background text-foreground px-3 py-2 text-sm font-semibold shadow-sm border border-border min-h-11" disabled={disabled} onClick={()=>makeCover(previewIndex)}>{copy('Make cover','Weka kuwa kuu')}</button>}
    </div>}
    {items.length>0&&<ul className={cn('grid gap-2',kind==='image'?'grid-cols-3 sm:grid-cols-6':'grid-cols-2')} aria-label={kind==='image'?copy('Photos','Picha'):copy('Videos','Video')}>
      {items.map((item,index)=><li key={item.id} className="relative min-w-0">
        {kind==='image'?<button type="button" aria-label={sellerCopy(lang,"View photo {0}","Tazama picha {0}",[index+1])} aria-pressed={index===previewIndex} onClick={()=>setPreviewIndex(index)} className={cn('relative w-full aspect-square rounded-xl overflow-hidden border-2 bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',index===previewIndex?'border-brand-500':'border-transparent')}>
          <Image src={item.preview} alt="" fill unoptimized sizes="110px" className="object-cover" />
          {index===0&&<span className="absolute bottom-1 left-1 rounded-full bg-background/95 text-foreground text-[10px] px-1.5 py-0.5 shadow-sm">{copy('Cover','Kuu')}</span>}
        </button>:<video src={item.preview} aria-label={sellerCopy(lang,"Video {0}","Video {0}",[index+1])} controls muted playsInline preload="metadata" className="aspect-video rounded-xl bg-muted w-full object-contain"/>}
        <button type="button" disabled={disabled} aria-label={sellerCopy(lang,"Remove {0} {1}","Ondoa {0} {1}",[noun,index+1])} onClick={()=>remove(index)} className="absolute top-1 right-1 w-10 h-10 sm:w-9 sm:h-9 rounded-full shadow-sm flex items-center justify-center bg-background/95 text-foreground border border-border hover:bg-destructive hover:text-white focus-visible:ring-2 focus-visible:ring-brand-500 z-10"><Trash2 className="w-4 h-4"/></button>
      </li>)}
    </ul>}
    {items.length<LIMITS[kind]&&<div onDragOver={e=>{e.preventDefault();if(!disabled)setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);addFiles(e.dataTransfer.files)}} className={cn('rounded-2xl border-2 border-dashed transition-colors',dragging?'border-brand-500 bg-brand-50 dark:bg-brand-900/20':'border-border bg-muted/30')}>
      <button type="button" disabled={disabled} onClick={()=>fileInput.current?.click()} className="min-h-20 w-full flex items-center text-left gap-3 p-4 rounded-2xl focus-visible:ring-2 focus-visible:ring-brand-500">
        <div className="w-11 h-11 shrink-0 rounded-xl border border-border bg-background flex items-center justify-center">{kind==='image'?<ImagePlus className="h-5 w-5"/>:<Video className="h-5 w-5"/>}</div><div className="flex-1 min-w-0"><p className="text-sm font-semibold">{kind==='image'?copy('Select photos','Chagua picha'):copy('Select videos','Chagua video')}</p><p className="text-xs text-muted-foreground">{kind==='image'?copy('JPG, PNG, WebP, GIF · up to 5 MB each','JPG, PNG, WebP, GIF · hadi MB 5'):copy('MP4, WebM, MOV, MKV · up to 50 MB each','MP4, WebM, MOV, MKV · hadi MB 50')}</p></div><Upload className="w-4 h-4 text-muted-foreground shrink-0"/>
      </button>
      {kind==='image'&&<button type="button" disabled={disabled} onClick={()=>cameraInput.current?.click()} className="sm:hidden w-full min-h-12 border-t border-border/70 flex gap-2 items-center justify-center text-sm font-medium"><Camera className="w-4 h-4"/>{copy('Take a photo','Piga picha')}</button>}
    </div>}
    {kind==='image'&&<input ref={cameraInput} type="file" accept={PHOTO_TYPES.join(',')} capture="environment" aria-label={copy('Take a product photo','Piga picha ya bidhaa')} className="sr-only" tabIndex={-1} disabled={disabled} onChange={e=>addFiles(e.target.files)}/>}
    <input ref={fileInput} type="file" multiple accept={(kind==='image'?PHOTO_TYPES:VIDEO_TYPES).join(',')} aria-label={kind==='image'?copy('Choose product images','Chagua picha za bidhaa'):copy('Choose product videos','Chagua video za bidhaa')} className="sr-only" tabIndex={-1} disabled={disabled} onChange={e=>addFiles(e.target.files)} />
    {kind==='image'&&<p className="text-xs text-muted-foreground">{copy('The cover photo is shown first in the marketplace. Tap a thumbnail to preview or change it.','Picha kuu huonekana kwanza sokoni. Gusa picha ndogo kuiona au kubadilisha picha kuu.')}</p>}
    {items.some(item=>!!item.file)&&<p className="text-xs flex gap-1.5 items-center text-muted-foreground"><Check className="w-3.5 h-3.5 text-emerald-600"/>{copy('Selected files will upload when you save.','Faili zilizochaguliwa zitapakiwa ukihifadhi.')}</p>}
    {(localError||error)&&<p role="alert" className="text-sm text-destructive">{localError||error}</p>}
  </div>
}
