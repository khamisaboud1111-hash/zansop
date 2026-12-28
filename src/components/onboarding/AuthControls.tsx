'use client'

import { authT } from '@/i18n/auth-copy'
import type { Language } from '@/i18n/translations'
import { Eye, EyeOff, Loader2, AlertCircle, Mail, LockKeyhole, UserRound, Phone } from 'lucide-react'
import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/utils'

export const actionClass = 'inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full bg-[#0758A7] px-5 py-3 text-[15px] font-semibold text-white shadow-[0_5px_14px_rgba(7,88,167,.16)] transition-[background-color,transform,box-shadow] duration-150 hover:bg-[#064580] dark:bg-[#76C9FF] dark:text-[#062244] dark:hover:bg-[#A5DFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-safe:active:scale-[0.975] motion-safe:active:shadow-none'
export const secondaryClass = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-white dark:bg-[#101F32] px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 disabled:opacity-50'
const fieldClass = 'min-h-[54px] w-full rounded-full border border-slate-200/80 bg-[#F2F6FA] px-4 py-3 dark:border-slate-700 dark:bg-[#101F32] text-base text-foreground outline-none transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 disabled:opacity-60'

export function AuthField({ label, id, error, hint, trailing, className, ...props }: InputHTMLAttributes<HTMLInputElement> & {
  label: string; id: string; error?: string; hint?: string; trailing?: ReactNode;
}) {
  const Icon=props.type==='email'?Mail:props.type==='tel'?Phone:props.autoComplete==='name'?UserRound:undefined
  return <div>
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-foreground">{label}</label>{trailing}
    </div>
    <div className="relative">
      {Icon&&<Icon className="pointer-events-none absolute start-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-500 dark:text-slate-400" strokeWidth={1.75} aria-hidden="true"/>}
      <input {...props} id={id} aria-invalid={!!error} aria-describedby={error ? id+'-error' : hint ? id+'-hint' : undefined} className={cn(fieldClass, Icon&&'ps-12',error && 'border-red-500', className)}/>
    </div>
    {error ? <p role="alert" id={id+'-error'} className="mt-1.5 text-sm text-red-700 dark:text-red-300">{error}</p> : hint && <p id={id+'-hint'} className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
  </div>
}

export function PasswordField({ label, id, lang, error, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string; lang: Language; error?: string; hint?: string }) {
  const [visible,setVisible] = useState(false)
  return <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
    <div className="relative">
      <LockKeyhole className="pointer-events-none absolute start-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-500 dark:text-slate-400" strokeWidth={1.75} aria-hidden="true"/>
      <input {...props} id={id} type={visible ? 'text' : 'password'} aria-invalid={!!error} aria-describedby={error ? id+'-error' : hint ? id+'-hint' : undefined} className={cn(fieldClass, 'ps-12 pe-14', error && 'border-red-500')}/>
      <button type="button" onClick={()=>setVisible(x=>!x)} className="absolute end-0 top-0 grid h-[54px] w-12 place-items-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-full" aria-label={visible ? (authT(lang,'hidePassword')) : (authT(lang,'showPassword'))} aria-pressed={visible} disabled={props.disabled}>{visible ? <EyeOff className="size-5" aria-hidden/> : <Eye className="size-5" aria-hidden/>}</button>
    </div>
    {error ? <p role="alert" id={id+'-error'} className="mt-1.5 text-sm text-red-700 dark:text-red-300">{error}</p> : hint && <p id={id+'-hint'} className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
  </div>
}

export function InlineAuthError({ children }: {children: ReactNode}) {
  return <div role="alert" className="flex gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200"><AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0"/><span>{children}</span></div>
}

export function AuthAction({ loading, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & {loading?: boolean}) {
  return <button {...props} disabled={loading || props.disabled} aria-busy={loading || undefined} className={cn(actionClass,'w-full',props.className)}>{loading && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden/>}{children}</button>
}
