import { useId } from 'react'

/** A decorative one-shot delivery story, with the supplied photographic bag.
 * All movement is CSS; the native account form is independent of the animation.
 */
export default function DeliveryJourney() {
  const id = useId().replace(/:/g, '')
  const tone = (name: string) => `url(#${id}-${name})`
  // This is a paper map illustration, not a live geographic or order map.
  // The projected route is split at each accordion fold; CSS follows its
  // segment lengths so the scooter stays precisely on the visible route.
  const flatRoute = 'M30 97L65 100L93 76L100 76L121 89L150 70L176 84L200 84L232 67L265 79L281 59'
  const route = 'M75.26 93.54L99.99 111.33L142.4 110.67L147.86 113.89L148.26 125L180.5 119.5L182.8 132.08L196 136.4L248.01 145.69L276.34 171.93L312.2 170.08'
  const folds = [
    { x: 0, matrix: 'matrix(.78 .46 -.8571429 .5642857 135 25)', shade: 0 },
    { x: 100, matrix: 'matrix(.55 .18 -.8571429 .5642857 158 53)', shade: .15 },
    { x: 200, matrix: 'matrix(1.17 .59 -.8571429 .5642857 34 -29)', shade: .035 },
  ]
  return (
    <svg className="welcome-journey" viewBox="0 0 400 272" role="img" aria-label="Zanshop" xmlns="http://www.w3.org/2000/svg" direction="ltr">
      <defs>
        <linearGradient id={id+'-bike'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#B5ECFF"/><stop offset=".42" stopColor="#50AFFF"/><stop offset="1" stopColor="#1965BA"/>
        </linearGradient>
        <linearGradient id={id+'-helmet'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#FFF"/><stop offset="1" stopColor="#A7DCF7"/>
        </linearGradient>
        <linearGradient id={id+'-pin'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#FA79D3"/><stop offset=".38" stopColor="#DC39B6"/><stop offset="1" stopColor="#A2178E"/>
        </linearGradient>
        <linearGradient id={id+'-pin-side'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#F58ED8"/><stop offset="1" stopColor="#952183"/>
        </linearGradient>
        <linearGradient id={id+'-pin-hole'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#D5D9E1"/><stop offset="1" stopColor="#fff"/>
        </linearGradient>
        {folds.map(({x})=><clipPath key={x} id={id+'-fold-'+x} clipPathUnits="userSpaceOnUse"><rect x={x} y="0" width="100.1" height="140"/></clipPath>)}
        {/* All three paper faces share one continuous street illustration. */}
        <g id={id+'-paper-art'}>
          <rect width="300" height="140" fill="#F7F8F5"/>
          <g fill="#C8E1B8">
            <path d="M5 4H49L55 23 34 36 5 30Z"/>
            <path d="M8 109 28 102 65 109 61 134H8Z"/>
            <path d="M82 8 131 6 126 30 102 42 77 29Z"/>
            <path d="M133 107 173 99 186 118 177 136 138 137Z"/>
            <path d="M203 8H250L263 29 240 46 209 39Z"/>
            <path d="M246 104 276 90 296 108 295 135 254 136Z"/>
          </g>
          <g fill="#D9DADB">
            <path d="M7 42 30 40 31 54 7 55Z"/><path d="M39 45 65 37 67 56 42 63Z"/>
            <path d="M10 65 31 64 31 80 10 82Z"/><path d="M42 68 61 66 68 80 49 90 40 83Z"/>
            <path d="M72 44 91 49 90 66 73 64Z"/><path d="M111 48 127 41 134 61 118 69Z"/>
            <path d="M104 102 120 101 128 115 107 122Z"/><path d="M80 113 101 114 97 131 77 132Z"/>
            <path d="M142 40 157 43 162 59 140 62Z"/><path d="M169 21 187 20 190 36 171 38Z"/>
            <path d="M181 76 199 66 211 83 196 94Z"/><path d="M201 101 220 94 230 111 210 120Z"/>
            <path d="M215 50 235 54 231 71 214 67Z"/><path d="M259 48 281 46 288 63 267 72Z"/>
            <path d="M273 5 294 5 295 24 283 29 274 18Z"/>
          </g>
          {/* River across the paper. */}
          <path d="M58-8C53 16 88 24 105 35S150 48 158 60C172 82 129 89 143 109S186 130 177 150" fill="none" stroke="#17BCD3" strokeWidth="19"/>
          {/* Pale grey residential streets, gold avenues and a coral main road. */}
          <g fill="none" stroke="#C4C9CA" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="square">
            <path d="M4 40H34L68 29 86 12M5 59H35L68 53 86 62 101 62"/>
            <path d="M19 37V91L3 103M38 40 39 98 60 110H77V140"/>
            <path d="M72 8V42L87 78 104 99 106 140M94 48 122 49 136 34"/>
            <path d="M113 67 136 73 149 88 168 91 198 78 215 78"/>
            <path d="M160 2 150 39 170 58 193 58 205 44 205 5"/>
            <path d="M196 6 195 33 218 48 239 47 252 57 300 50"/>
            <path d="M204 140 199 115 224 104 236 74 255 65 267 28 266 0"/>
            <path d="M251 140 250 120 268 112 288 89 291 70 300 66"/>
            <path d="M7 121 33 123 51 116M115 126 136 132 164 129 193 136"/>
          </g>
          <g fill="none" stroke="#F9D889" strokeWidth="6.5" strokeLinejoin="round" strokeLinecap="square">
            <path d="M-8 23 38 28 68 10 97 5 133 21 163 18 198 3"/>
            <path d="M2 112 42 105 63 78 112 81 143 64 176 68 197 55 232 56 275 35 300 39"/>
            <path d="M29 136 70 115 101 111 120 128 166 125 209 135 236 111 268 106 297 87"/>
            <path d="M277 140 270 116 288 96 288 67 298 52"/>
          </g>
          <path d="M-4 84 38 71 83 93 106 90 142 53 184 43 223 47 257 22 305 20" fill="none" stroke="#F6AE84" strokeWidth="9" strokeLinejoin="round"/>
          <path d={flatRoute} fill="none" stroke="#F4C07D" strokeWidth="6.5" strokeLinejoin="round" strokeLinecap="round"/>
          <rect x="1" y="1" width="298" height="138" fill="none" stroke="#FFF" strokeWidth="3.5"/>
        </g>
        <mask id={id+'-route-mask'} maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="272">
          <path className="journey-progress" d={route} pathLength="1" fill="none" stroke="white" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="1" strokeDashoffset="0"/>
        </mask>
      </defs>
      <g className="journey-map" aria-hidden="true">
        <path d="M135 25 213 71 268 89 385 148 265 227 148 168 93 150 15 104Z" fill="#020D21" opacity=".35" transform="translate(0 8)"/>
        <path d="M135 25 213 71 268 89 385 148 265 227 148 168 93 150 15 104Z" fill="#FFF"/>
        {folds.map(({x,matrix,shade})=>(
          <g className="journey-fold" key={x} transform={matrix}>
            <g clipPath={tone('fold-'+x)}>
              <use href={'#'+id+'-paper-art'}/>
              <rect x={x} y="0" width="100.1" height="140" fill="#24374C" opacity={shade}/>
            </g>
          </g>
        ))}
        <path d="M213 71 93 150M268 89 148 168" stroke="#FFF" strokeWidth="1" strokeOpacity=".55" fill="none"/>
        <path d="M135 25 213 71 268 89 385 148 265 227 148 168 93 150 15 104Z" stroke="#F9FCFF" strokeWidth="2" strokeLinejoin="round" fill="none"/>
        <path d={route} fill="none" stroke="#BD329F" strokeOpacity=".36" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5 4"/>
        <path className="journey-trail" d={route} fill="none" stroke="#C42AAA" strokeWidth="4.1" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5 4" mask={tone('route-mask')}/>
        <circle cx="75.26" cy="93.54" r="8" fill="#FFF" stroke="#BA329F" strokeWidth="1.7"/>
        <text x="75.26" y="96.8" textAnchor="middle" fill="#A0178C" fontSize="9" fontWeight="800">A</text>
        {/* Large upright, dimensional location pin, anchored on B. */}
        <g className="journey-destination" transform="translate(312.2 170.08)">
          <ellipse cx="0" cy="-1" rx="18" ry="5" fill="#64316A" opacity=".28"/>
          <path d="M0 0C-11-14-33-43-33-63C-33-82-20-92 0-92C20-92 33-79 33-62C33-42 11-13 0 0Z" fill={tone('pin-side')} transform="translate(6 -4)"/>
          <path d="M0 0C-11-14-33-43-33-63C-33-82-20-92 0-92C20-92 33-79 33-62C33-42 11-13 0 0Z" fill={tone('pin')} stroke="#E467C3" strokeWidth=".7"/>
          <ellipse cx="-1" cy="-61" rx="14" ry="17" transform="rotate(-15 -1 -61)" fill="#A52C91"/>
          <ellipse cx="0" cy="-61" rx="11" ry="15" transform="rotate(-15 0 -61)" fill={tone('pin-hole')}/>
          <text x="0" y="-57" textAnchor="middle" fill="#A32C90" fontSize="13" fontWeight="800">B</text>
          <path d="M5-88Q24-84 28-66" fill="none" stroke="#FEC9ED" strokeWidth="1.5" strokeLinecap="round" opacity=".9"/>
        </g>
      </g>
      <g className="journey-rider" aria-hidden="true">
        {/* The scooter's front contact point travels along the projected route. */}
        <g transform="translate(-54 -91) scale(.61)">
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
          {/* Rear cargo rack and the photographic shopping bag behind the rider. */}
          <path className="journey-cargo-rack" d="M-5 108H29L25 115H4" fill="none" stroke="#CFEEFC" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          <g className="journey-bag">
            <image href="/zanshop-bag-photo.webp" x="-10" y="66" width="45" height="45" preserveAspectRatio="xMidYMid meet"/>
          </g>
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
        </g>
      </g>
      <g className="journey-arrival" aria-hidden="true">
        <circle cx="359" cy="100" r="15" fill="#0E785F" stroke="#A2F3D7" strokeWidth="1.5"/>
        <path className="journey-tick" d="M352 100 357 105 366 94" pathLength="1" fill="none" stroke="#EFFEF9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1" strokeDashoffset="0"/>
      </g>
      <image href="/zanshop-wordmark-blue.svg" x="121" y="234" width="158" height="35" preserveAspectRatio="xMidYMid meet"/>
    </svg>
  )
}
