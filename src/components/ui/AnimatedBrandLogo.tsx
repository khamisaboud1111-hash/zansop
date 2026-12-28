import { useId } from 'react'
import { cn } from '@/utils'

// The outlined Manrope wordmark and shopping-bag paths match the static brand SVGs.
export function AnimatedBrandLogo({ className, layout = 'horizontal' }: {
  className?: string
  layout?: 'horizontal' | 'stacked'
}) {
  const stacked = layout === 'stacked'
  const gradientId = useId().replace(/:/g, '')
  const paint = (name: string) => `url(#${gradientId}-${name})`
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={stacked ? "0 0 236 174" : "0 0 302 64"}
      width={stacked ? 236 : 302}
      height={stacked ? 174 : 64}
      role="img"
      aria-label="Zanshop"
      className={cn('brand-arrival w-auto shrink-0', stacked && 'brand-launch', className)}
    >
      <defs>
<linearGradient id={gradientId+"-base"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#B7EDFF"/><stop offset=".24" stopColor="#55B6ED"/><stop offset=".57" stopColor="#217DCE"/><stop offset="1" stopColor="#10458D"/></linearGradient>
<linearGradient id={gradientId+"-rim"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#CFF5FF"/><stop offset=".5" stopColor="#79C5FF"/><stop offset="1" stopColor="#1458A6"/></linearGradient>
<linearGradient id={gradientId+"-shine"} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#FFFFFF" stopOpacity=".6"/><stop offset=".65" stopColor="#FFFFFF" stopOpacity=".08"/><stop offset="1" stopColor="#FFFFFF" stopOpacity="0"/></linearGradient>
<linearGradient id={gradientId+"-handle"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#F8FDFF"/><stop offset=".62" stopColor="#D7F0FF"/><stop offset="1" stopColor="#77BCF9"/></linearGradient>
</defs>
      <g transform={stacked ? "translate(67 1) scale(1.59)" : undefined}>
        <g className="brand-bag-turn">
          {stacked ? <image className="brand-bag-photo" href="/zanshop-bag-photo.webp" x="0" y="0" width="64" height="64" preserveAspectRatio="xMidYMid meet" /> : <>
        <g className="brand-icon-bg">
<path d="M13 18H51Q54 18 54.7 21L59 53Q60 61 52 61H12Q4 61 5 53L9.3 21Q10 18 13 18Z" fill={paint("base")} stroke={paint("rim")} strokeWidth="1.2"/>
<path d="M14 19.5H50Q53 19.5 53.5 23L54.8 33C38 27 22 34 8.7 43L10.9 23Q11.3 19.5 14 19.5Z" fill={paint("shine")}/>
<path d="M8 51Q7 58 13 58.5H51Q57 58 56 51" fill="none" stroke="#C3EBFF" strokeOpacity=".48" strokeWidth=".9" strokeLinecap="round"/>
<path d="M14 26L10.5 51Q10 56 16 56" fill="none" stroke="#E4F9FF" strokeOpacity=".5" strokeWidth=".9" strokeLinecap="round"/><path d="M50 26L53.5 51Q54 56 48 56" fill="none" stroke="#073D84" strokeOpacity=".22" strokeWidth="1.2" strokeLinecap="round"/><circle cx="22" cy="24" r="2.7" fill="#0B59B0" stroke="#B8E6FF" strokeWidth=".65"/>
<circle cx="42" cy="24" r="2.7" fill="#0B59B0" stroke="#B8E6FF" strokeWidth=".65"/>
</g>
<g className="brand-handle" fill="none" strokeLinecap="round">
<path d="M22 24V14C22 7.4 26.1 3.5 32 3.5S42 7.4 42 14V24" stroke="#1462B1" strokeWidth="5.3"/>
<path d="M22 24V14C22 7.4 26.1 3.5 32 3.5S42 7.4 42 14V24" stroke={paint("handle")} strokeWidth="3.25"/>
</g>
          </>}
        </g>
      </g>
      <g transform={stacked ? "translate(-72 105)" : undefined}>
        <g className={cn("brand-wordmark", stacked ? "fill-[#B9E4FA]" : "fill-[#075985] dark:fill-[#BAE6FD]")}>
        <path transform="translate(77.00 47) scale(0.028 -0.028)" d="M40 0V34L570 844H100V1080H990V1046L462 236H970V0Z" />
        <path transform="translate(105.06 47) scale(0.028 -0.028)" d="M440 -30Q324 -30 243.5 14.5Q163 59 121.5 133.5Q80 208 80 298Q80 373 103.0 435.0Q126 497 177.5 544.5Q229 592 316 624Q376 646 459.0 663.0Q542 680 647.0 695.5Q752 711 878 730L780 676Q780 772 734.0 817.0Q688 862 580 862Q520 862 455.0 833.0Q390 804 364 730L118 808Q159 942 272.0 1026.0Q385 1110 580 1110Q723 1110 834.0 1066.0Q945 1022 1002 914Q1034 854 1040.0 794.0Q1046 734 1046 660V0H808V222L842 176Q763 67 671.5 18.5Q580 -30 440 -30ZM498 184Q573 184 624.5 210.5Q676 237 706.5 271.0Q737 305 748 328Q769 372 772.5 430.5Q776 489 776 528L856 508Q735 488 660.0 474.5Q585 461 539.0 450.0Q493 439 458 426Q418 410 393.5 391.5Q369 373 357.5 351.0Q346 329 346 302Q346 265 364.5 238.5Q383 212 417.0 198.0Q451 184 498 184Z" />
        <path transform="translate(135.81 47) scale(0.028 -0.028)" d="M876 0V510Q876 547 872.0 604.5Q868 662 847.0 720.0Q826 778 778.5 817.0Q731 856 644 856Q609 856 569.0 845.0Q529 834 494.0 802.5Q459 771 436.5 710.0Q414 649 414 548L258 622Q258 750 310.0 862.0Q362 974 466.5 1043.0Q571 1112 730 1112Q857 1112 937.0 1069.0Q1017 1026 1061.5 960.0Q1106 894 1125.0 822.5Q1144 751 1148.0 692.0Q1152 633 1152 606V0ZM138 0V1080H380V722H414V0Z" />
        <path transform="translate(169.52 47) scale(0.028 -0.028)" d="M562 -30Q358 -30 232.5 62.5Q107 155 80 324L358 366Q375 290 433.5 247.0Q492 204 582 204Q656 204 696.0 232.5Q736 261 736 312Q736 344 720.0 363.5Q704 383 648.5 402.0Q593 421 476 452Q344 486 265.0 528.0Q186 570 151.0 628.5Q116 687 116 770Q116 874 169.0 950.5Q222 1027 318.5 1068.5Q415 1110 546 1110Q673 1110 771.0 1071.0Q869 1032 929.5 960.0Q990 888 1004 790L726 740Q719 800 674.0 835.0Q629 870 552 876Q477 881 431.5 856.0Q386 831 386 784Q386 756 405.5 737.0Q425 718 486.5 698.0Q548 678 674 646Q797 614 871.5 571.5Q946 529 980.0 469.5Q1014 410 1014 326Q1014 160 894.0 65.0Q774 -30 562 -30Z" />
        <path transform="translate(198.26 47) scale(0.028 -0.028)" d="M876 0V510Q876 547 872.0 604.5Q868 662 847.0 720.0Q826 778 778.5 817.0Q731 856 644 856Q609 856 569.0 845.0Q529 834 494.0 802.5Q459 771 436.5 710.0Q414 649 414 548L258 622Q258 750 310.0 862.0Q362 974 466.5 1043.0Q571 1112 730 1112Q857 1112 937.0 1069.0Q1017 1026 1061.5 960.0Q1106 894 1125.0 822.5Q1144 751 1148.0 692.0Q1152 633 1152 606V0ZM138 0V1440H380V700H414V0Z" />
        <path transform="translate(231.97 47) scale(0.028 -0.028)" d="M626 -30Q463 -30 340.0 43.0Q217 116 148.5 244.5Q80 373 80 540Q80 709 150.0 837.5Q220 966 343.0 1038.0Q466 1110 626 1110Q789 1110 912.5 1037.0Q1036 964 1105.0 835.5Q1174 707 1174 540Q1174 372 1104.5 243.5Q1035 115 911.5 42.5Q788 -30 626 -30ZM626 224Q757 224 821.5 312.5Q886 401 886 540Q886 684 820.5 770.0Q755 856 626 856Q537 856 480.0 816.0Q423 776 395.5 705.0Q368 634 368 540Q368 395 433.5 309.5Q499 224 626 224Z" />
        <path transform="translate(265.18 47) scale(0.028 -0.028)" d="M670 -30Q509 -30 401.0 45.0Q293 120 238.5 249.0Q184 378 184 540Q184 702 238.0 831.0Q292 960 397.0 1035.0Q502 1110 656 1110Q811 1110 926.0 1036.0Q1041 962 1104.5 833.5Q1168 705 1168 540Q1168 378 1105.5 249.0Q1043 120 931.0 45.0Q819 -30 670 -30ZM138 -480V1080H378V340H412V-480ZM626 212Q714 212 770.0 256.0Q826 300 853.0 374.5Q880 449 880 540Q880 630 852.0 704.5Q824 779 765.5 823.5Q707 868 616 868Q531 868 478.5 827.0Q426 786 402.0 712.0Q378 638 378 540Q378 442 402.0 368.0Q426 294 480.5 253.0Q535 212 626 212Z" />
        </g>
      </g>
    </svg>
  )
}
