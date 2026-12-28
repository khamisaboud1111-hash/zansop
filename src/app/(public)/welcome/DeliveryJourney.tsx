import { useId } from 'react'

/** A decorative one-shot delivery story, with the supplied photographic bag.
 * All movement is CSS; the native account form is independent of the animation.
 */
export default function DeliveryJourney() {
  const id = useId().replace(/:/g, '')
  const tone = (name: string) => `url(#${id}-${name})`
  // Keep the visible route and the corresponding CSS waypoint percentages aligned.
  const route = 'M68 190L126 190L150 153L208 153L238 112L334 112'
  return (
    <svg className="welcome-journey" viewBox="0 0 400 258" role="img" aria-label="Zanshop" xmlns="http://www.w3.org/2000/svg" direction="ltr">
      <defs>
        <linearGradient id={id+'-bike'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#B5ECFF"/><stop offset=".42" stopColor="#50AFFF"/><stop offset="1" stopColor="#1965BA"/>
        </linearGradient>
        <linearGradient id={id+'-helmet'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#FFF"/><stop offset="1" stopColor="#A7DCF7"/>
        </linearGradient>
        <clipPath id={id+'-map'}><rect x="6" y="8" width="388" height="210" rx="21"/></clipPath>
        <linearGradient id={id+'-sea'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#1E5977"/><stop offset="1" stopColor="#164464"/>
        </linearGradient>
      </defs>
      {/* A decorative coastal town map. No geographic or customer data. */}
      <g className="journey-map" aria-hidden="true">
        <g clipPath={tone('map')}>
          <rect x="6" y="8" width="388" height="210" fill="#17364C"/>
          {/* Coastline, park areas and individual city blocks. */}
          <path d="M6 8H140L115 36 80 39 55 62 38 93 6 101Z" fill={tone('sea')}/>
          <path d="M6 101 38 93 55 62 80 39 115 36 140 8" fill="none" stroke="#37728B" strokeWidth="2"/>
          <path d="M20 40Q43 30 62 34M13 63Q36 53 43 57M40 19Q59 14 82 19" fill="none" stroke="#86B9CC" strokeOpacity=".21" strokeWidth="1.6" strokeLinecap="round"/>
          <g fill="#214D50" stroke="#36706F" strokeWidth=".6">
            <path d="M177 15 232 15 249 38 224 62 188 57Z"/>
            <path d="M267 153 297 128 334 134 348 167 319 191 279 182Z"/>
            <path d="M22 127 47 116 66 136 50 160 19 156Z"/>
          </g>
          <g fill="#29495B" stroke="#36576A" strokeWidth=".7">
            <path d="M101 52 140 24 161 42 139 66 107 72Z"/>
            <path d="M77 81 102 79 113 99 95 115 68 106Z"/>
            <path d="M129 83 158 66 179 82 169 106 136 103Z"/>
            <path d="M184 73 215 78 219 100 190 119 177 104Z"/>
            <path d="M239 69 260 46 290 49 297 74 276 91 247 91Z"/>
            <path d="M310 24 350 23 374 43 358 62 318 59Z"/>
            <path d="M310 78 340 75 361 88 351 101 312 102Z"/>
            <path d="M89 131 112 114 133 126 127 147 100 161 80 150Z"/>
            <path d="M164 123 189 129 199 144 166 145 157 137Z"/>
            <path d="M157 174 190 167 207 182 191 207 151 208Z"/>
            <path d="M225 165 243 141 258 150 261 180 237 194Z"/>
            <path d="M83 204 111 198 130 207 125 218 82 218Z"/>
            <path d="M353 177 380 162 394 177 394 212 365 212Z"/>
          </g>
          {/* Roads are painted in two passes, like a navigation map. */}
          {[
            'M15 116L57 101 85 71 122 47 160 9',
            'M8 166L63 165 92 138 135 112 187 114 218 86 263 32 288 8',
            'M33 218L47 181 65 148 100 132 118 99 148 74 183 67 224 69 261 92 306 97 358 77 394 76',
            'M147 218L152 163 168 134 175 97 164 57 171 8',
            'M202 218L220 194 223 164 239 139 265 115 279 76 312 59 394 62',
            'M299 218L322 198 346 175 354 137 351 112 373 91 394 91',
            'M218 8L256 25 293 23 317 7',
            'M8 200L37 190 68 190',
            'M334 112L375 112 394 126',
            route,
          ].map((d,i)=><path key={'edge'+i} d={d} fill="none" stroke="#345469" strokeWidth={i===9?13:8} strokeLinejoin="round" strokeLinecap="round"/>)}
          {[
            'M15 116L57 101 85 71 122 47 160 9',
            'M8 166L63 165 92 138 135 112 187 114 218 86 263 32 288 8',
            'M33 218L47 181 65 148 100 132 118 99 148 74 183 67 224 69 261 92 306 97 358 77 394 76',
            'M147 218L152 163 168 134 175 97 164 57 171 8',
            'M202 218L220 194 223 164 239 139 265 115 279 76 312 59 394 62',
            'M299 218L322 198 346 175 354 137 351 112 373 91 394 91',
            'M218 8L256 25 293 23 317 7',
            'M8 200L37 190 68 190',
            'M334 112L375 112 394 126',
            route,
          ].map((d,i)=><path key={'road'+i} d={d} fill="none" stroke="#122C41" strokeWidth={i===9?9:5} strokeLinejoin="round" strokeLinecap="round"/>)}
          <g fill="#4C8177" opacity=".66">
            {[[190,30],[205,39],[220,28],[290,153],[303,164],[318,153],[40,136],[49,146]].map(([x,y])=><circle key={x+','+y} cx={x} cy={y} r="3.4"/>)}
          </g>
          <path d={route} fill="none" stroke="#80CBFA" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 6"/>
          <path className="journey-progress" d={route} pathLength="1" fill="none" stroke="#85E4FF" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1" strokeDashoffset="0"/>
          <g>
            <circle cx="68" cy="190" r="11" fill="#0F334E" stroke="#B8E8FF" strokeWidth="1.6"/>
            <text x="68" y="193.8" textAnchor="middle" fill="#EFFAFF" fontSize="10" fontWeight="700">A</text>
            <circle cx="334" cy="112" r="11" fill="#0F334E" stroke="#B8E8FF" strokeWidth="1.6"/>
            <text x="334" y="115.8" textAnchor="middle" fill="#EFFAFF" fontSize="10" fontWeight="700">B</text>
          </g>
          <g transform="translate(369 29)">
            <circle r="12" fill="#102C41" stroke="#54798D" strokeWidth=".7"/>
            <path d="M0-7 4 6 0 3-4 6Z" fill="#C1E5F7"/>
            <path d="M0-7V3L-4 6Z" fill="#76B6D7"/>
          </g>
        </g>
        <rect x="6" y="8" width="388" height="210" rx="21" fill="none" stroke="#91CDEB" strokeOpacity=".38" strokeWidth="1.3"/>
      </g>
      <g className="journey-rider" aria-hidden="true">
        {/* The rider's contact point tracks the route and stays upright on bends. */}
        <g transform="translate(-32 -108) scale(.7)">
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
        <circle cx="374" cy="60" r="15" fill="#0E785F" stroke="#A2F3D7" strokeWidth="1.5"/>
        <path className="journey-tick" d="M367 60 372 65 381 54" pathLength="1" fill="none" stroke="#EFFEF9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1" strokeDashoffset="0"/>
      </g>
      <image href="/zanshop-wordmark-blue.svg" x="121" y="224" width="158" height="35" preserveAspectRatio="xMidYMid meet"/>
    </svg>
  )
}
