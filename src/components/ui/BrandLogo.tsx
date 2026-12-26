'use client'
import Link from 'next/link'
import {cn} from '@/utils'
interface BrandLogoProps{variant?:'mark'|'wordmark'|'full';href?:string;size?:'sm'|'md'|'lg';className?:string}
export function BrandLogo({variant='wordmark',href,size='md',className}:BrandLogoProps){
 const content=<><svg aria-hidden="true" viewBox="0 0 40 40" className={cn('shrink-0',size==='sm'?'size-7':size==='lg'?'size-11':'size-9')}><rect width="40" height="40" rx="10" fill="#17483c"/><path d="M11 16h18v15H11z" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round"/><path d="M16 16v-3.5a4 4 0 0 1 8 0V16" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"/><path d="m17 20 6 0-6 7h6" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/></svg>{variant!=='mark'&&<span className="flex flex-col leading-none"><span className={cn('font-display font-bold tracking-[-.065em] text-[#173e35] dark:text-white',size==='lg'?'text-3xl':size==='sm'?'text-xl':'text-2xl')}>zanshop<span className="text-[#bf7950]">.</span></span>{variant==='full'&&<span className="mt-1 text-[10px] font-medium tracking-wider text-muted-foreground">ZANZIBAR MARKETPLACE</span>}</span>}</>
 const classes=cn('inline-flex min-w-fit items-center gap-2.5',className)
 return href?<Link href={href} aria-label="Zanshop home" className={classes}>{content}</Link>:<span aria-label="Zanshop" className={classes}>{content}</span>
}
