'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { LayoutDashboard, Package, History, Wallet, User, ArrowLeft, Map, ChevronRight } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { PageLoader } from '@/components/ui'
import { cn } from '@/utils'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import type { RoleNavItem } from '@/components/shared/RoleMobileNav'

const NAV: RoleNavItem[] = [
  { href: '/rider/dashboard', labelKey: 'navDashboard', icon: LayoutDashboard },
  { href: '/rider/available', labelKey: 'navAvailable', icon: Package },
  { href: '/rider/deliveries', labelKey: 'navHistory', icon: History },
  { href: '/rider/wallet', labelKey: 'navWallet', icon: Wallet },
  { href: '/rider/profile', labelKey: 'navProfile', icon: User },
]

export default function RiderLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { profile, loading } = useUser()
  const lang = useLangStore((s) => s.lang)

  if (loading) return <PageLoader />

  // Applicants are not yet riders. Leave the application route reachable.
  if (pathname === '/rider/apply') return <main className="min-h-screen bg-black text-white"><div className="flex justify-end p-3"><LanguageSwitcher variant="icon" inverse /></div>{children}</main>

  if (!profile || profile.role !== 'rider') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-neutral-900 rounded-2xl p-8 text-center max-w-sm border border-neutral-800">
          <div className="mb-3 flex justify-end"><LanguageSwitcher variant="icon" inverse /></div>
          <div className="w-16 h-16 rounded-full bg-neutral-800 flex items-center justify-center mx-auto mb-4">
            <Map className="w-8 h-8 text-neutral-400" />
          </div>
          <p className="font-semibold text-neutral-200 mb-4">{t('riderOnlyPage', lang)}</p>
          <Link href={profile ? "/rider/apply" : "/login?redirect=/rider/dashboard"} className="bg-white text-black font-semibold px-6 py-3 rounded-full text-sm inline-flex items-center gap-2 hover:bg-neutral-200 transition-colors">
            {profile ? t('joinAsRider', lang) : t('login', lang)}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white sm:flex">
      {/* Sidebar — desktop */}
      <aside className="hidden sm:flex flex-col shrink-0 w-64 bg-neutral-950 border-r border-neutral-800 sticky top-0 h-screen overflow-y-auto">
        <div className="p-5 border-b border-neutral-800">
          <Link href="/" className="flex items-center gap-2 text-xs text-neutral-400 hover:text-white mb-4 transition-colors">
            <ArrowLeft className="w-4 h-4" /> {t('backToShop', lang)}
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-neutral-800 flex items-center justify-center text-white font-bold text-sm">
              {profile.full_name?.charAt(0)?.toUpperCase() ?? 'D'}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-white truncate">{profile.full_name ?? t('riderName', lang)}</p>
              <p className="text-xs text-neutral-400">{t('riderDashboard', lang)}</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV.map(({ href, labelKey, icon: Icon }) => (
            <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                pathname.startsWith(href)
                  ? 'bg-white text-black'
                  : 'text-neutral-400 hover:bg-neutral-900 hover:text-white'
              )}>
              <Icon className="w-5 h-5" />
              <span>{t(labelKey, lang)}</span>
              {(pathname === href || pathname.startsWith(`${href}/`)) && <ChevronRight className="w-4 h-4 ml-auto" />}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-neutral-800 space-y-3">
          <LanguageSwitcher side="top" align="start" inverse />
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 min-h-screen pb-24 sm:pb-0">
        <header className="sm:hidden flex items-center justify-between gap-2 px-4 py-2 border-b border-neutral-800 bg-neutral-950">
          <span className="font-semibold text-sm">{t('riderDashboard', lang)}</span>
          <LanguageSwitcher variant="icon" inverse />
        </header>
        {children}
      </main>

      {/* Bottom nav — mobile */}
      <nav aria-label={t('riderDashboard',lang)} className="fixed inset-x-0 bottom-0 z-40 bg-neutral-950/95 border-t border-neutral-800 safe-bottom sm:hidden">
        <div className="grid grid-cols-5 h-16 gap-1 px-2">
          {NAV.map(({href,labelKey,icon:Icon})=>{
            const active=pathname===href || pathname.startsWith(href+'/')
            return <Link aria-current={active?'page':undefined} href={href} key={href} className={cn('flex flex-col items-center justify-center rounded-lg gap-1 px-1 text-xs leading-tight font-medium min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',active?'text-brand-300 bg-brand-500/10':'text-neutral-300')}><Icon aria-hidden className="w-5 h-5"/><span className="truncate max-w-full">{t(labelKey,lang)}</span></Link>
          })}
        </div>
      </nav>
    </div>
  )
}

