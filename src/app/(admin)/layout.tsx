'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { LayoutDashboard, Store, Package, ShoppingBag, Percent, ArrowLeft, ShieldCheck, Bike, Truck, ChevronRight } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { PageLoader } from '@/components/ui'
import { cn } from '@/utils'
import RoleMobileNav, { type RoleNavItem } from '@/components/shared/RoleMobileNav'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'

const NAV: RoleNavItem[] = [
  { href: '/admin/dashboard', labelKey: 'navDashboard', icon: LayoutDashboard },
  { href: '/admin/orders', labelKey: 'navOrders', icon: ShoppingBag },
  { href: '/admin/deliveries', labelKey: 'navDeliveries', icon: Truck },
  { href: '/admin/sellers', labelKey: 'navSellers', icon: Store },
  { href: '/admin/verification', labelKey: 'navVerification', icon: ShieldCheck },
  { href: '/admin/riders', labelKey: 'navRiders', icon: Bike },
  { href: '/admin/products', labelKey: 'navProducts', icon: Package },
  { href: '/admin/commissions', labelKey: 'navCommissions', icon: Percent },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { profile, loading, error } = useUser()
  const lang = useLangStore((state) => state.lang)
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  if (loading) return <PageLoader />

  if (error || !profile || profile.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="card p-8 text-center max-w-sm w-full">
          <div className="mb-3 flex justify-end"><LanguageSwitcher variant="icon" /></div>
          <ShieldCheck className="w-10 h-10 text-muted-foreground mx-auto mb-4" aria-hidden />
          <h1 className="font-bold text-lg text-foreground mb-2">{error ? (t('adminAccountVerifyFailed', lang)) : t('accessDenied', lang)}</h1>
          <p className="text-sm text-muted-foreground mb-5">{t('adminWorkspaceOnly', lang)}</p>
          {error ? <button onClick={() => window.location.reload()} className="btn-secondary w-full justify-center min-h-11">{t('tryAgain', lang)}</button> : !profile ? <Link href={`/onboarding?mode=signin&redirect=${encodeURIComponent(pathname)}`} className="btn-primary w-full justify-center min-h-11">{t('login', lang)}</Link> : null}
          <Link href="/" className="btn-secondary w-full justify-center mt-2 min-h-11">{t('returnHome', lang)}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <aside className="hidden sm:flex flex-col w-56 lg:w-64 shrink-0 bg-card border-r border-border sticky top-0 h-[100dvh] overflow-y-auto">
        <div className="px-5 py-5 border-b border-border">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-4"><ArrowLeft className="w-3.5 h-3.5" aria-hidden /> {t('backToShop', lang)}</Link>
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"><ShieldCheck className="size-5" aria-hidden /></div>
            <div className="min-w-0">
              <p className="font-bold text-base tracking-tight">Zanshop</p>
              <p className="text-xs text-muted-foreground">{t('adminPanel', lang)}</p>
            </div>
          </div>
        </div>
        <nav aria-label={t('adminPanel', lang)} className="flex-1 p-3 space-y-1">
          {NAV.map(({ href, labelKey, icon: Icon }, index) => (
            <div key={href}>
              {index === 3 && <p className="px-3 pt-5 pb-2 text-[10px] uppercase tracking-wider font-bold text-muted-foreground">{t('management', lang)}</p>}
              <Link href={href} aria-current={isActive(href) ? 'page' : undefined}
                className={cn('flex items-center gap-3 px-3 min-h-11 py-2.5 rounded-lg text-sm font-medium motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                  isActive(href) ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200 font-semibold' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                <Icon className="w-4 h-4 shrink-0" aria-hidden />
                <span className="flex-1 truncate">{t(labelKey, lang)}</span>
                {isActive(href) && <ChevronRight className="size-4" aria-hidden />}
              </Link>
            </div>
          ))}
        </nav>
        <div className="px-3 pb-3"><LanguageSwitcher side="top" align="start" /></div>
        <div className="border-t border-border p-4 flex items-center gap-2">
          <span className="size-9 shrink-0 rounded-full bg-muted grid place-items-center font-semibold text-sm">{profile.full_name?.[0]?.toUpperCase() || 'A'}</span>
          <div className="min-w-0"><p className="text-sm font-medium truncate">{profile.full_name}</p><p className="text-xs text-muted-foreground">{t('adminPanel', lang)}</p></div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-24 sm:pb-0">
        <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-sm sm:hidden">
          <span className="flex items-center gap-2 font-bold text-sm"><ShieldCheck className="size-5 text-brand-600" aria-hidden /> Zanshop · {t('adminPanel', lang)}</span>
          <div className="flex items-center gap-1">
            <Link href="/" className="flex items-center gap-1 text-xs font-medium text-muted-foreground min-h-9"><ArrowLeft className="size-4" aria-hidden /> <span className="hidden min-[420px]:inline">{t('backToShop', lang)}</span><span className="sr-only min-[420px]:hidden">{t('backToShop',lang)}</span></Link>
            <LanguageSwitcher variant="icon" />
          </div>
        </div>
        {children}
      </main>

      <RoleMobileNav items={NAV} lang={lang} label={t('adminPanel', lang)} />
    </div>
  )
}
