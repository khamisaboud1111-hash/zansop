'use client'
import { Suspense } from 'react'
import { useParams,useSearchParams } from 'next/navigation'
import { PageLoader } from '@/components/ui'
import BuyerMessagesWorkspace from '@/components/chat/BuyerMessagesWorkspace'
function ConversationRoute(){
  const {sellerId}=useParams<{sellerId:string}>()
  const roomId=useSearchParams().get('room')||undefined
  return <BuyerMessagesWorkspace sellerId={sellerId} selectedRoomId={roomId}/>
}
export default function BuyerMessagePage(){return <Suspense fallback={<PageLoader/>}><ConversationRoute/></Suspense>}
