'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { LayoutDashboard, Store, Package, ShoppingBag, Percent, ArrowLeft, ShieldCheck, Bike, Truck } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { PageLoader } from '@/components/ui'
import { cn } from '@/utils'
import RoleMobileNav, { type RoleNavItem } from '@/components/shared/RoleMobileNav'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'

const NAV: RoleNavItem[] = [
  { href: '/admin/dashboard', labelKey: 'navDashboard', icon: LayoutDashboard },
  { href: '/admin/sellers', labelKey: 'navSellers', icon: Store },
  { href: '/admin/verification', labelKey: 'navVerification', icon: ShieldCheck },
  { href: '/admin/riders', labelKey: 'navRiders', icon: Bike },
  { href: '/admin/deliveries', labelKey: 'navDeliveries', icon: Truck },
  { href: '/admin/products', labelKey: 'navProducts', icon: Package },
  { href: '/admin/orders', labelKey: 'navOrders', icon: ShoppingBag },
  { href: '/admin/commissions', labelKey: 'navCommissions', icon: Percent },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { profile, loading } = useUser()
  const lang = useLangStore((state) => state.lang)

  if (loading) return <PageLoader />

  if (!profile || profile.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card p-8 text-center max-w-sm">
          <ShieldCheck className="w-10 h-10 text-ink-300 mx-auto mb-4" />
          <p className="font-semibold text-ink-700 mb-2">{t('accessDenied', lang)}</p>
          <Link href="/" className="btn-primary inline-flex mt-2">{t('returnHome', lang)}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-ink-50 flex">
      <aside className="hidden sm:flex flex-col w-56 bg-ink-900 sticky top-0 h-screen overflow-y-auto">
        <div className="p-4 border-b border-ink-800">
          <Link href="/" className="flex items-center gap-1.5 text-xs text-ink-400 hover:text-white mb-3">
            <ArrowLeft className="w-3.5 h-3.5" /> {t('backToShop', lang)}
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-spice-500 rounded-lg flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-white">{t('adminPanel', lang)}</span>
          </div>
        </div>
        <nav className="flex-1 p-3">
          {NAV.map(({ href, labelKey, icon: Icon }) => (
            <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? 'page' : undefined}
              className={cn('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium mb-0.5 transition-colors',
                pathname === href || pathname.startsWith(`${href}/`) ? 'bg-brand-600 text-white' : 'text-ink-300 hover:bg-ink-800 hover:text-white')}>
              <Icon className="w-4 h-4 flex-shrink-0" />
              {t(labelKey, lang)}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1 overflow-hidden pb-24 sm:pb-0">
        {children}
      </div>

      <RoleMobileNav items={NAV} lang={lang} label={t('adminPanel', lang)} tone="dark" />
    </div>
  )
}

