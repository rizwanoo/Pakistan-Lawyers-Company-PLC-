import React from 'react';

export function containsUrduScript(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function renderInlineBold(text: string, isDark = false): React.ReactNode {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className={`font-bold ${isDark ? 'text-[#C5A56A]' : 'text-[#064D2C]'}`}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

interface SafeRichTextProps {
  text: string;
  isDark?: boolean;
}

/**
 * Safely renders lightweight markdown (**bold**, ### headings, bullets, numbered lists, --- dividers)
 * as pure React elements — zero raw HTML injection. Automatically applies RTL/Urdu typography when Urdu script is present.
 */
export const SafeRichText: React.FC<SafeRichTextProps> = ({ text, isDark = false }) => {
  const isUrduText = containsUrduScript(text);
  const lines = text.split('\n');

  return (
    <div
      dir={isUrduText ? 'rtl' : 'ltr'}
      className={isUrduText ? 'font-urdu text-[13.5px] leading-[2.1] text-right space-y-1' : 'space-y-1'}
    >
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" />;
        }
        if (/^-{3,}$/.test(line)) {
          return <hr key={idx} className={`my-2 ${isDark ? 'border-white/15' : 'border-[#174A32]/15'}`} />;
        }
        const headingMatch = line.match(/^#{1,4}\s+(.*)$/);
        if (headingMatch) {
          return (
            <p
              key={idx}
              className={`font-extrabold mt-2.5 mb-0.5 leading-snug ${
                isDark ? 'text-[#C5A56A]' : 'text-[#064D2C]'
              }`}
            >
              {renderInlineBold(headingMatch[1], isDark)}
            </p>
          );
        }
        const numberedMatch = line.match(/^(\d+)[.)]\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 ps-0.5">
              <span
                className={`font-extrabold tabular-nums shrink-0 ${
                  isDark ? 'text-[#C5A56A]' : 'text-[#A88952]'
                }`}
              >
                {numberedMatch[1]}.
              </span>
              <span className="flex-1">{renderInlineBold(numberedMatch[2], isDark)}</span>
            </div>
          );
        }
        const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 ps-1">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#C5A56A] shrink-0" />
              <span className="flex-1">{renderInlineBold(bulletMatch[1], isDark)}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineBold(rawLine, isDark)}
          </p>
        );
      })}
    </div>
  );
};
