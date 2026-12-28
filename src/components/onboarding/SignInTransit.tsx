'use client'
import {useEffect,useRef} from 'react'
import styles from './SignInTransit.module.css'

/** Mount only while the real password request/navigation is pending. */
export default function SignInTransit({label}:{label:string}){
  const status=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const previous=document.activeElement
    status.current?.focus()
    return()=>{
      if(previous instanceof HTMLElement && previous.isConnected && !previous.matches(':disabled'))
        previous.focus()
    }
  },[])
  return <div
    ref={status}
    data-testid="signin-transit"
    role="status"
    aria-live="polite"
    aria-atomic="true"
    tabIndex={-1}
    onKeyDown={e=>{if(e.key==='Tab')e.preventDefault()}}
    className={styles.overlay+' fixed inset-0 z-[100] flex items-center justify-center px-5 text-center outline-none'}
  >
    <div className="flex flex-col items-center gap-4">
      <svg width="152" height="110" viewBox="0 0 152 110" fill="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="transitBody" x1="40" y1="39" x2="107" y2="94" gradientUnits="userSpaceOnUse"><stop stopColor="#37A6EF"/><stop offset="1" stopColor="#0758A7"/></linearGradient>
          <linearGradient id="transitCab" x1="101" y1="53" x2="139" y2="94" gradientUnits="userSpaceOnUse"><stop stopColor="#8AD7FF"/><stop offset="1" stopColor="#319EE7"/></linearGradient>
        </defs>
        <ellipse cx="88" cy="98" rx="57" ry="5" fill="#3477B5" opacity=".14"/>
        <g className={styles.trail} stroke="#75B8EE" strokeWidth="3" strokeLinecap="round">
          <path d="M11 63h15M4 73h18M13 83h14"/>
        </g>
        <g className={styles.truck}>
          <rect x="30" y="38" width="76" height="53" rx="9" fill="url(#transitBody)"/>
          <path d="M104 53h19a7 7 0 0 1 6 4l12 18v11a5 5 0 0 1-5 5h-32V53Z" fill="url(#transitCab)"/>
          <path d="M112 60h11l10 15h-21V60Z" fill="#EAF8FF"/>
          <path d="M112 80h8" stroke="#0968B9" strokeWidth="2" strokeLinecap="round"/>
          <path d="M136 82h5v5h-5" fill="#FFF1C6"/>
          <path d="M60 55h23l-5 5h-9l-5 8h14l-4 5H52l9-13H57l3-5Z" fill="#D9F3FF" opacity=".92"/>
          <circle cx="55" cy="91" r="12" fill="#173B61" stroke="#E0F1FF" strokeWidth="2"/>
          <circle cx="55" cy="91" r="4.5" fill="#8FC7EE"/>
          <circle cx="121" cy="91" r="12" fill="#173B61" stroke="#E0F1FF" strokeWidth="2"/>
          <circle cx="121" cy="91" r="4.5" fill="#8FC7EE"/>
          <circle cx="46" cy="37" r="26" fill="#E1F3FF" stroke="#A4D8FA" strokeWidth="2.5"/>
          <circle cx="46" cy="37" r="21" fill="white"/>
          <path d="M46 20v3m17 14h-3m-14 14v3m-17-17h3" stroke="#72ADD8" strokeWidth="2.5" strokeLinecap="round"/>
          <path d="m46 37-7 8" stroke="#0758A7" strokeWidth="3.2" strokeLinecap="round"/>
          <path d="M46 37v-12" className={styles.clockHand} stroke="#2398DB" strokeWidth="2.6" strokeLinecap="round"/>
          <circle cx="46" cy="37" r="3" fill="#0758A7"/>
        </g>
      </svg>
      <p className="text-base font-semibold tracking-tight text-[#164D7C] dark:text-[#D9EEFF]">{label}</p>
    </div>
  </div>
}
