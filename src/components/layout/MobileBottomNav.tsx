'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, LayoutGrid, ShoppingCart, Package, User } from 'lucide-react'
import { cn } from '@/utils'
import { useLangStore, useCartStore, selectCartItemCount } from '@/store'
import { t, type TranslationKey } from '@/i18n/translations'

const LINKS: { href: string; icon: any; labelKey: TranslationKey }[] = [
  { href: '/', icon: Home, labelKey: 'home' },
  { href: '/search', icon: LayoutGrid, labelKey: 'browse' },
  { href: '/cart', icon: ShoppingCart, labelKey: 'cart' },
  { href: '/orders', icon: Package, labelKey: 'orders' },
  { href: '/settings', icon: User, labelKey: 'account' },
]

export default function MobileBottomNav() {
  const pathname = usePathname()
  const lang = useLangStore((s) => s.lang)
  const count = useCartStore(selectCartItemCount)

  if(pathname === '/checkout' || pathname.startsWith('/products/')) return null
  return (
    <nav className="market-bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-40 px-2.5 pb-[max(.5rem,env(safe-area-inset-bottom))]">
      <div className="market-glass-nav flex h-[66px] items-center justify-around rounded-[24px] px-1">
        {LINKS.map((link) => {
          const Icon = link.icon
          const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href)
          return (
            <Link
              key={link.href} aria-current={active?'page':undefined}
              href={link.href}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-w-0 flex-1 h-full transition-colors',
                active ? 'text-[#0758A7] dark:text-sky-300' : 'text-slate-600 dark:text-slate-300 hover:text-[#0758A7]'
              )}
            >
              <span className={cn("relative flex h-8 w-12 items-center justify-center rounded-[13px]",active && "bg-sky-100/90 dark:bg-sky-900/70")}><Icon className={cn('w-[21px] h-[21px] motion-safe:transition-transform', active && 'scale-105')} />{link.href==='/cart'&&count>0&&<span className="absolute -right-2 -top-2 grid size-4 place-items-center rounded-full bg-[#0758A7] text-[10px] font-bold text-white">{Math.min(count,99)}</span>}</span>
              <span className="text-[11px] font-semibold leading-tight text-center truncate max-w-full">{t(link.labelKey, lang)}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

