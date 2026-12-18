'use client'

import { usePathname, useSearchParams, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'
import { LayoutDashboard, Package, ShoppingBag, BarChart2, Settings, ArrowLeft, ShieldCheck, MessageCircle, Bell, Star, Wallet } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { useSeller } from '@/hooks/useSeller'
import { PageLoader } from '@/components/ui'
import { cn } from '@/utils'
import Image from 'next/image'
import RoleMobileNav, { type RoleNavItem } from '@/components/shared/RoleMobileNav'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'

const NAV: RoleNavItem[] = [
  { href: '/seller/dashboard', labelKey: 'navDashboard', icon: LayoutDashboard },
  { href: '/seller/products', labelKey: 'navProducts', icon: Package },
  { href: '/seller/orders', labelKey: 'navOrders', icon: ShoppingBag },
  { href: '/seller/messages', labelKey: 'navMessages', icon: MessageCircle },
  { href: '/seller/reviews', labelKey: 'navReviews', icon: Star },
  { href: '/seller/wallet', labelKey: 'navWallet', icon: Wallet },
  { href: '/seller/notifications', labelKey: 'navNotifications', icon: Bell },
  { href: '/seller/analytics', labelKey: 'navAnalytics', icon: BarChart2 },
  { href: '/seller/verification', labelKey: 'navVerification', icon: ShieldCheck },
  { href: '/seller/settings', labelKey: 'navSettings', icon: Settings },
]

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()
  const isOnboarding = searchParams.get('onboarding') === 'true'
  const isSettingsPage = pathname === '/seller/settings'
  const isDashboardPage = pathname === '/seller/dashboard'
  const { profile, loading } = useUser()
  const { seller, loading: sellerLoading } = useSeller()
  const lang = useLangStore((state) => state.lang)

  // Allow settings page to render during onboarding even without seller record
  const isStoreCreationFlow = isSettingsPage && isOnboarding && !seller
  const shouldRedirectToRegister =
    !loading &&
    !sellerLoading &&
    (!profile || (profile.role !== 'seller' && profile.role !== 'admin'))
  const shouldRedirectToStoreSetup =
    !loading &&
    !sellerLoading &&
    profile?.role === 'seller' &&
    !seller &&
    !isStoreCreationFlow &&
    !isDashboardPage

  useEffect(() => {
    if (shouldRedirectToRegister) {
      router.replace('/register?type=seller')
    } else if (shouldRedirectToStoreSetup) {
      router.replace('/seller/settings?onboarding=true')
    }
  }, [router, shouldRedirectToRegister, shouldRedirectToStoreSetup])

  if (loading || sellerLoading || shouldRedirectToRegister || shouldRedirectToStoreSetup) {
    return <PageLoader />
  }

  // If seller record exists but is not approved, show pending state
  if (seller && seller.status !== 'approved' && !isStoreCreationFlow) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card w-full max-w-sm p-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-300">
            <ShieldCheck aria-hidden="true" className="h-7 w-7" />
          </div>
          <p className="mb-3 text-lg font-semibold text-ink-900 dark:text-white">{t('sellerNotApproved', lang)}</p>
          <p className="mb-6 text-sm text-ink-500 dark:text-ink-400">{t('sellerApprovalWait', lang)}</p>
          <Link href="/seller/settings" className="btn-primary inline-flex">{t('viewSellerStatus', lang)}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar — desktop */}
      <aside className="hidden sm:flex flex-col w-56 bg-card border-r border-border sticky top-0 h-screen overflow-y-auto">
        <div className="p-4 border-b border-ink-100">
          <Link href="/" className="flex items-center gap-1.5 text-xs text-ink-500 hover:text-brand-600 mb-3">
            <ArrowLeft className="w-3.5 h-3.5" /> {t('backToShop', lang)}
          </Link>
          <div className="flex items-center gap-2">
            {seller?.logo_url ? (
              <Image src={seller.logo_url} alt="" width={32} height={32} unoptimized className="w-8 h-8 rounded-lg object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-brand-100 flex items-center justify-center">
                <span className="text-brand-700 font-bold text-sm">{seller?.store_name?.charAt(0)}</span>
              </div>
            )}
            <div className="min-w-0">
              <p className="font-semibold text-sm text-ink-900 dark:text-white truncate">{seller?.store_name ?? t('myStore', lang)}</p>
              <p className={`text-xs ${seller?.status === 'approved' ? 'text-emerald-600' : 'text-amber-600'}`}>
                {seller?.status === 'approved' ? t('approved', lang) : seller?.status === 'pending' ? t('pending', lang) : t('suspended', lang)}
              </p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-3">
          {NAV.map(({ href, labelKey, icon: Icon }) => (
            <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? 'page' : undefined}
              className={cn('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium mb-0.5 transition-colors',
                pathname === href || pathname.startsWith(`${href}/`) ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900 dark:text-ink-300 dark:hover:bg-ink-800 dark:hover:text-white')}>
              <Icon className="w-4 h-4 flex-shrink-0" />
              {t(labelKey, lang)}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <div className="min-w-0 flex-1 overflow-hidden pb-24 sm:pb-0">
        {children}
      </div>

      <RoleMobileNav items={NAV} lang={lang} label={t('sellerDashboard', lang)} />
    </div>
  )
}

