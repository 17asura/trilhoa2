import React from 'react';
import { HatId, OutfitId, ProtagonistId } from '../types/game';

interface CharacterPortraitProps {
  who: ProtagonistId;
  mood?: 'happy' | 'thinking' | 'determined' | 'celebrate';
  size?: number;
  hatId?: HatId;
  outfitId?: OutfitId;
  className?: string;
}

function getOutfitColors(who: ProtagonistId, outfitId: OutfitId) {
  if (outfitId === 'royal_blue') {
    return { primary: '#2563EB', trim: '#FACC15', bg: '#DBEAFE' };
  }
  if (outfitId === 'sunset_amber') {
    return { primary: '#EA580C', trim: '#FDE047', bg: '#FFEDD5' };
  }
  if (outfitId === 'emerald_knight') {
    return { primary: '#059669', trim: '#FBBF24', bg: '#D1FAE5' };
  }
  return who === 'boy'
    ? { primary: '#1E8242', trim: '#FFB71B', bg: '#DCECC3' }
    : { primary: '#E44636', trim: '#5BB82E', bg: '#F5DFC6' };
}

function renderPortraitHat(hatId: HatId) {
  if (hatId === 'mushroom_hat') {
    return (
      <g>
        <path
          d="M27 42 C27 14 93 14 93 42 Z"
          fill="#E82E26"
          stroke="#3B2313"
          strokeWidth="2.8"
        />
        <circle cx="44" cy="28" r="4.5" fill="#FFFFFF" />
        <circle cx="62" cy="22" r="5" fill="#FFFFFF" />
        <circle cx="78" cy="30" r="4" fill="#FFFFFF" />
      </g>
    );
  }
  if (hatId === 'flower_crown') {
    return (
      <g>
        <path d="M35 36 Q60 28 85 36" stroke="#37A32A" strokeWidth="5" strokeLinecap="round" />
        <circle cx="40" cy="35" r="5.5" fill="#FF5EA8" stroke="#3B2313" strokeWidth="1.6" />
        <circle cx="53" cy="31" r="5.5" fill="#FFE033" stroke="#3B2313" strokeWidth="1.6" />
        <circle cx="67" cy="31" r="5.5" fill="#FFFFFF" stroke="#3B2313" strokeWidth="1.6" />
        <circle cx="80" cy="35" r="5.5" fill="#FF5EA8" stroke="#3B2313" strokeWidth="1.6" />
      </g>
    );
  }
  if (hatId === 'explorer_cap') {
    return (
      <g>
        <ellipse cx="60" cy="33" rx="34" ry="8" fill="#8B5125" stroke="#3B2313" strokeWidth="2.6" />
        <path
          d="M39 32 C41 14 79 14 81 32 Z"
          fill="#9E5E2B"
          stroke="#3B2313"
          strokeWidth="2.6"
        />
        <path d="M40 28 H80" stroke="#FACC15" strokeWidth="4" />
      </g>
    );
  }
  if (hatId === 'golden_crown') {
    return (
      <g>
        <path
          d="M38 34 L42 15 L53 25 L60 11 L67 25 L78 15 L82 34 Z"
          fill="#FBBF24"
          stroke="#3B2313"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="60" cy="24" r="2.8" fill="#E82E26" />
        <circle cx="47" cy="28" r="2.2" fill="#38BDF8" />
        <circle cx="73" cy="28" r="2.2" fill="#38BDF8" />
      </g>
    );
  }
  return null;
}

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  who,
  mood = 'happy',
  size = 112,
  hatId = 'none',
  outfitId = 'classic',
  className = '',
}) => {
  const palette = getOutfitColors(who, outfitId);

  if (who === 'boy') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Retrato do Menino Explorador"
      >
        <circle cx="60" cy="60" r="56" fill={palette.bg} stroke="#492A0F" strokeWidth="3.5" />
        <circle cx="60" cy="60" r="49" fill="#EEF6DC" />
        <path
          d="M24 106C26 84 40 74 60 74C80 74 94 84 96 106"
          fill={palette.primary}
          stroke="#3B2313"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M40 78L76 106" stroke="#8C5327" strokeWidth="7" strokeLinecap="round" />
        <path d="M40 78L76 106" stroke="#3B2313" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M38 74C45 83 75 83 82 74C80 86 70 91 60 91C50 91 40 86 38 74Z"
          fill={palette.trim}
          stroke="#3B2313"
          strokeWidth="2.5"
        />
        <rect x="53" y="64" width="14" height="14" rx="5" fill="#F2C39B" stroke="#3B2313" strokeWidth="2.2" />
        <circle cx="35" cy="52" r="6" fill="#F2C39B" stroke="#3B2313" strokeWidth="2.3" />
        <circle cx="85" cy="52" r="6" fill="#F2C39B" stroke="#3B2313" strokeWidth="2.3" />
        <ellipse cx="60" cy="50" rx="24" ry="23" fill="#FAD2AE" stroke="#3B2313" strokeWidth="2.8" />
        <path
          d="M34 48C33 30 46 20 62 21C77 21 88 32 86 48C82 39 74 35 67 36C61 31 54 31 48 36C41 37 37 42 34 48Z"
          fill="#5C361B"
          stroke="#3B2313"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M51 24C54 16 64 16 67 22" stroke="#5C361B" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="44" cy="56" rx="4.2" ry="2.4" fill="#F09480" opacity="0.55" />
        <ellipse cx="76" cy="56" rx="4.2" ry="2.4" fill="#F09480" opacity="0.55" />
        {mood === 'celebrate' ? (
          <>
            <path d="M46 49C48 45 52 45 54 49" stroke="#3B2313" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M66 49C68 45 72 45 74 49" stroke="#3B2313" strokeWidth="2.6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="50" cy="49" r="3.2" fill="#3B2313" />
            <circle cx="70" cy="49" r="3.2" fill="#3B2313" />
            <circle cx="51" cy="48" r="1.1" fill="#FFFFFF" />
            <circle cx="71" cy="48" r="1.1" fill="#FFFFFF" />
          </>
        )}
        {mood === 'determined' ? (
          <>
            <path d="M45 43L54 45" stroke="#3B2313" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M75 43L66 45" stroke="#3B2313" strokeWidth="2.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M45 43Q50 40 54 43" stroke="#3B2313" strokeWidth="2" strokeLinecap="round" />
            <path d="M66 43Q70 40 75 43" stroke="#3B2313" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {mood === 'thinking' ? (
          <path d="M55 61Q60 59 64 61" stroke="#3B2313" strokeWidth="2.4" strokeLinecap="round" />
        ) : mood === 'celebrate' ? (
          <path d="M52 59C55 66 65 66 68 59Z" fill="#C9332B" stroke="#3B2313" strokeWidth="2.2" />
        ) : (
          <path d="M53 59Q60 65 67 59" stroke="#3B2313" strokeWidth="2.4" strokeLinecap="round" />
        )}
        <circle cx="76" cy="95" r="7" fill="#F6F0D8" stroke="#3B2313" strokeWidth="2" />
        <path d="M76 91L78 96L74 96Z" fill="#C9332B" />
        {renderPortraitHat(hatId)}
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Retrato da Menina Exploradora"
    >
      <circle cx="60" cy="60" r="56" fill={palette.bg} stroke="#492A0F" strokeWidth="3.5" />
      <circle cx="60" cy="60" r="49" fill="#FAF0DF" />
      <path
        d="M30 48C27 72 28 90 36 96L84 96C92 90 93 72 90 48C87 28 74 20 60 20C46 20 33 28 30 48Z"
        fill="#8E3B22"
        stroke="#3B2313"
        strokeWidth="2.8"
      />
      <path
        d="M25 106C28 84 42 74 60 74C78 74 92 84 95 106"
        fill={palette.primary}
        stroke="#3B2313"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M38 75C46 84 74 84 82 75C80 86 70 90 60 90C50 90 40 86 38 75Z"
        fill={palette.trim}
        stroke="#3B2313"
        strokeWidth="2.4"
      />
      <rect x="53" y="64" width="14" height="14" rx="5" fill="#FAD2AE" stroke="#3B2313" strokeWidth="2.2" />
      <ellipse cx="60" cy="50" rx="23" ry="22.5" fill="#FFE0C2" stroke="#3B2313" strokeWidth="2.8" />
      <path
        d="M36 46C38 29 49 22 61 22C74 22 83 30 84 46C77 36 68 33 60 36C52 33 43 36 36 46Z"
        fill="#9F4529"
        stroke="#3B2313"
        strokeWidth="2.5"
      />
      <ellipse cx="78" cy="34" rx="6" ry="3.4" transform="rotate(-25 78 34)" fill="#6FA93A" stroke="#3B2313" strokeWidth="1.8" />
      <circle cx="81" cy="38" r="4.5" fill="#F6C445" stroke="#3B2313" strokeWidth="1.8" />
      <circle cx="81" cy="38" r="1.6" fill="#C9332B" />
      <ellipse cx="44" cy="56" rx="4.4" ry="2.4" fill="#F2857C" opacity="0.55" />
      <ellipse cx="76" cy="56" rx="4.4" ry="2.4" fill="#F2857C" opacity="0.55" />
      {mood === 'celebrate' ? (
        <>
          <path d="M46 49C48 45 52 45 54 49" stroke="#3B2313" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M66 49C68 45 72 45 74 49" stroke="#3B2313" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="50" cy="49" r="3.2" fill="#3B2313" />
          <circle cx="70" cy="49" r="3.2" fill="#3B2313" />
          <circle cx="51" cy="48" r="1.1" fill="#FFFFFF" />
          <circle cx="71" cy="48" r="1.1" fill="#FFFFFF" />
          <path d="M46 47L44 45" stroke="#3B2313" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M74 47L76 45" stroke="#3B2313" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {mood === 'determined' ? (
        <>
          <path d="M45 43L54 45" stroke="#3B2313" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M75 43L66 45" stroke="#3B2313" strokeWidth="2.1" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M45 43Q50 40 54 43" stroke="#3B2313" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M66 43Q70 40 75 43" stroke="#3B2313" strokeWidth="1.9" strokeLinecap="round" />
        </>
      )}
      {mood === 'thinking' ? (
        <path d="M55 61Q60 59 64 61" stroke="#3B2313" strokeWidth="2.4" strokeLinecap="round" />
      ) : mood === 'celebrate' ? (
        <path d="M52 59C55 66 65 66 68 59Z" fill="#C9332B" stroke="#3B2313" strokeWidth="2.2" />
      ) : (
        <path d="M53 59Q60 65 67 59" stroke="#3B2313" strokeWidth="2.4" strokeLinecap="round" />
      )}
      <path
        d="M60 99C60 99 53 94 53 90.5C53 88.5 54.6 87 56.5 87C58 87 59.3 88 60 89.2C60.7 88 62 87 63.5 87C65.4 87 67 88.5 67 90.5C67 94 60 99 60 99Z"
        fill="#F6C445"
        stroke="#3B2313"
        strokeWidth="1.8"
      />
      {renderPortraitHat(hatId)}
    </svg>
  );
};
