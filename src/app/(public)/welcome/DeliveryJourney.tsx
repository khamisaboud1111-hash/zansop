import { useId } from 'react'

/** A decorative one-shot delivery story, with the supplied photographic bag.
 * All movement is CSS; the native account form is independent of the animation.
 */
export default function DeliveryJourney() {
  const id = useId().replace(/:/g, '')
  const tone = (name: string) => `url(#${id}-${name})`
  return (
    <svg className="welcome-journey" viewBox="0 0 400 224" role="img" aria-label="Zanshop" xmlns="http://www.w3.org/2000/svg" direction="ltr">
      <defs>
        <linearGradient id={id+'-bike'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#B5ECFF"/><stop offset=".42" stopColor="#50AFFF"/><stop offset="1" stopColor="#1965BA"/>
        </linearGradient>
        <linearGradient id={id+'-helmet'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#FFF"/><stop offset="1" stopColor="#A7DCF7"/>
        </linearGradient>
      </defs>
      {/* A route, not a real map or a real movement of an order. */}
      <g aria-hidden="true">
        <path d="M50 151H350" stroke="#A1D8F8" strokeOpacity=".1" strokeWidth="1"/>
        <path d="M96 166H336" stroke="#8ABBDC" strokeOpacity=".42" strokeWidth="3" strokeLinecap="round" strokeDasharray="3 7"/>
        <path className="journey-progress" d="M96 166H336" pathLength="1" stroke="#80E2F9" strokeWidth="3" strokeLinecap="round" strokeDasharray="1" strokeDashoffset="0"/>
        <circle cx="96" cy="166" r="10" fill="#143B60" stroke="#9EDAF8" strokeWidth="1.5"/>
        <text x="96" y="169.8" textAnchor="middle" fill="#E5F7FF" fontSize="10" fontWeight="700">A</text>
        <circle cx="336" cy="166" r="10" fill="#143B60" stroke="#9EDAF8" strokeWidth="1.5"/>
        <text x="336" y="169.8" textAnchor="middle" fill="#E5F7FF" fontSize="10" fontWeight="700">B</text>
      </g>
      <g transform="translate(52 0)" aria-hidden="true">
        <g className="journey-rider">
          <ellipse cx="46" cy="148" rx="48" ry="4" fill="#051224" opacity=".55"/>
          {/* The tyres, polished rims and compact blue scooter. */}
          {[15,78].map(cx => <g key={cx} transform={`translate(${cx} 132)`}>
            <circle r="13" fill="#0A1728" stroke="#46718D" strokeWidth="1.4"/>
            <g className="journey-wheel">
              <circle r="7.7" fill="#1B3B55" stroke="#C6E2F0" strokeWidth="1.8"/>
              <path d="M0-6V6M-5-3 5 3M-5 3 5-3" stroke="#AACDE4" strokeWidth="1.3" strokeLinecap="round"/>
            </g>
            <circle r="2.5" fill="#E0F5FF"/>
          </g>)}
          <path d="M5 123Q13 107 26 108H45L60 117H65L70 94 78 95 83 115Q94 116 96 125H89Q85 120 78 120Q66 120 61 133H26Q24 120 15 120Q9 120 5 125Z" fill={tone('bike')} stroke="#90CFF5" strokeWidth="1"/>
          <path d="M15 110Q17 106 24 106H44Q48 106 49 111H15Z" fill="#162C43"/>
          <path d="M29 126H59L65 111" fill="none" stroke="#D2EEFC" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M69 95 67 83H56" fill="none" stroke="#A8D9F1" strokeWidth="3.5" strokeLinecap="round"/>
          <path d="M77 96 84 99 84 105 78 104Z" fill="#F6FDFF"/>
          <path d="M6 118H11" stroke="#FDA4AF" strokeWidth="2.4" strokeLinecap="round"/>
          {/* Distinct helmet, jacket and riding pose. */}
          <path d="M39 101 53 104 53 118 63 123H52L43 120 36 111" fill="#172C43" stroke="#6688A3" strokeWidth="1.1" strokeLinejoin="round"/>
          <path d="M33 72Q38 66 44 69L52 76 43 92 47 104Q38 108 30 102L28 87Q29 77 33 72Z" fill={tone('bike')} stroke="#A4DDF7" strokeWidth="1"/>
          <path d="M43 75 50 85 64 84" fill="none" stroke="#69BCFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M61 84H66" stroke="#DDAA86" strokeWidth="4" strokeLinecap="round"/>
          <path d="M34 78 39 84" stroke="#D7F5FF" strokeWidth="1.7" strokeLinecap="round"/>
          <path d="M41 63 44 70" stroke="#D7A57E" strokeWidth="4" strokeLinecap="round"/>
          <path d="M31 61Q28 47 40 44Q52 40 58 50L60 58 53 64 41 65Q34 65 31 61Z" fill={tone('helmet')} stroke="#C2EEFF" strokeWidth="1"/>
          <path d="M46 50Q54 48 59 53L60 58 51 59Q48 57 46 50Z" fill="#183954"/>
          <path d="M33 54Q33 47 40 46" fill="none" stroke="white" strokeOpacity=".9" strokeWidth="1.4" strokeLinecap="round"/>
          {/* The actual glass bag lifts and remains attached to the moving rider. */}
          <g className="journey-bag">
            <image href="/zanshop-bag-photo.webp" x="15" y="-1" width="59" height="59" preserveAspectRatio="xMidYMid meet"/>
          </g>
        </g>
      </g>
      <g className="journey-arrival" aria-hidden="true">
        <circle cx="374" cy="36" r="18" fill="#0E785F" stroke="#A2F3D7" strokeWidth="1.5"/>
        <path className="journey-tick" d="M366 36 372 42 383 30" pathLength="1" fill="none" stroke="#EFFEF9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1" strokeDashoffset="0"/>
      </g>
      <image href="/zanshop-wordmark-blue.svg" x="121" y="187" width="158" height="35" preserveAspectRatio="xMidYMid meet"/>
    </svg>
  )
}
