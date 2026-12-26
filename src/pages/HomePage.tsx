import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Check, Scale, ShieldCheck, BookOpen, Newspaper } from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import { PlcLogo } from '../components/PlcLogo';
import { PublicLayout } from '../components/PublicLayout';
import { usePlc } from '../context/PlcContext';
import {
  CONSULTATION_ROOM_IMAGE,
  HERO_COURTHOUSE_IMAGE,
  HERO_LIBRARY_IMAGE,
  LEGAL_DESK_IMAGE,
} from '../data/defaults';

gsap.registerPlugin(ScrollTrigger);

const HERO_SLIDES = [
  {
    src: HERO_LIBRARY_IMAGE,
    alt: 'Heritage law chamber library with emerald panelling and walnut bookshelves',
    caption: 'Chamber Library · Sialkot, Punjab',
  },
  {
    src: HERO_COURTHOUSE_IMAGE,
    alt: 'Grand Pakistani neoclassical high court architecture at golden hour',
    caption: 'Pakistan Judicial Architecture · Heritage Inspiration',
  },
];

function getInitials(name: string): string {
  const words = name.replace(/Advocate|High Court/gi, '').trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || 'PLC';
}

export const HomePage: React.FC = () => {
  const { state, navigate, siteLang } = usePlc();
  const isUr = siteLang === 'ur';
  const rootRef = useRef<HTMLDivElement>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [portraitIdx, setPortraitIdx] = useState(0);

  const founder = state.executives.find((e) => e.isFounder) ?? state.executives[0];

  const founderPortraits = React.useMemo(() => {
    const candidates: Array<{ src?: string; caption: string; alt: string }> = [
      {
        src: state.media.ownerGownPhotoUrl,
        caption: 'High Court Robes · Sialkot',
        alt: "PeerZada Syed Shafayat Asghar Gillani in High Court robes — Founder of Pakistan Lawyer's Company",
      },
      {
        src: state.media.ownerHeroPhotoUrl,
        caption: 'Principal Counsel · PLC',
        alt: 'PeerZada Syed Shafayat Asghar Gillani — Advocate High Court studio portrait',
      },
      {
        src: state.media.ownerChamberPhotoUrl,
        caption: 'PLC Chamber · Sialkot',
        alt: 'PeerZada Syed Shafayat Asghar Gillani inside the chamber',
      },
      {
        src: state.media.ownerPodiumPhotoUrl,
        caption: 'Address & Advocacy · PLC',
        alt: 'PeerZada Syed Shafayat Asghar Gillani speaking at podium',
      },
      {
        src: founder?.photoDataUrl,
        caption: 'Founder & Principal · PLC',
        alt: "PeerZada Syed Shafayat Asghar Gillani — Founder of Pakistan Lawyer's Company",
      },
    ];
    const seen = new Set<string>();
    return candidates.filter((item): item is { src: string; caption: string; alt: string } => {
      if (!item.src || seen.has(item.src)) return false;
      seen.add(item.src);
      return true;
    });
  }, [
    founder?.photoDataUrl,
    state.media.ownerChamberPhotoUrl,
    state.media.ownerGownPhotoUrl,
    state.media.ownerHeroPhotoUrl,
    state.media.ownerPodiumPhotoUrl,
  ]);

  const heroSlides = React.useMemo(() => {
    const base = HERO_SLIDES.map((s) => ({ ...s, isPortrait: false }));
    const ownerHeroSlides = founderPortraits.slice(0, 2).map((p) => ({
      src: p.src,
      alt: p.alt,
      caption: p.caption,
      isPortrait: true,
    }));
    // Interleave heritage architecture with authentic founder portrait(s)
    if (ownerHeroSlides.length === 0) return base;
    const merged = [base[0], ownerHeroSlides[0]];
    if (base[1]) merged.push(base[1]);
    if (ownerHeroSlides[1]) merged.push(ownerHeroSlides[1]);
    return merged;
  }, [founderPortraits]);

  useEffect(() => {
    setSlideIdx((prev) => prev % heroSlides.length);
  }, [heroSlides.length]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6800);
    return () => window.clearInterval(id);
  }, [heroSlides.length]);

  useEffect(() => {
    if (founderPortraits.length <= 1) {
      setPortraitIdx(0);
      return;
    }
    const id = window.setInterval(() => {
      setPortraitIdx((prev) => (prev + 1) % founderPortraits.length);
    }, 5800);
    return () => window.clearInterval(id);
  }, [founderPortraits.length]);

  useEffect(() => {
    let resizeTimer: number | null = null;
    const ctx = gsap.context(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.fromTo(
        '.hero-reveal',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.78,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );

      gsap.utils.toArray<HTMLElement>('.section-reveal').forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.94) {
          gsap.fromTo(
            el,
            { y: 16, opacity: 0.2 },
            { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out', clearProps: 'transform,opacity' }
          );
          return;
        }
        gsap.fromTo(
          el,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true,
              fastScrollEnd: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('.stagger-grid').forEach((grid) => {
        const cards = grid.querySelectorAll('.stagger-card');
        if (cards.length === 0) return;
        const rect = grid.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.94) {
          gsap.fromTo(
            cards,
            { y: 14, opacity: 0.2 },
            { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power2.out', clearProps: 'transform,opacity' }
          );
          return;
        }
        gsap.fromTo(
          cards,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.58,
            stagger: 0.07,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: grid,
              start: 'top 92%',
              once: true,
              fastScrollEnd: true,
            },
          }
        );
      });

      gsap.to('.hero-parallax-media', {
        yPercent: 10,
        ease: 'none',
        overwrite: 'auto',
        scrollTrigger: {
          trigger: '.hero-frame',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, rootRef);

    const safeRefresh = () => ScrollTrigger.refresh();
    const refreshTimer = window.setTimeout(safeRefresh, 200);
    if ('fonts' in document) {
      document.fonts.ready.then(safeRefresh).catch(() => {});
    }

    let ro: ResizeObserver | null = null;
    if (rootRef.current && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (resizeTimer) window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(safeRefresh, 150);
      });
      ro.observe(rootRef.current);
    }

    return () => {
      window.clearTimeout(refreshTimer);
      if (resizeTimer) window.clearTimeout(resizeTimer);
      ro?.disconnect();
      ctx.revert();
    };
  }, [siteLang]);

  const otherExecutives = state.executives.filter((e) => e.id !== founder?.id && e.visible).slice(0, 4);
  const confirmedServices = state.services.filter((s) => s.status === 'confirmed');
  const displayServices = (confirmedServices.length > 0 ? confirmedServices : state.services).slice(0, 6);
  const hasConfirmedServices = confirmedServices.length > 0;
  const publishedBlogs = [...state.blogs]
    .filter((b) => b.published)
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        b.publishedDate.localeCompare(a.publishedDate)
    )
    .slice(0, 3);

  return (
    <PublicLayout transparentHero>
      <div ref={rootRef} className="overflow-x-clip">
        {/* 1. CINEMATIC FULL-WIDTH HERO */}
        <section className="hero-frame relative min-h-[88svh] w-full overflow-hidden bg-[#101411] flex items-center">
          {/* Full-bleed photographic background with gentle crossfade, Ken Burns & smooth parallax */}
          <div className="hero-parallax-media absolute inset-0 -top-6 -bottom-10 will-change-transform">
            {heroSlides.map((slide, idx) => (
              <img
                key={`${slide.src.slice(0, 64)}-${idx}`}
                src={slide.src}
                alt={slide.alt}
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover ${
                  slide.isPortrait ? 'object-top' : 'object-center'
                } transition-opacity duration-[1600ms] ease-out ${
                  idx === slideIdx ? 'opacity-100 hero-ken-burns' : 'opacity-0'
                }`}
              />
            ))}
            {/* Measured scrim preserving original photographic tone while securing crisp AA contrast */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#101411]/92 via-[#064D2C]/66 to-[#101411]/55" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101411]/88 via-transparent to-[#101411]/45" />
          </div>

          <div className="relative z-10 w-full max-w-[1320px] mx-auto px-5 sm:px-8 pt-24 sm:pt-28 pb-16 sm:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7">
                <div className="hero-reveal flex items-center gap-4 mb-6">
                  <PlcLogo size={82} logoDataUrl={state.media.logoDataUrl} className="shadow-2xl shadow-black/50 shrink-0" />
                  <div className={`text-xs tracking-[0.16em] text-[#E6C57E] font-extrabold leading-relaxed ${isUr ? 'font-urdu text-sm tracking-normal' : ''}`}>
                    <div>{isUr ? 'سیالکوٹ، پنجاب، پاکستان' : 'SIALKOT, PUNJAB, PAKISTAN'}</div>
                    <div className="text-[#00E52B] mt-0.5 font-bold tracking-[0.06em]">
                      {isUr ? '2016 نشانِ وقار · پاکستان لائرز کمپنی' : 'Emblem Bearing 2016 Branding'}
                    </div>
                  </div>
                </div>

                {isUr ? (
                  <>
                    <h1
                      dir="rtl"
                      className="hero-reveal font-urdu font-bold text-white leading-[1.85] text-right"
                      style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.6rem)' }}
                    >
                      وقار کے ساتھ وکالت۔
                      <br />
                      <span className="text-[#E6C57E]">انصاف سے غیر متزلزل عہد۔</span>
                    </h1>
                    <p dir="rtl" className="hero-reveal mt-5 font-urdu text-lg md:text-xl leading-[2.1] text-white/90 text-right max-w-2xl">
                      پاکستان لائرز کمپنی سیالکوٹ میں ماہر اور تجربہ کار وکلاء کی قیادت میں پیشہ ورانہ قانونی مشاورت اور مؤثر نمائندگی فراہم کرتی ہے۔
                    </p>
                  </>
                ) : (
                  <>
                    <h1
                      className="hero-reveal font-display font-bold text-white leading-[1.06] tracking-[-0.015em]"
                      style={{ fontSize: 'clamp(2.35rem, 4.5vw, 4.25rem)' }}
                    >
                      Advocacy with purpose.
                      <br />
                      <span className="text-[#E6C57E]">Commitment to justice.</span>
                    </h1>

                    <p className="hero-reveal mt-5 text-[15.5px] md:text-[17px] font-medium leading-[1.7] text-white/90 max-w-xl">
                      Pakistan Lawyers Company brings together legal professionals dedicated to
                      authoritative advocacy, thoughtful legal guidance and client-focused representation.
                    </p>

                    <p className="hero-reveal mt-4 font-urdu text-xl md:text-2xl text-[#EDF4EF]/95 text-right max-w-xl" dir="rtl">
                      قانونی وقار، پیشہ ورانہ وکالت اور موکلین کے حقوق کی مؤثر نمائندگی
                    </p>
                  </>
                )}

                <div className="hero-reveal mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => navigate('/contact')}
                    className="inline-flex items-center gap-2.5 px-7 py-4 bg-[#C5A56A] text-[#101411] text-[13px] font-extrabold tracking-[0.04em] hover:bg-[#d8b97e] transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-black/30"
                  >
                    {isUr ? 'قانونی مشاورت بک کریں' : 'Book a Consultation'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/executive-members')}
                    className="inline-flex items-center gap-2.5 px-7 py-4 border-2 border-white/50 text-white text-[13px] font-extrabold tracking-[0.04em] hover:bg-[#064D2C]/65 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isUr ? 'ہماری قانونی ٹیم دیکھیں' : 'Meet Our Legal Team'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Background slideshow indicator strip */}
                <div className="hero-reveal mt-7 flex items-center gap-3 text-[11px] text-[#E6C57E]/90">
                  <div className="flex items-center gap-1.5">
                    {heroSlides.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSlideIdx(idx)}
                        aria-label={`View hero slide ${idx + 1}`}
                        className={`h-0.5 cursor-pointer transition-all duration-300 ${
                          idx === slideIdx ? 'w-8 bg-[#E6C57E]' : 'w-4 bg-white/30 hover:bg-white/60'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="truncate font-semibold tracking-[0.04em] text-[#EDF4EF]/80">
                    {heroSlides[slideIdx]?.caption}
                  </span>
                </div>
              </div>

              {/* Cinematic Founder Portrait Showcase Frame */}
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div className="hero-reveal relative w-full max-w-[390px] aspect-[3/4] border border-[#C5A56A]/65 bg-[#0a140f] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden group">
                  {/* Rotating authentic founder portrait(s) */}
                  {founderPortraits.length > 0 ? (
                    founderPortraits.map((p, idx) => (
                      <img
                        key={`${p.src.slice(0, 48)}-${idx}`}
                        src={p.src}
                        alt={p.alt}
                        className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-[1300ms] ease-out ${
                          idx === portraitIdx ? 'opacity-100 scale-[1.02]' : 'opacity-0 scale-100'
                        }`}
                      />
                    ))
                  ) : (
                    <MediaImage
                      src={undefined}
                      alt="PeerZada Syed Shafayat Asghar Gillani — Advocate High Court"
                      className="w-full h-full object-cover object-top"
                      monogram="PS"
                      fallbackLabel="PeerZada Syed Shafayat Asghar Gillani"
                      fallbackSublabel="Upload original portrait in Portal → Executive Members"
                    />
                  )}

                  {/* Rich cinematic bottom gradient for crisp bold gold title overlay */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[#08110c] via-[#08110c]/82 to-transparent" />
                  {/* Subtle top gold hairline accent */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#E6C57E] to-transparent" />

                  {/* Prestigious Founder Nameplate */}
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                    <p className="text-[10.5px] font-extrabold tracking-[0.2em] uppercase text-[#E6C57E] mb-1.5">
                      Founder &amp; Principal
                    </p>
                    <h2 className="font-display font-bold text-[22px] sm:text-[25px] leading-[1.16] text-transparent bg-clip-text bg-gradient-to-r from-[#FFF4D6] via-[#E6C57E] to-[#C5A56A] drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
                      PeerZada Syed Shafayat Asghar Gillani
                    </h2>
                    <div className="mt-2.5 pl-3 border-l-2 border-[#C5A56A] space-y-0.5">
                      <p className="text-[11.5px] font-extrabold uppercase tracking-[0.09em] text-white">
                        Advocate High Court
                      </p>
                      <p className="text-[11.5px] font-bold text-[#E6C57E]">
                        Founder of Pakistan Lawyer&apos;s Company
                      </p>
                    </div>

                    {founderPortraits.length > 1 && (
                      <div className="mt-3.5 pt-2.5 border-t border-white/15 flex items-center justify-between gap-2">
                        <span className="text-[10.5px] text-[#EDF4EF]/75 font-medium truncate">
                          {founderPortraits[portraitIdx]?.caption}
                        </span>
                        <div className="flex gap-1.5 shrink-0">
                          {founderPortraits.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setPortraitIdx(idx)}
                              aria-label={`View founder portrait ${idx + 1}`}
                              className={`h-1 cursor-pointer transition-all ${
                                idx === portraitIdx ? 'w-5 bg-[#E6C57E]' : 'w-2 bg-white/35 hover:bg-white/60'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. CHAMBER IDENTITY & EDITORIAL INTRODUCTION (Premium Ivory) */}
        <section className="section-reveal bg-[#FAF9F4] py-20 md:py-28">
          <div className="max-w-[1280px] mx-auto px-6 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-extrabold tracking-[0.14em] text-[#08783C] mb-4 uppercase">
                  {isUr ? 'پاکستان لائرز کمپنی · سیالکوٹ' : 'Pakistan Lawyers Company · Sialkot'}
                </p>
                <h2 className={isUr ? 'font-urdu font-bold text-3xl sm:text-4xl text-[#101411] leading-[1.9] text-right' : 'font-display font-bold text-3xl sm:text-4xl md:text-[46px] text-[#101411] leading-[1.12]'}>
                  {isUr ? (
                    <>
                      پیشہ ورانہ وکالت۔
                      <br />
                      <span className="text-[#064D2C]">موکل دوست قانونی نمائندگی۔</span>
                    </>
                  ) : (
                    <>
                      Professional advocacy.
                      <br />
                      <span className="text-[#064D2C]">Client-centred representation.</span>
                    </>
                  )}
                </h2>
                <p className={`mt-6 text-[15.5px] leading-[1.75] text-[#202923]/90 max-w-xl ${isUr ? 'font-urdu text-right text-base leading-[2.1]' : ''}`}>
                  {isUr
                    ? 'سیالکوٹ، پنجاب سے افراد، خاندانوں اور کاروباری اداروں کے لیے واضح قانونی مشاورت، مضبوط تیاری اور دیانتدارانہ نمائندگی۔'
                    : 'Serving individuals, families and organisations from Sialkot, Punjab, Pakistan Lawyers Company brings advocates together under a unified commitment to clear counsel, disciplined preparation, and ethical legal practice.'}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-[#4F6156] max-w-xl">
                  Our circular green scales-of-justice emblem carries 2016 branding. Formal historical
                  dates and practice credentials are published upon direct verification by chamber leadership.
                </p>

                <div className="mt-10 pt-8 border-t border-[#174A32]/15 grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div>
                    <p className="font-display text-2xl text-[#064D2C] tabular-nums">5</p>
                    <p className="text-xs text-[#4F6156] mt-1">Named Executive & Chamber Advocates</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl text-[#064D2C]">2016</p>
                    <p className="text-xs text-[#4F6156] mt-1">Emblem Branding (History Pending Confirmation)</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl text-[#064D2C]">EN / اردو</p>
                    <p className="text-xs text-[#4F6156] mt-1">Bilingual Chamber Drafting Capability</p>
                  </div>
                </div>

                <div className="mt-9">
                  <button
                    type="button"
                    onClick={() => navigate('/about')}
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#064D2C] hover:text-[#08783C] transition-colors cursor-pointer"
                  >
                    Read About Pakistan Lawyers Company
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative h-full min-h-[380px] overflow-hidden bg-[#101411]">
                  <MediaImage
                    src={CONSULTATION_ROOM_IMAGE}
                    alt="Quiet emerald and walnut legal consultation room"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. FOUNDER SPOTLIGHT (Deep Emerald) */}
        <section className="section-reveal bg-[#064D2C] text-white py-20 md:py-28">
          <div className="max-w-[1280px] mx-auto px-6 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
              <div className="lg:col-span-5">
                <div className="aspect-[3/4] w-full max-w-md mx-auto lg:mx-0 overflow-hidden border border-[#C5A56A]/45 bg-[#101411]">
                  <MediaImage
                    src={state.media.ownerGownPhotoUrl || state.media.ownerHeroPhotoUrl || founder?.photoDataUrl}
                    alt="PeerZada Syed Shafayat Asghar Gillani — Advocate High Court, Founder of Pakistan Lawyer's Company"
                    className="w-full h-full object-cover object-top"
                    monogram="PS"
                    fallbackLabel="PeerZada Syed Shafayat Asghar Gillani"
                    fallbackSublabel="Original supplied portrait ready to upload in Portal → Executive Members"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center">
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
                <p className="mt-6 text-[15.5px] leading-[1.8] text-[#EDF4EF]/90 max-w-xl">
                  As Founder of Pakistan Lawyer&apos;s Company, PeerZada Syed Shafayat Asghar Gillani leads the
                  chamber&apos;s commitment to thoughtful legal guidance, structured client care, and
                  principled advocacy. Verified academic credentials, bar enrolments, and biographical
                  highlights are maintained directly inside the chamber portal prior to public release.
                </p>
                <p className="mt-5 font-editorial italic text-2xl text-[#E6C57E]">
                  “A commitment to your legal interests.”
                </p>

                <div className="mt-9 flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={() => navigate('/about')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#C5A56A] text-[#101411] text-xs font-bold tracking-[0.04em] hover:bg-[#d8b97e] transition-colors cursor-pointer"
                  >
                    Founder Profile
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/contact')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 border border-white/35 text-white text-xs font-semibold tracking-[0.04em] hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Speak With Our Legal Team
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. LEGAL SERVICES OVERVIEW (Soft Sage Editorial List) */}
        <section className="section-reveal bg-[#EDF4EF] py-20 md:py-28">
          <div className="max-w-[1280px] mx-auto px-6 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#08783C] mb-3">
                  Areas of Practice
                </p>
                <h2 className="font-display text-3xl sm:text-4xl text-[#101411] leading-[1.12]">
                  The right counsel matters.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#202923]/80 max-w-md">
                  {hasConfirmedServices
                    ? 'Verified practice areas formally confirmed by Pakistan Lawyers Company.'
                    : 'Below are configurable practice categories awaiting official chamber confirmation. Administrators can confirm, edit, or remove each area directly from the PLC portal.'}
                </p>
                <div className="mt-8 aspect-[4/3] overflow-hidden border border-[#174A32]/15 bg-[#101411]">
                  <MediaImage
                    src={LEGAL_DESK_IMAGE}
                    alt="Advocate walnut desk with brass scales of justice and legal manuscripts"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="divide-y divide-[#174A32]/15 border-t border-b border-[#174A32]/15">
                  {displayServices.map((service, index) => (
                    <div
                      key={service.id}
                      className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                    >
                      <div>
                        <div className="flex items-baseline gap-3">
                          <span className="text-xs font-semibold text-[#A88952] tabular-nums">
                            {String(index + 1).padStart(2, '0')}.
                          </span>
                          <h3 className="text-lg font-semibold text-[#101411] group-hover:text-[#064D2C] transition-colors">
                            {service.title}
                          </h3>
                        </div>
                        <p className="text-xs text-[#4F6156] mt-1.5 pl-7">
                          {service.status === 'confirmed'
                            ? service.summary
                            : 'Proposed category · Pending chamber confirmation'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/services')}
                        className="text-xs font-semibold text-[#064D2C] hover:text-[#08783C] pl-7 sm:pl-0 whitespace-nowrap cursor-pointer inline-flex items-center gap-1"
                      >
                        Details
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={() => navigate('/services')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#064D2C] text-white text-xs font-bold tracking-[0.04em] hover:bg-[#08783C] transition-colors cursor-pointer"
                  >
                    View Legal Services Directory
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. EXECUTIVE MEMBERS PREVIEW (White) */}
        <section className="section-reveal bg-white py-20 md:py-28">
          <div className="max-w-[1280px] mx-auto px-6 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <div>
                <p className="text-xs font-semibold tracking-[0.14em] text-[#08783C] mb-3">
                  Executive Leadership
                </p>
                <h2 className="font-display text-3xl sm:text-4xl text-[#101411] leading-tight">
                  Executive Members of PLC
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/executive-members')}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#064D2C] hover:text-[#08783C] cursor-pointer whitespace-nowrap"
              >
                Meet Our Advocates
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="stagger-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {otherExecutives.map((member) => (
                <article
                  key={member.id}
                  onClick={() => navigate('/executive-members')}
                  className="stagger-card plc-card-lift group cursor-pointer flex flex-col bg-[#FAF9F4] p-3 border border-[#174A32]/12"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden border border-[#174A32]/15 bg-[#101411] mb-4">
                    <MediaImage
                      src={member.photoDataUrl}
                      alt={`${member.fullName} — ${member.designation}`}
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                      monogram={getInitials(member.fullName)}
                      fallbackLabel={member.fullName}
                      fallbackSublabel="Official portrait slot"
                    />
                  </div>
                  <h3 className="font-display text-xl text-[#101411] group-hover:text-[#064D2C] transition-colors">
                    {member.fullName}
                  </h3>
                  <p className="text-xs font-semibold text-[#A88952] mt-1 tracking-[0.03em]">
                    {member.designation}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. CLIENT RELATIONSHIP SHOWCASE (Ivory) */}
        <section className="section-reveal bg-[#FAF9F4] py-20 md:py-28 border-t border-[#174A32]/10">
          <div className="max-w-[1280px] mx-auto px-6 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-6">
                <div className="aspect-[4/3] w-full overflow-hidden border border-[#174A32]/15 bg-[#101411]">
                  <MediaImage
                    src={state.media.clientInteractionPhotoUrl}
                    alt="PeerZada Syed Shafayat Asghar Gillani with a client in professional consultation setting"
                    className="w-full h-full object-cover object-top"
                    monogram="PLC"
                    fallbackLabel="Client Relationship Showcase"
                    fallbackSublabel="Upload the supplied advocate & client photograph in Portal → Executive Members → Brand Photos. Obtain client consent prior to public display."
                  />
                </div>
                <p className="mt-3 text-[11px] text-[#4F6156]">
                  {state.settings.consentConfirmedForClientPhoto
                    ? 'Published with documented client consent. No case outcome or testimonial is implied.'
                    : 'Note: Appropriate client consent should be confirmed before publishing any identifiable client photograph.'}
                </p>
              </div>

              <div className="lg:col-span-6">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#08783C] mb-3">
                  Client Relationships
                </p>
                <h2 className="font-display text-3xl sm:text-4xl text-[#101411] leading-[1.15]">
                  Respect, discretion and attentive communication.
                </h2>
                <p className="mt-5 text-[15px] leading-[1.75] text-[#202923]/85 max-w-xl">
                  Every client engagement begins with attentive listening, confidentiality, and honest
                  guidance on next steps. We do not publish unverified case victories, invented
                  testimonials, or guarantees of outcome.
                </p>

                <div className="mt-8 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <Scale className="w-5 h-5 text-[#08783C] shrink-0 mt-0.5" strokeWidth={1.7} />
                    <p className="text-sm text-[#202923]/90">
                      Direct review and oversight by named advocates in Sialkot.
                    </p>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <ShieldCheck className="w-5 h-5 text-[#08783C] shrink-0 mt-0.5" strokeWidth={1.7} />
                    <p className="text-sm text-[#202923]/90">
                      Structured client records, hearing diaries, and confidentiality controls inside a separate staff-only portal.
                    </p>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <BookOpen className="w-5 h-5 text-[#08783C] shrink-0 mt-0.5" strokeWidth={1.7} />
                    <p className="text-sm text-[#202923]/90">
                      Clear communication in both English and Urdu (اردو).
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6.5 LATEST DAILY BLOGS & ARTICLES PREVIEW */}
        <section className="section-reveal bg-white py-20 md:py-24 border-t border-[#174A32]/12">
          <div className="max-w-[1280px] mx-auto px-6 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <p className="text-xs font-extrabold tracking-[0.14em] text-[#08783C] mb-3 uppercase">
                  {isUr ? 'روزانہ قانونی بلاگز و مضامین' : 'Daily Legal Insights & Articles'}
                </p>
                <h2 className={isUr ? 'font-urdu font-bold text-3xl sm:text-4xl text-[#101411] text-right leading-[1.8]' : 'font-display font-bold text-3xl sm:text-4xl text-[#101411] leading-tight'}>
                  {isUr ? 'تازہ ترین قانونی مضامین اور اپڈیٹس' : 'Latest Articles from PLC Chambers'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/blogs')}
                className="inline-flex items-center gap-2 text-sm font-extrabold text-[#064D2C] hover:text-[#08783C] cursor-pointer whitespace-nowrap"
              >
                {isUr ? 'تمام مضامین پڑھیں' : 'Explore All Blogs & Articles'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {publishedBlogs.length === 0 ? (
              <div className="bg-[#EDF4EF] border border-[#174A32]/15 p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <Newspaper className="w-8 h-8 text-[#064D2C] shrink-0" />
                  <div>
                    <h3 className={`font-bold text-xl text-[#101411] ${isUr ? 'font-urdu text-right' : 'font-display text-2xl'}`}>
                      {isUr ? 'روزانہ قانونی تحریریں اور تصاویر یہاں شائع ہوں گی' : 'Daily legal updates & articles coming soon'}
                    </h3>
                    <p className={`text-sm text-[#4F6156] mt-1 ${isUr ? 'font-urdu text-right' : ''}`}>
                      {isUr
                        ? 'ہمارے وکلاء کی جانب سے شائع کیے گئے اردو اور انگریزی مضامین اور تصاویر یہاں براہِ راست دستیاب ہوں گے۔'
                        : 'English and Urdu legal guides, court updates, and chamber announcements published by PLC appear here live.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/blogs')}
                  className="px-6 py-3 bg-[#064D2C] text-white text-xs font-extrabold hover:bg-[#08783C] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isUr ? 'بلاگز صفحہ کھولیں' : 'Visit Daily Blogs'}
                </button>
              </div>
            ) : (
              <div className="stagger-grid grid grid-cols-1 md:grid-cols-3 gap-7">
                {publishedBlogs.map((post) => (
                  <article
                    key={post.id}
                    onClick={() => navigate('/blogs')}
                    className="stagger-card plc-card-lift group cursor-pointer bg-[#FAF9F4] border border-[#174A32]/15 hover:border-[#064D2C] flex flex-col overflow-hidden"
                  >
                    <div className="aspect-[16/10] bg-[#101411] overflow-hidden flex items-center justify-center">
                      {post.coverImageDataUrl ? (
                        <img
                          src={post.coverImageDataUrl}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      ) : (
                        <PlcLogo size={64} logoDataUrl={state.media.logoDataUrl} />
                      )}
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-[#08783C] uppercase tracking-[0.06em]">{post.category}</span>
                        <span className="text-[#4F6156] tabular-nums">{post.publishedDate}</span>
                      </div>
                      <h3 className={`mt-2.5 text-[#101411] font-bold group-hover:text-[#064D2C] transition-colors ${isUr && post.titleUr ? 'font-urdu text-lg text-right leading-[1.9]' : 'font-display text-xl leading-snug'}`}>
                        {isUr && post.titleUr ? post.titleUr : post.title}
                      </h3>
                      {(post.excerpt || post.excerptUr) && (
                        <p className={`mt-2 text-xs text-[#4F6156] line-clamp-2 ${isUr && post.excerptUr ? 'font-urdu text-right text-sm leading-[1.9]' : 'leading-relaxed'}`}>
                          {isUr && post.excerptUr ? post.excerptUr : post.excerpt}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 7. CONSULTATION CTA (Midnight Black + Gold) */}
        <section className="section-reveal bg-[#101411] text-white py-20 md:py-24">
          <div className="max-w-[1100px] mx-auto px-6 sm:px-8 text-center">
            <p className="text-xs font-extrabold tracking-[0.16em] text-[#C5A56A] mb-4 uppercase">
              {isUr ? 'قانونی مشاورت کے لیے رابطہ کریں' : 'Request a Consultation'}
            </p>
            <h2 className={isUr ? 'font-urdu font-bold text-3xl sm:text-4xl text-white leading-[1.9]' : 'font-display font-bold text-3xl sm:text-5xl text-white leading-[1.12]'}>
              {isUr ? 'پاکستان لائرز کمپنی سے براہِ راست رابطہ کریں' : 'Speak directly with Pakistan Lawyers Company.'}
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-[#BFC8C4] max-w-2xl mx-auto">
              Submit your preliminary consultation enquiry for review by our chamber in Sialkot. All
              communications are handled with strict professional discretion.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex items-center gap-2.5 px-8 py-4 bg-[#C5A56A] text-[#101411] text-xs font-bold tracking-[0.05em] hover:bg-[#d8b97e] transition-colors cursor-pointer"
              >
                Request a Consultation
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/executive-members')}
                className="inline-flex items-center gap-2 px-7 py-4 border border-white/25 text-white text-xs font-semibold tracking-[0.04em] hover:bg-white/10 transition-colors cursor-pointer"
              >
                View Executive Members
              </button>
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs text-[#BFC8C4]/75">
              <span className="inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[#00E52B]" /> Sialkot, Punjab, Pakistan</span>
              <span className="inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[#00E52B]" /> English & Urdu Enquiries</span>
              <span className="inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[#00E52B]" /> Confidential Intake</span>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
};
