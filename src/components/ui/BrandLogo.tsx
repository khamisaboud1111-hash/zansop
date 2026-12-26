'use client'
import Link from 'next/link'
import {cn} from '@/utils'
interface BrandLogoProps{variant?:'mark'|'wordmark'|'full';href?:string;size?:'sm'|'md'|'lg';className?:string}
export function BrandLogo({variant='wordmark',href,size='md',className}:BrandLogoProps){
 const content=<><svg aria-hidden="true" viewBox="0 0 48 48" className={cn('shrink-0',size==='sm'?'size-7':size==='lg'?'size-11':'size-9')}><rect width="48" height="48" rx="13" fill="#17483c"/><path d="M15 17.5h18l2.5 19a2.5 2.5 0 0 1-2.5 2.5H15a2.5 2.5 0 0 1-2.5-2.5l2.5-19Z" fill="#f9f8f3"/><path d="M19 18v-3a5 5 0 1 1 10 0v3" fill="none" stroke="#f9f8f3" strokeWidth="2.8" strokeLinecap="round"/><path d="M19.4 23.4h9.2l-9.2 10h9.2" fill="none" stroke="#17483c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg>{variant!=='mark'&&<span className="flex flex-col leading-none"><span className={cn('font-display font-bold tracking-[-.065em] text-[#173e35] dark:text-white',size==='lg'?'text-3xl':size==='sm'?'text-xl':'text-2xl')}>zanshop</span>{variant==='full'&&<span className="mt-1 text-[10px] font-medium tracking-wider text-muted-foreground">ZANZIBAR MARKETPLACE</span>}</span>}</>
 const classes=cn('inline-flex min-w-fit items-center gap-2.5',className)
 return href?<Link href={href} aria-label="Zanshop home" className={classes}>{content}</Link>:<span aria-label="Zanshop" className={classes}>{content}</span>
}
