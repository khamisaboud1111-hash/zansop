'use client'
import {useEffect,useState} from 'react'
/** Visual viewport keeps the composer above virtual keyboards that do not resize 100dvh. */
export function useChatViewport(mobileOffset=0){
  const [height,setHeight]=useState<number>()
  useEffect(()=>{
    const viewport=window.visualViewport
    function resize(){
      const small=window.innerWidth<640
      const available=viewport?.height??window.innerHeight
      setHeight(Math.max(160,Math.round(available)-(small?mobileOffset:0)))
    }
    resize()
    window.addEventListener('resize',resize)
    viewport?.addEventListener('resize',resize)
    return()=>{window.removeEventListener('resize',resize);viewport?.removeEventListener('resize',resize)}
  },[mobileOffset])
  return height?{height}:undefined
}
