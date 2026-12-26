import Navbar from '@/components/layout/Navbar'
import CartQuickAccess from '@/components/layout/CartQuickAccess'
import MobileBottomNav from '@/components/layout/MobileBottomNav'
import { createServerClient } from '@/lib/supabase/server'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
export default async function MarketplaceLayout({children}:{children:React.ReactNode}){
 const supabase=createServerClient();const {data}=await supabase.from('categories').select('*').order('sort_order')
 return <ErrorBoundary><div className="min-h-screen bg-[#f7f8f5] dark:bg-background"><Navbar categories={data??[]}/><MobileBottomNav/><div className="min-h-screen pb-16 lg:pb-0">{children}<CartQuickAccess/></div></div></ErrorBoundary>
}
