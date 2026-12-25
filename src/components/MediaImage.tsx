import React, { useState } from 'react';
import { Scale } from 'lucide-react';

interface MediaImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  fallbackSublabel?: string;
  monogram?: string;
  darkSurface?: boolean;
}

/**
 * Resilient image component adhering to the zero-broken-image policy.
 * Renders dignified editorial monogram/crest frames when awaiting authentic uploaded photos.
 */
export const MediaImage: React.FC<MediaImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
  fallbackSublabel,
  monogram,
  darkSurface = true,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center text-center px-6 py-8 select-none ${
          darkSurface
            ? 'bg-gradient-to-br from-[#064D2C] via-[#0B2A1B] to-[#101411] text-white'
            : 'bg-gradient-to-br from-[#EDF4EF] via-[#FAF9F4] to-[#E2ECE5] text-[#174A32]'
        }`}
      >
        <div
          className={`w-20 h-20 rounded-full flex items-center justify-center mb-5 border ${
            darkSurface ? 'border-[#C5A56A]/50 bg-black/25' : 'border-[#064D2C]/25 bg-white/70'
          }`}
        >
          {monogram ? (
            <span className={`font-display text-2xl tracking-wide ${darkSurface ? 'text-[#C5A56A]' : 'text-[#064D2C]'}`}>
              {monogram}
            </span>
          ) : (
            <Scale className={`w-8 h-8 ${darkSurface ? 'text-[#C5A56A]' : 'text-[#064D2C]'}`} strokeWidth={1.5} />
          )}
        </div>
        {fallbackLabel && (
          <p className={`font-display text-lg leading-snug ${darkSurface ? 'text-white' : 'text-[#202923]'}`}>
            {fallbackLabel}
          </p>
        )}
        {fallbackSublabel && (
          <p className={`mt-2 text-xs leading-relaxed max-w-xs ${darkSurface ? 'text-[#BFC8C4]' : 'text-[#4F6156]'}`}>
            {fallbackSublabel}
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
