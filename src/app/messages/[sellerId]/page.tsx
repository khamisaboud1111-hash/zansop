import { redirect } from 'next/navigation'
import Link from 'next/link'
import BuyerMessagesWorkspace from '@/components/chat/BuyerMessagesWorkspace'
import LText from '@/components/shared/LText'
import { isChatId } from '@/lib/chat-route'

export default function BuyerMessagePage({
  params,
  searchParams,
}: {
  params: { sellerId: string }
  searchParams: { room?: string | string[] }
}) {
  const { sellerId } = params
  if (sellerId === 'support') redirect('/contact')
  const roomId = searchParams.room
  if (!isChatId(sellerId) || (roomId !== undefined && !isChatId(roomId))) {
    return (
      <main className="page-container flex min-h-[70dvh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-xl font-semibold"><LText k="errorOccurred" /></h1>
        <Link className="btn-primary" href="/messages"><LText k="messages" /></Link>
        <Link className="text-sm text-primary underline" href="/sellers"><LText k="popularStores" /></Link>
      </main>
    )
  }
  return <BuyerMessagesWorkspace sellerId={sellerId} selectedRoomId={roomId} />
}
