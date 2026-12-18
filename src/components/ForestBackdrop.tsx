import React from 'react';

/**
 * Illustrated storybook forest backdrop directly echoing the user's attached forest image:
 * sunlit olive mist, layered tree silhouettes, grooved brown trunks, curly green canopies,
 * hanging vines, red-spotted mushrooms, boulders, and colorful fluttering butterflies.
 */
export const ForestBackdrop: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden overflow-y-auto flex flex-col items-center p-3 sm:p-6 bg-[#d9d277]">
      {/* Fixed layered forest illustration behind UI */}
      <svg
        className="fixed inset-0 w-full h-full object-cover pointer-events-none select-none"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="skyMist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D4CB6A" />
            <stop offset="60%" stopColor="#EAE18D" />
            <stop offset="100%" stopColor="#B8C065" />
          </linearGradient>
        </defs>

        <rect width="1440" height="900" fill="url(#skyMist)" />

        {/* Distant background tree silhouettes */}
        <g fill="#B9B262" opacity="0.72">
          <rect x="80" y="100" width="38" height="650" rx="12" />
          <rect x="270" y="80" width="44" height="670" rx="12" />
          <rect x="580" y="90" width="40" height="660" rx="12" />
          <rect x="920" y="70" width="46" height="680" rx="12" />
          <rect x="1180" y="110" width="42" height="640" rx="12" />
          <rect x="1340" y="90" width="36" height="660" rx="12" />
        </g>

        {/* Mid-layer olive trunks */}
        <g fill="#9A8C4D" opacity="0.78">
          <path d="M180 760 L195 140 L235 140 L250 760 Z" />
          <path d="M670 760 L682 120 L718 120 L732 760 Z" />
          <path d="M1040 760 L1054 140 L1095 140 L1110 760 Z" />
        </g>

        {/* Distant bushes */}
        <g fill="#7A9434">
          <ellipse cx="140" cy="730" rx="180" ry="60" />
          <ellipse cx="480" cy="740" rx="220" ry="55" />
          <ellipse cx="900" cy="735" rx="240" ry="65" />
          <ellipse cx="1310" cy="730" rx="190" ry="60" />
        </g>

        {/* Foreground warm grooved tree trunks */}
        <g stroke="#492A0F" strokeWidth="3">
          {/* Tree 1 Left */}
          <path d="M55 770 C62 560 66 310 58 100 L118 100 C112 310 116 560 128 770 Z" fill="#6E421B" />
          <path d="M110 280 C165 250 185 210 200 130 L175 122 C160 185 140 220 105 245 Z" fill="#6E421B" />
          {/* Tree 2 Mid-Left */}
          <path d="M365 770 C376 540 375 300 362 95 L426 95 C418 300 420 540 436 770 Z" fill="#77471E" />
          <path d="M412 245 C470 205 510 175 535 100 L508 92 C488 152 454 184 405 210 Z" fill="#77471E" />
          {/* Tree 3 Mid-Right */}
          <path d="M810 770 C818 520 822 290 812 90 L876 90 C866 290 868 520 882 770 Z" fill="#6E421B" />
          <path d="M815 415 C740 385 690 325 665 180 L692 175 C715 295 756 346 820 375 Z" fill="#6E421B" />
          {/* Tree 4 Right */}
          <path d="M1175 770 C1185 520 1192 290 1185 95 L1255 95 C1245 290 1248 520 1265 770 Z" fill="#77471E" />
          <path d="M1245 260 C1310 230 1350 185 1378 110 L1352 102 C1330 162 1295 198 1240 225 Z" fill="#77471E" />
        </g>

        {/* Hanging green vines */}
        <g fill="none" stroke="#4F7924" strokeWidth="7" strokeLinecap="round">
          <path d="M40 120 Q120 330 270 110" />
          <path d="M310 110 Q450 280 610 115" />
          <path d="M1060 110 Q1160 440 1290 115" />
        </g>

        {/* Top curly woodland canopy */}
        <g fill="#4B7B23" stroke="#2D4E15" strokeWidth="3">
          <circle cx="90" cy="70" r="105" />
          <circle cx="250" cy="60" r="110" />
          <circle cx="430" cy="75" r="105" />
          <circle cx="620" cy="55" r="115" />
          <circle cx="820" cy="70" r="110" />
          <circle cx="1010" cy="55" r="115" />
          <circle cx="1210" cy="70" r="110" />
          <circle cx="1370" cy="60" r="105" />
        </g>
        <g fill="#6FA332">
          <circle cx="110" cy="35" r="80" />
          <circle cx="310" cy="25" r="85" />
          <circle cx="510" cy="35" r="80" />
          <circle cx="710" cy="25" r="85" />
          <circle cx="910" cy="35" r="80" />
          <circle cx="1120" cy="25" r="85" />
          <circle cx="1310" cy="35" r="80" />
        </g>

        {/* Grassy forest floor & earth edge */}
        <rect x="0" y="750" width="1440" height="90" fill="#63962E" />
        <rect x="0" y="820" width="1440" height="80" fill="#4E2D12" />
        <path
          d="M0 755 Q120 735 240 755 T480 755 T720 755 T960 755 T1200 755 T1440 755 L1440 795 L0 795 Z"
          fill="#75AA39"
        />

        {/* Mossy bushes & brown rocks */}
        <g fill="#538424" stroke="#2B4B13" strokeWidth="2.5">
          <circle cx="230" cy="740" r="40" />
          <circle cx="280" cy="745" r="34" />
          <circle cx="580" cy="742" r="42" />
          <circle cx="980" cy="740" r="44" />
          <circle cx="1040" cy="745" r="35" />
        </g>
        <g fill="#8F6E4C" stroke="#492A0F" strokeWidth="2.5">
          <ellipse cx="75" cy="760" rx="45" ry="24" />
          <ellipse cx="735" cy="755" rx="48" ry="26" />
          <ellipse cx="1350" cy="758" rx="46" ry="24" />
        </g>

        {/* Spotted red-and-white toadstool mushrooms matching image */}
        <g>
          {/* Left cluster */}
          <rect x="172" y="748" width="12" height="24" rx="4" fill="#F3E9D2" stroke="#3B2313" strokeWidth="2" />
          <path d="M155 752 C155 730 201 730 201 752 Z" fill="#C9332B" stroke="#3B2313" strokeWidth="2" />
          <circle cx="170" cy="742" r="3" fill="#FFFDF5" />
          <circle cx="185" cy="745" r="2.5" fill="#FFFDF5" />

          {/* Center-right cluster */}
          <rect x="630" y="750" width="11" height="22" rx="4" fill="#F3E9D2" stroke="#3B2313" strokeWidth="2" />
          <path d="M614 754 C614 734 657 734 657 754 Z" fill="#C9332B" stroke="#3B2313" strokeWidth="2" />
          <circle cx="628" cy="745" r="2.8" fill="#FFFDF5" />
          <circle cx="642" cy="747" r="2.4" fill="#FFFDF5" />
        </g>

        {/* Butterflies */}
        <g className="butterfly-float">
          <ellipse cx="290" cy="310" rx="11" ry="7" transform="rotate(-20 290 310)" fill="#F472B6" stroke="#3B2313" strokeWidth="1.5" />
          <ellipse cx="305" cy="313" rx="10" ry="6" transform="rotate(20 305 313)" fill="#F9A8D4" stroke="#3B2313" strokeWidth="1.5" />
        </g>
        <g className="butterfly-float" style={{ animationDelay: '-2s' }}>
          <ellipse cx="1115" cy="360" rx="11" ry="7" transform="rotate(-20 1115 360)" fill="#FB923C" stroke="#3B2313" strokeWidth="1.5" />
          <ellipse cx="1130" cy="363" rx="10" ry="6" transform="rotate(20 1130 363)" fill="#FDBA74" stroke="#3B2313" strokeWidth="1.5" />
        </g>
        <g className="butterfly-float" style={{ animationDelay: '-3.6s' }}>
          <ellipse cx="940" cy="180" rx="10" ry="6" transform="rotate(-20 940 180)" fill="#FACC15" stroke="#3B2313" strokeWidth="1.5" />
          <ellipse cx="953" cy="182" rx="9" ry="5" transform="rotate(20 953 182)" fill="#FEF08A" stroke="#3B2313" strokeWidth="1.5" />
        </g>
      </svg>

      <div className="relative z-10 w-full flex flex-col items-center justify-center my-auto">
        {children}
      </div>
    </div>
  );
};
