'use client'

import { useEffect, useState } from 'react'
import { SheetContent } from '@/components/ui/sheet'
import { cn } from '@/utils'

type Props = React.ComponentProps<typeof SheetContent>

// Open UI's Linear (1379141033) and Shop (1935488273) references keep
// the underlying task anchored while a transient, focused sheet opens.
export function SellerActionSheet({ className, ...props }: Props) {
  const [compact,setCompact]=useState(false)
  useEffect(()=>{
    if (!window.matchMedia) return
    const query=window.matchMedia('(max-width: 639px)')
    const update=()=>setCompact(query.matches)
    update();query.addEventListener('change',update)
    return()=>query.removeEventListener('change',update)
  },[])
  return <SheetContent {...props} side={compact?'bottom':'right'} className={cn('overflow-y-auto overscroll-contain motion-reduce:animate-none motion-reduce:transition-none',compact?'max-h-[91dvh] rounded-t-2xl pb-8':'w-full sm:max-w-md',className)} />
}
