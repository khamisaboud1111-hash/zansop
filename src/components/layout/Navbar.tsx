'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Search,
  ShoppingBag,
  Heart,
  UserRound,
  ChevronDown,
  Bell,
  LogOut,
  Sun,
  Moon,
  Store,
  ArrowRight,
  MessageCircle,
} from 'lucide-react'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { useCartStore, useLangStore, useThemeStore, selectCartItemCount } from '@/store'
import { useUser } from '@/hooks/useUser'
import { useNotifications } from '@/hooks/useNotifications'
import { endSession } from '@/lib/auth/endSession'
import toast from 'react-hot-toast'
import LanguageSwitcher from './LanguageSwitcher'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { t } from '@/i18n/translations'
import { cn } from '@/utils'
export interface Category {
  id: string | number
  name?: string
  name_sw?: string
  name_en?: string
  slug?: string
  [key: string]: any
}
export default function Navbar(_props: { categories?: Category[] }) {
  const lang = useLangStore((s) => s.lang)
  const sw = lang === 'sw'
  const count = useCartStore(selectCartItemCount)
  const theme = useThemeStore((s) => s.theme)
  const toggleTheme = useThemeStore((s) => s.toggleTheme)
  const { profile, loading, isAdmin, isSeller } = useUser()
  const { unreadCount } = useNotifications(true)
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const urlQuery = searchParams.get('q') ?? ''
  const router = useRouter()
  const [query, setQuery] = useState('')
  useEffect(() => {
    if (pathname === '/search') setQuery(urlQuery)
    else setQuery('')
  }, [pathname, urlQuery])
  function search(e: React.FormEvent) {
    e.preventDefault()
    router.push(
      query.trim().startsWith('@')
        ? `/sellers?q=${encodeURIComponent(query.trim())}`
        : query.trim()
          ? `/search?q=${encodeURIComponent(query.trim())}`
          : '/search',
    )
  }
  async function signOut() {
    try { await endSession() } catch { toast.error(t('tryAgain',lang)) }
  }
  const iconClass =
    'relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
  if (pathname === '/checkout')
    return (
      <header className="sticky top-0 z-40 border-b border-border bg-card">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <BrandLogo href="/" size="md" />
          <div className="hidden sm:flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <ShoppingBag className="size-4" />
            {marketplaceCopy(lang,"Confirm order","Thibitisha agizo")}
          </div>
          <LanguageSwitcher variant="icon" />
        </div>
      </header>
    )
  return (
    <header className="sticky top-0 z-40 border-b border-[#e3e7e2] bg-white dark:border-border dark:bg-card">
      <div className="page-container flex min-h-14 flex-wrap items-center gap-1.5 pb-2 pt-1.5 sm:gap-3 sm:py-3 lg:gap-8">
        <BrandLogo href="/" size="md" animated={pathname === '/'} />
        <form
          role="search"
          onSubmit={search}
          className="order-3 flex h-11 min-w-0 basis-full items-center gap-2 rounded-full border border-transparent bg-[#f2f5f4] px-3 focus-within:border-[#17483c] dark:border-border dark:bg-background lg:order-none lg:flex-1 lg:basis-auto"
        >
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={marketplaceCopy(lang,"Search products","Tafuta bidhaa")}
            placeholder={marketplaceCopy(lang,"Search products or @store","Tafuta bidhaa au @duka")}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            className="grid h-9 w-9 -mr-2 place-items-center rounded-full bg-[#09493f] text-white"
          >
            <ArrowRight className="size-4" />
            <span className="sr-only">{marketplaceCopy(lang,"Search","Tafuta")}</span>
          </button>
        </form>
        <div className="ms-auto flex shrink-0 items-center sm:gap-1">
          <Link
            className="hidden xl:inline-flex text-sm font-semibold mr-3 items-center gap-2"
            href="/sellers"
          >
            <Store className="size-4" />
            {marketplaceCopy(lang,"Stores","Maduka")}
          </Link>
          <div>
            <LanguageSwitcher variant="icon" />
          </div>
          <button
            aria-label={marketplaceCopy(lang,"Toggle theme","Badili mwonekano")}
            onClick={toggleTheme}
            className={cn(iconClass, 'hidden lg:inline-flex')}
          >
            {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
          <Link
            prefetch={false} href="/wishlist"
            aria-label={t('wishlist', lang)}
            className={cn(iconClass, 'hidden md:inline-flex')}
          >
            <Heart className="size-5" />
          </Link>
          {profile && (
            <Link
              prefetch={false} href="/notifications"
              className={cn(iconClass, 'hidden sm:inline-flex')}
              aria-label={t('notifications', lang)}
            >
              <Bell className="size-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-[#bf7950] text-[10px] text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          )}
          <Link
            prefetch={false} href="/messages"
            aria-label={t('messages', lang)}
            className={cn(iconClass, 'hidden md:inline-flex')}
          >
            <MessageCircle className="size-5" />
          </Link>
          <Link
            href="/cart"
            aria-label={t('cart', lang)}
            className={cn(
              iconClass,
              pathname.startsWith('/products/') ? 'gap-2' : 'hidden lg:inline-flex gap-2',
            )}
          >
            <ShoppingBag className="size-5" />
            <span className="hidden text-sm font-medium xl:inline">{t('cart', lang)}</span>
            {count > 0 && (
              <span className="absolute -right-0.5 top-0 grid size-4 place-items-center rounded-full bg-[#17483c] text-[10px] font-bold text-white">
                {Math.min(count, 99)}
              </span>
            )}
          </Link>
          {!loading && profile ? (
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(iconClass, 'gap-2')} aria-label={t('account', lang)}>
                <UserRound className="size-5" />
                <span className="hidden max-w-[95px] truncate text-sm font-medium lg:inline">
                  {profile.full_name?.split(' ')[0] || t('account', lang)}
                </span>
                <ChevronDown className="hidden size-3 lg:block" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>{profile.full_name || t('account', lang)}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link prefetch={false} href="/settings">{t('account', lang)}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link prefetch={false} href="/orders">{t('orders', lang)}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link prefetch={false} href="/messages">{t('messages', lang)}</Link>
                </DropdownMenuItem>
                {isSeller && (
                  <DropdownMenuItem asChild>
                    <Link href="/seller/dashboard">{marketplaceCopy(lang,"Seller dashboard","Dashibodi ya muuzaji")}</Link>
                  </DropdownMenuItem>
                )}
                {profile.role === 'rider' && (
                  <DropdownMenuItem asChild>
                    <Link href="/rider/dashboard">{marketplaceCopy(lang,"Rider dashboard","Dashibodi ya dereva")}</Link>
                  </DropdownMenuItem>
                )}
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin/dashboard">{t("adminDashboard",lang)}</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link prefetch={false} href="/wishlist">{t('wishlist', lang)}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link prefetch={false} href="/notifications">{t('notifications', lang)}</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={signOut}>
                  <LogOut className="mr-2 size-4" />
                  {t('logout', lang)}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center gap-1 rounded-full bg-muted px-2.5 text-sm font-semibold text-foreground hover:bg-muted"
            >
              <UserRound className="hidden sm:block size-4" />
              <span>{marketplaceCopy(lang,"Sign in","Ingia")}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
