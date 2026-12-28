import Navbar from '@/components/layout/Navbar'
import CartQuickAccess from '@/components/layout/CartQuickAccess'
import MobileBottomNav from '@/components/layout/MobileBottomNav'

import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
export default function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <div className="market-shell min-h-screen">
        <Navbar />
        <MobileBottomNav />
        <div className="min-h-screen pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-0">
          {children}
          <CartQuickAccess />
        </div>
      </div>
    </ErrorBoundary>
  )
}
