import React from 'react';
import { ArrowRight } from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import { PlcLogo } from '../components/PlcLogo';
import { PublicLayout } from '../components/PublicLayout';
import { usePlc } from '../context/PlcContext';

function getInitials(name: string): string {
  const words = name.replace(/Advocate|High Court/gi, '').trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || 'PLC';
}

export const ExecutiveMembersPage: React.FC = () => {
  const { state, navigate, siteLang } = usePlc();
  const isUr = siteLang === 'ur';

  const sorted = [...state.executives]
    .filter((m) => m.visible)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const founder = sorted.find((m) => m.isFounder) ?? sorted[0];
  const members = sorted.filter((m) => m.id !== founder?.id);

  return (
    <PublicLayout transparentHero>
      {/* Prestige Emerald Header */}
      <section className="bg-[#064D2C] text-white pt-36 pb-20 border-b border-[#C5A56A]/30">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6 mb-8">
            <PlcLogo size={84} logoDataUrl={state.media.logoDataUrl} className="shadow-xl shadow-black/40 shrink-0" />
            <div>
              <p className="text-xs font-extrabold tracking-[0.18em] text-[#C5A56A] uppercase">
                {isUr ? 'قیادت و وکلاء · سیالکوٹ، پاکستان' : 'Chamber Leadership & Counsel · Sialkot, Pakistan'}
              </p>
              <h1 className={isUr ? 'font-urdu font-bold text-3xl sm:text-5xl leading-[1.85] mt-2 text-right' : 'font-display font-bold text-3xl sm:text-5xl md:text-[54px] leading-[1.08] mt-2'}>
                {isUr ? 'پاکستان لائرز کمپنی کے ایگزیکٹو اراکین' : 'Executive Members of Pakistan Lawyers Company'}
              </h1>
            </div>
          </div>
          <p className={`text-[15.5px] leading-[1.75] text-[#EDF4EF]/90 max-w-2xl ${isUr ? 'font-urdu text-right text-lg leading-[2.1]' : ''}`}>
            {isUr
              ? 'نیچے دیے گئے تمام نام اور عہدے چیمبر کی جانب سے فراہم کردہ مستند معلومات کے عین مطابق ہیں۔'
              : 'Every profile below displays the exact name and designation supplied by the chamber. Authentic portraits are uploaded directly by administrators — no generated faces, unverified awards, or invented qualifications are ever used.'}
          </p>
        </div>
      </section>

      {/* Featured Founder / Owner Section */}
      {founder && (
        <section className="bg-[#101411] text-white py-20 md:py-24">
          <div className="max-w-[1280px] mx-auto px-6 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-5">
                <div className="aspect-[3/4] max-w-md overflow-hidden border border-[#C5A56A]/55 bg-[#064D2C]">
                  <MediaImage
                    src={state.media.ownerGownPhotoUrl || state.media.ownerHeroPhotoUrl || founder.photoDataUrl}
                    alt={`${founder.fullName} — ${founder.designation}`}
                    className="w-full h-full object-cover object-top"
                    monogram={getInitials(founder.fullName)}
                    fallbackLabel={founder.fullName}
                    fallbackSublabel="Assign original photograph in Portal → Executive Members"
                  />
                </div>
              </div>

              <div className="lg:col-span-7">
                <p className="text-xs font-extrabold tracking-[0.18em] uppercase text-[#E4C27A] mb-3">
                  Executive Member 01 · Founder
                </p>
                <h2 className="font-display font-bold text-3xl sm:text-[46px] leading-[1.14] text-transparent bg-clip-text bg-gradient-to-r from-[#FFF4D6] via-[#E6C57E] to-[#C5A56A] drop-shadow-[0_2px_10px_rgba(0,0,0,0.4)]">
                  {founder.fullName}
                </h2>
                <div className="mt-4 pl-4 border-l-4 border-[#C5A56A] space-y-1">
                  <p className="text-base sm:text-lg font-extrabold tracking-[0.06em] uppercase text-white">
                    Advocate High Court
                  </p>
                  <p className="text-sm sm:text-base font-bold tracking-[0.02em] text-[#E6C57E]">
                    Founder of Pakistan Lawyer&apos;s Company
                  </p>
                </div>
                <p className="mt-6 text-[15px] leading-[1.8] text-[#BFC8C4] max-w-xl">
                  {founder.shortBio}
                </p>

                {founder.verifiedDetails.length > 0 && (
                  <ul className="mt-7 pt-6 border-t border-white/15 space-y-2 text-xs text-[#EDF4EF]/85">
                    {founder.verifiedDetails.map((d, i) => (
                      <li key={i}>· {d}</li>
                    ))}
                  </ul>
                )}

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => navigate('/contact')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#C5A56A] text-[#101411] text-xs font-bold tracking-[0.04em] hover:bg-[#d8b97e] cursor-pointer"
                  >
                    Request a Consultation
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Executive Members 2–5 Editorial Alternating Grid */}
      <section className="py-20 md:py-28 bg-[#FAF9F4]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 space-y-20">
          {members.map((member, index) => {
            const num = String(index + 2).padStart(2, '0');
            const reverse = index % 2 === 1;
            return (
              <article
                key={member.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pb-16 border-b border-[#174A32]/15 last:border-b-0 last:pb-0"
              >
                <div className={`lg:col-span-5 ${reverse ? 'lg:order-2' : ''}`}>
                  <div className="aspect-[3/4] max-w-md mx-auto lg:mx-0 overflow-hidden border border-[#174A32]/20 bg-[#064D2C]">
                    <MediaImage
                      src={member.photoDataUrl}
                      alt={`${member.fullName} — ${member.designation}`}
                      className="w-full h-full object-cover object-top"
                      monogram={getInitials(member.fullName)}
                      fallbackLabel={member.fullName}
                      fallbackSublabel="Upload authentic member portrait inside Portal → Executive Members"
                    />
                  </div>
                </div>

                <div className={`lg:col-span-7 ${reverse ? 'lg:order-1' : ''}`}>
                  <p className="text-xs font-semibold tracking-[0.16em] text-[#A88952] mb-2 tabular-nums">
                    Executive Member {num}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl text-[#101411] leading-tight">
                    {member.fullName}
                  </h2>
                  <p className="mt-2 text-sm font-semibold text-[#08783C] tracking-[0.03em]">
                    {member.designation}
                  </p>
                  <p className="mt-5 text-[15px] leading-[1.8] text-[#202923]/85 max-w-xl">
                    {member.shortBio}
                  </p>
                  {member.verifiedDetails.length > 0 && (
                    <div className="mt-6 pt-5 border-t border-[#174A32]/12 text-xs text-[#4F6156] space-y-1.5">
                      {member.verifiedDetails.map((d, i) => (
                        <p key={i}>· {d}</p>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Bottom Consultation Callout */}
      <section className="py-16 bg-[#EDF4EF] border-t border-[#174A32]/12">
        <div className="max-w-[1100px] mx-auto px-6 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-[#101411]">
              Arrange a consultation with our chamber.
            </h2>
            <p className="mt-1.5 text-sm text-[#4F6156]">
              Share your matter summary to request an appointment in Sialkot.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#064D2C] text-white text-xs font-bold tracking-[0.04em] hover:bg-[#08783C] cursor-pointer whitespace-nowrap"
          >
            Contact Pakistan Lawyers Company
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </PublicLayout>
  );
};
