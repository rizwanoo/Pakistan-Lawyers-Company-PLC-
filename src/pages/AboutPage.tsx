import React from 'react';
import { ArrowRight } from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import { PlcLogo } from '../components/PlcLogo';
import { PublicLayout } from '../components/PublicLayout';
import { usePlc } from '../context/PlcContext';
import { CONSULTATION_ROOM_IMAGE, HERO_COURTHOUSE_IMAGE, LEGAL_DESK_IMAGE } from '../data/defaults';

export const AboutPage: React.FC = () => {
  const { state, navigate, siteLang } = usePlc();
  const isUr = siteLang === 'ur';
  const founder = state.executives.find((e) => e.isFounder) ?? state.executives[0];

  const ownerGallery = [
    {
      label: 'Advocate Gown Portrait',
      src: state.media.ownerGownPhotoUrl || founder?.photoDataUrl,
      sub: 'Lahore High Court crest portrait',
    },
    {
      label: 'Studio Portrait',
      src: state.media.ownerHeroPhotoUrl,
      sub: 'Formal black suit portrait',
    },
    {
      label: 'Chamber Portrait',
      src: state.media.ownerChamberPhotoUrl,
      sub: 'Full-length tailored suit',
    },
    {
      label: 'Public Address',
      src: state.media.ownerPodiumPhotoUrl,
      sub: 'Speaking at legal forum',
    },
  ];

  return (
    <PublicLayout transparentHero>
      {/* Editorial Hero */}
      <section className="relative bg-[#101411] text-white pt-36 pb-20 overflow-hidden">
        <img
          src={HERO_COURTHOUSE_IMAGE}
          alt="Heritage neoclassical court architecture"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10 max-w-[1280px] mx-auto px-6 sm:px-8">
          <div className="flex items-center gap-4 mb-6">
            <PlcLogo size={68} logoDataUrl={state.media.logoDataUrl} className="shrink-0" />
            <span className="text-xs font-extrabold tracking-[0.14em] text-[#C5A56A] uppercase">
              {isUr ? 'تعارف · پاکستان لائرز کمپنی سیالکوٹ' : 'About Pakistan Lawyers Company · Sialkot'}
            </span>
          </div>
          <h1 className={isUr ? 'font-urdu font-bold text-3xl sm:text-5xl leading-[1.9] max-w-3xl text-right' : 'font-display font-bold text-4xl sm:text-5xl md:text-6xl leading-[1.08] max-w-3xl'}>
            {isUr ? (
              <>دیانت، تیاری اور وقار پر مبنی <span className="text-[#C5A56A]">قانونی نمائندگی</span></>
            ) : (
              <>Principled legal representation rooted in <span className="text-[#C5A56A]">integrity and preparation.</span></>
            )}
          </h1>
          <p className={`mt-6 text-[16px] leading-[1.75] text-white/88 max-w-2xl ${isUr ? 'font-urdu text-right text-lg leading-[2.1]' : ''}`}>
            {isUr
              ? 'پاکستان لائرز کمپنی (PLC) سیالکوٹ، پنجاب کا ایک ممتاز قانونی ادارہ ہے جو پیشہ ورانہ وکالت اور بااعتماد قانونی رہنمائی کے لیے وقف ہے۔'
              : 'Pakistan Lawyers Company (PLC) is a legal chamber based in Sialkot, Punjab, Pakistan, dedicated to professional advocacy, careful counsel, and accountable client service.'}
          </p>
        </div>
      </section>

      {/* Brand Identity & Chamber History Note */}
      <section className="py-20 bg-[#FAF9F4]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#08783C] mb-3">
              Chamber Identity
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#101411] leading-tight">
              The emblem, the ethos and the chamber.
            </h2>
            <p className="mt-5 text-[15px] leading-[1.78] text-[#202923]/85">
              Our circular emerald-green emblem places the scales of justice within laurel branches
              against a midnight field — a visual commitment to balance, dignity, and lawful conduct.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#4F6156]">
              {state.settings.establishedYearNote}
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] overflow-hidden border border-[#174A32]/15 bg-[#101411]">
              <MediaImage
                src={CONSULTATION_ROOM_IMAGE}
                alt="PLC consultation room interior"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Founder / Owner Editorial Presentation */}
      <section className="py-20 md:py-28 bg-[#064D2C] text-white">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <div className="aspect-[3/4] overflow-hidden border border-[#C5A56A]/50 bg-[#101411]">
                <MediaImage
                  src={state.media.ownerGownPhotoUrl || state.media.ownerHeroPhotoUrl || founder?.photoDataUrl}
                  alt="PeerZada Syed Shafayat Asghar Gillani — Advocate High Court, Founder of Pakistan Lawyer's Company"
                  className="w-full h-full object-cover object-top"
                  monogram="PS"
                  fallbackLabel="PeerZada Syed Shafayat Asghar Gillani"
                  fallbackSublabel="Upload original founder photographs inside Portal → Executive Members"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-extrabold tracking-[0.18em] uppercase text-[#E4C27A] mb-3">
                Founder &amp; Principal Counsel
              </p>
              <h2 className="font-display font-bold text-3xl sm:text-[46px] leading-[1.14] text-transparent bg-clip-text bg-gradient-to-r from-[#FFF4D6] via-[#E6C57E] to-[#C5A56A] drop-shadow-[0_2px_10px_rgba(0,0,0,0.3)]">
                PeerZada Syed Shafayat Asghar Gillani
              </h2>
              <div className="mt-4 pl-4 border-l-4 border-[#C5A56A] space-y-1">
                <p className="text-base sm:text-lg font-extrabold tracking-[0.06em] uppercase text-white">
                  Advocate High Court
                </p>
                <p className="text-sm sm:text-base font-bold tracking-[0.02em] text-[#E6C57E]">
                  Founder of Pakistan Lawyer&apos;s Company
                </p>
              </div>
              <div className="mt-7 space-y-4 text-[15px] leading-[1.8] text-[#EDF4EF]/90 max-w-2xl">
                <p>
                  {founder?.shortBio}
                </p>
                <p>
                  In accordance with Pakistan Lawyers Company’s commitment to factual accuracy,
                  educational degrees, bar enrolments, years of practice, and specific case records
                  are not fabricated or estimated. Verified biographical information may be added
                  directly by authorised leadership.
                </p>
              </div>

              <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {ownerGallery.map((slot) => (
                  <div key={slot.label} className="space-y-2">
                    <div className="aspect-[3/4] overflow-hidden border border-white/15 bg-[#101411]">
                      <MediaImage
                        src={slot.src}
                        alt={`PeerZada Syed Shafayat Asghar Gillani — ${slot.label}`}
                        className="w-full h-full object-cover object-top"
                        monogram="PS"
                      />
                    </div>
                    <p className="text-[11px] font-semibold text-[#C5A56A] leading-tight">{slot.label}</p>
                    <p className="text-[10.5px] text-[#BFC8C4]/80 leading-tight">{slot.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Values */}
      <section className="py-20 bg-[#EDF4EF]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8">
          <div className="max-w-2xl mb-14">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#08783C] mb-3">
              Professional Values
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#101411]">
              How we approach every matter.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-[#174A32]/15 pt-10">
            <div>
              <p className="text-xs font-semibold text-[#A88952] mb-2">01.</p>
              <h3 className="font-display text-2xl text-[#101411]">Careful Preparation</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#202923]/80">
                Every file is reviewed on its documented facts, timelines, and primary records before
                advising or drafting.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#A88952] mb-2">02.</p>
              <h3 className="font-display text-2xl text-[#101411]">Client Confidentiality</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#202923]/80">
                Client identities, notes, and legal documents are kept separate from public web pages
                behind role-restricted chamber access.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#A88952] mb-2">03.</p>
              <h3 className="font-display text-2xl text-[#101411]">Ethical Clarity</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#202923]/80">
                We communicate candidly about procedures, risks, and responsibilities without making
                guarantees regarding court outcomes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Client-Focused Approach & Team Link */}
      <section className="py-20 bg-white">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] overflow-hidden border border-[#174A32]/15 bg-[#101411]">
              <MediaImage
                src={state.media.clientInteractionPhotoUrl || LEGAL_DESK_IMAGE}
                alt="Client consultation and legal desk at Pakistan Lawyers Company"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#08783C] mb-3">
              Our People & Approach
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#101411] leading-tight">
              A collaborative team of advocates.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.75] text-[#202923]/85 max-w-xl">
              Explore the complete Executive Members presentation featuring our leadership and
              associated advocates serving Sialkot and beyond.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => navigate('/executive-members')}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#064D2C] text-white text-xs font-bold tracking-[0.04em] hover:bg-[#08783C] cursor-pointer"
              >
                Executive Members of PLC
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex items-center gap-2 px-6 py-3.5 border border-[#064D2C]/30 text-[#064D2C] text-xs font-semibold hover:bg-[#EDF4EF] cursor-pointer"
              >
                Book a Consultation
              </button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
