/** Original top-down scooter glyph. No third-party artwork or location data. */
export const SCOOTER_VECTOR = '<svg width="40" height="54" viewBox="0 0 40 54" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g stroke-linecap="round"><rect x="16" y="1" width="8" height="12" rx="4" fill="#354154"/><rect x="16" y="42" width="8" height="11" rx="4" fill="#354154"/><path d="M12 9Q20 3 28 9L29 34Q20 44 11 34Z" fill="#2478ed" stroke="#fff" stroke-width="2"/><path d="M10 16H30" stroke="#263e5a" stroke-width="3"/><circle cx="9" cy="16" r="2.2" fill="#fff"/><circle cx="31" cy="16" r="2.2" fill="#fff"/><ellipse cx="20" cy="23" rx="8" ry="11" fill="#174b9c"/><circle cx="20" cy="17" r="6.5" fill="#fafcff" stroke="#cbd5e1" stroke-width="1.5"/><rect x="10" y="32" width="20" height="13" rx="4" fill="#fbfdff" stroke="#b6d5ff" stroke-width="2"/></g></svg>'

export function RiderBootIllustration() {
  return <div aria-hidden className="relative grid place-items-center w-52 h-44 overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_center,#E6EDF1,white_70%)]">
    <svg viewBox="0 0 216 160" className="absolute inset-0 w-full h-full" fill="none"><path d="M-2 142L216 2M-10 87L99 17M124 162L225 98" stroke="#d5dbe1" strokeWidth="15" opacity=".7"/><path d="M-2 142L216 2" stroke="#fff" strokeWidth="1.6" strokeDasharray="7 7"/></svg>
    <div className="relative z-10 scale-150 rotate-[48deg] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700 drop-shadow-[0_6px_5px_rgba(28,58,94,.24)]" dangerouslySetInnerHTML={{__html:SCOOTER_VECTOR}}/>
  </div>
}
