import React from 'react';

interface PlcLogoProps {
  size?: number;
  logoDataUrl?: string;
  className?: string;
  alt?: string;
}

/**
 * Renders the Pakistan Lawyers Company (PLC) circular emerald-green emblem.
 * Uses the authentic uploaded original logo image whenever provided by the owner,
 * and falls back to a crisp high-resolution vector crest with scales of justice,
 * symmetrical emerald laurel branches, midnight black circular shield, and 2016 branding.
 */
export const PlcLogo: React.FC<PlcLogoProps> = ({
  size = 64,
  logoDataUrl,
  className = '',
  alt = 'Pakistan Lawyers Company (PLC) Official Emblem',
}) => {
  if (logoDataUrl) {
    return (
      <div
        className={`rounded-full overflow-hidden shrink-0 bg-[#101411] ring-1 ring-[#00E52B]/40 flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={logoDataUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  const uid = React.useId().replace(/:/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={alt}
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <path
          id={`plc-top-arc-${uid}`}
          d="M 28,104 A 72,72 0 1,1 172,104"
        />
        <radialGradient id={`plc-bg-${uid}`} cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#142219" />
          <stop offset="68%" stopColor="#101411" />
          <stop offset="100%" stopColor="#090C0A" />
        </radialGradient>
        <linearGradient id={`plc-green-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00E52B" />
          <stop offset="55%" stopColor="#08A64A" />
          <stop offset="100%" stopColor="#08783C" />
        </linearGradient>
      </defs>

      {/* Outer black circular seal */}
      <circle cx="100" cy="100" r="98" fill={`url(#plc-bg-${uid})`} stroke={`url(#plc-green-${uid})`} strokeWidth="4" />
      <circle cx="100" cy="100" r="89" fill="none" stroke="#08783C" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="61" fill="none" stroke="#08783C" strokeWidth="0.9" strokeOpacity="0.65" />

      {/* Curved brand lettering */}
      <text
        fill="#00E52B"
        fontSize="12.2"
        fontWeight="700"
        fontFamily="Manrope, Georgia, serif"
        letterSpacing="1.6"
      >
        <textPath href={`#plc-top-arc-${uid}`} startOffset="50%" textAnchor="middle">
          PAKISTAN LAWYERS COMPANY
        </textPath>
      </text>

      {/* Left Laurel Branch */}
      <g fill={`url(#plc-green-${uid})`}>
        <path d="M98 164 C72 158 50 140 44 106 C50 122 65 144 98 159 Z" opacity="0.8" />
        <ellipse cx="47" cy="103" rx="6.5" ry="3.2" transform="rotate(-58 47 103)" />
        <ellipse cx="49" cy="116" rx="7" ry="3.3" transform="rotate(-48 49 116)" />
        <ellipse cx="54" cy="129" rx="7.2" ry="3.4" transform="rotate(-38 54 129)" />
        <ellipse cx="62" cy="140" rx="7.5" ry="3.4" transform="rotate(-26 62 140)" />
        <ellipse cx="73" cy="149" rx="7.2" ry="3.2" transform="rotate(-16 73 149)" />
        <ellipse cx="85" cy="156" rx="6.8" ry="3" transform="rotate(-8 85 156)" />
      </g>

      {/* Right Laurel Branch */}
      <g fill={`url(#plc-green-${uid})`}>
        <path d="M102 164 C128 158 150 140 156 106 C150 122 135 144 102 159 Z" opacity="0.8" />
        <ellipse cx="153" cy="103" rx="6.5" ry="3.2" transform="rotate(58 153 103)" />
        <ellipse cx="151" cy="116" rx="7" ry="3.3" transform="rotate(48 151 116)" />
        <ellipse cx="146" cy="129" rx="7.2" ry="3.4" transform="rotate(38 146 129)" />
        <ellipse cx="138" cy="140" rx="7.5" ry="3.4" transform="rotate(26 138 140)" />
        <ellipse cx="127" cy="149" rx="7.2" ry="3.2" transform="rotate(16 127 149)" />
        <ellipse cx="115" cy="156" rx="6.8" ry="3" transform="rotate(8 115 156)" />
      </g>

      {/* Scales of Justice */}
      <g stroke={`url(#plc-green-${uid})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* Central Pillar */}
        <line x1="100" y1="53" x2="100" y2="128" strokeWidth="4.2" />
        <circle cx="100" cy="51" r="4" fill="#00E52B" stroke="none" />
        {/* Pedestal */}
        <path d="M79 131 Q100 122 121 131 Z" fill={`url(#plc-green-${uid})`} stroke="none" />
        <line x1="74" y1="133" x2="126" y2="133" strokeWidth="3.2" />
        {/* Balance Beam */}
        <path d="M62 72 Q82 64 100 68 Q118 64 138 72" strokeWidth="3.6" />
        {/* Left Pan Chains & Dish */}
        <line x1="65" y1="73" x2="54" y2="102" strokeWidth="1.9" />
        <line x1="65" y1="73" x2="76" y2="102" strokeWidth="1.9" />
        <path d="M51 102 Q65 116 79 102 Z" fill="#00E52B" stroke="#00E52B" strokeWidth="1.5" />
        {/* Right Pan Chains & Dish */}
        <line x1="135" y1="73" x2="124" y2="102" strokeWidth="1.9" />
        <line x1="135" y1="73" x2="146" y2="102" strokeWidth="1.9" />
        <path d="M121 102 Q135 116 149 102 Z" fill="#00E52B" stroke="#00E52B" strokeWidth="1.5" />
      </g>

      {/* 2016 Branding */}
      <text
        x="100"
        y="175"
        textAnchor="middle"
        fill="#C5A56A"
        fontSize="14.5"
        fontWeight="700"
        fontFamily="Georgia, serif"
        letterSpacing="2.4"
      >
        2016
      </text>
    </svg>
  );
};
