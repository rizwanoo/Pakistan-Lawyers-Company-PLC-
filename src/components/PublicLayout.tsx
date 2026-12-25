import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Globe, Menu, X } from 'lucide-react';
import { usePlc } from '../context/PlcContext';
import { OFFICIAL_WHATSAPP_DISPLAY } from '../data/defaults';
import { FloatingConcierge } from './FloatingConcierge';
import { PlcLogo } from './PlcLogo';

const NAV_LINKS = [
  { labelEn: 'Home', labelUr: 'ہوم', path: '/' },
  { labelEn: 'About PLC', labelUr: 'تعارف', path: '/about' },
  { labelEn: 'Legal Services', labelUr: 'قانونی خدمات', path: '/services' },
  { labelEn: 'Executive Members', labelUr: 'ایگزیکٹو اراکین', path: '/executive-members' },
  { labelEn: 'Blogs', labelUr: 'بلاگز و مضامین', path: '/blogs' },
  { labelEn: 'Contact', labelUr: 'رابطہ', path: '/contact' },
];

interface PublicLayoutProps {
  children: React.ReactNode;
  transparentHero?: boolean;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children, transparentHero = false }) => {
  const { route, navigate, state, siteLang, setSiteLang } = usePlc();
  const isUr = siteLang === 'ur';
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrolledRef = useRef(false);
  const progressBarRef = useRef<HTMLDivElement>(null);

  // Hidden owner-only portal trigger: 5 rapid taps on footer PLC emblem within 3 seconds
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  const handleSecretFooterLogoTap = () => {
    tapCountRef.current += 1;
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      navigate('/plc-portal/login');
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 3000);
  };

  // Close mobile drawer automatically on route change or desktop resize
  useEffect(() => {
    setMobileOpen(false);
  }, [route]);

  useEffect(() => {
    const onResizeDesktop = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    window.addEventListener('resize', onResizeDesktop, { passive: true });
    return () => window.removeEventListener('resize', onResizeDesktop);
  }, []);

  // GPU-composited scroll progress & threshold-only header state (zero React re-renders per scroll frame)
  useEffect(() => {
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const nextScrolled = y > 32;
      if (scrolledRef.current !== nextScrolled) {
        scrolledRef.current = nextScrolled;
        setScrolled(nextScrolled);
      }
      if (progressBarRef.current) {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [route]);

  const isLightBar = !transparentHero || scrolled || mobileOpen;

  return (
    <div
      className="min-h-screen w-full overflow-x-clip flex flex-col bg-[#FAF9F4] text-[#18211C]"
      dir={isUr ? 'rtl' : 'ltr'}
    >
      {/* Fixed GPU-composited Navbar — ZERO nested scroll, ZERO overflow, NO public portal button */}
      <header
        className={`header-composited fixed top-0 left-0 right-0 z-50 w-full transition-[background-color,border-color,box-shadow] duration-200 ease-out ${
          isLightBar
            ? 'bg-[#FAF9F4]/98 backdrop-blur-sm border-b border-[#064D2C]/15 shadow-sm'
            : 'bg-gradient-to-b from-[#101411]/80 via-[#101411]/35 to-transparent border-b border-white/10'
        }`}
      >
        <div
          aria-hidden="true"
          className="h-[2.5px] w-full bg-transparent overflow-x-clip"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-gradient-to-r from-[#064D2C] via-[#00E52B] to-[#C5A56A] will-change-transform"
            style={{
              transform: 'scaleX(0)',
              transformOrigin: isUr ? 'right center' : 'left center',
            }}
          />
        </div>
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-[70px] md:h-[84px] flex items-center justify-between gap-3 lg:gap-6">
          {/* Zone 1: Original PLC Emblem + Wordmark (never overflows mobile) */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              navigate('/');
            }}
            className="flex items-center gap-2.5 sm:gap-3.5 text-left min-w-0 shrink cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
            aria-label="Pakistan Lawyers Company Home"
          >
            <PlcLogo
              size={58}
              logoDataUrl={state.media.logoDataUrl}
              className="hidden md:block shadow-md shadow-black/25 shrink-0"
            />
            <PlcLogo
              size={42}
              logoDataUrl={state.media.logoDataUrl}
              className="md:hidden shadow-md shadow-black/25 shrink-0"
            />
            <span
              className={`font-display font-bold leading-none truncate whitespace-nowrap transition-colors ${
                isUr
                  ? 'font-urdu text-lg sm:text-xl'
                  : 'text-[16px] sm:text-[18px] xl:text-[21px] tracking-[0.01em]'
              } ${isLightBar ? 'text-[#064D2C]' : 'text-white'}`}
            >
              {isUr ? 'پاکستان لائرز کمپنی' : (
                <>
                  <span className="hidden sm:inline">Pakistan Lawyers Company</span>
                  <span className="sm:hidden">PLC Law Chambers</span>
                </>
              )}
            </span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            className="hidden lg:flex items-center gap-4 xl:gap-6 shrink-0"
            aria-label="Primary navigation"
          >
            {NAV_LINKS.map((item) => {
              const active = route === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`relative font-bold whitespace-nowrap shrink-0 py-1.5 cursor-pointer transition-colors ${
                    isUr ? 'font-urdu text-[14px]' : 'text-[12.5px] xl:text-[13px] tracking-[0.03em]'
                  } ${
                    isLightBar
                      ? active
                        ? 'text-[#064D2C]'
                        : 'text-[#18211C]/85 hover:text-[#064D2C]'
                      : active
                        ? 'text-[#00E52B]'
                        : 'text-white/95 hover:text-[#C5A56A]'
                  }`}
                >
                  {isUr ? item.labelUr : item.labelEn}
                  <span
                    className={`block h-[2px] mt-0.5 transition-transform origin-left duration-200 ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    } ${isLightBar ? 'bg-[#064D2C]' : 'bg-[#C5A56A]'}`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Bilingual EN/اردو toggle + Consultation CTA + Mobile Menu */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSiteLang(isUr ? 'en' : 'ur')}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-extrabold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isLightBar
                  ? 'border-[#064D2C]/30 text-[#064D2C] hover:bg-[#EDF4EF]'
                  : 'border-[#C5A56A]/60 text-white hover:bg-white/10'
              }`}
              aria-label={isUr ? 'Switch language to English' : 'Switch language to Urdu'}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>{isUr ? 'EN' : 'اردو'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/contact')}
              className={`hidden md:inline-flex items-center gap-2 px-4 xl:px-5 py-2.5 text-[12px] xl:text-[12.5px] font-extrabold tracking-[0.04em] whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 ${
                isLightBar
                  ? 'bg-[#064D2C] text-white hover:bg-[#08783C]'
                  : 'bg-[#C5A56A] text-[#101411] hover:bg-[#e0c286]'
              }`}
            >
              {isUr ? 'مشاورت بک کریں' : 'Book Consultation'}
              <ArrowRight className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className={`lg:hidden p-2 w-10 h-10 flex items-center justify-center shrink-0 cursor-pointer ${
                isLightBar ? 'text-[#064D2C]' : 'text-white'
              }`}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer — NO public portal button */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#FAF9F4] border-t border-[#064D2C]/15 px-5 py-5 shadow-2xl max-h-[calc(100svh-72px)] overflow-y-auto overscroll-contain">
            <nav className="flex flex-col" aria-label="Mobile navigation">
              {NAV_LINKS.map((item) => {
                const active = route === item.path;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate(item.path);
                    }}
                    className={`w-full py-3 px-2 font-bold border-b border-[#064D2C]/10 transition-colors cursor-pointer ${
                      isUr ? 'text-right font-urdu text-base' : 'text-left text-sm'
                    } ${active ? 'text-[#064D2C]' : 'text-[#18211C]/85 hover:text-[#064D2C]'}`}
                  >
                    {isUr ? item.labelUr : item.labelEn}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/contact');
                }}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 bg-[#064D2C] text-white text-xs font-extrabold tracking-[0.04em] cursor-pointer"
              >
                {isUr ? 'مشاورت بک کریں' : 'Book a Consultation'}
                <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
              </button>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 w-full overflow-x-clip">{children}</main>

      {/* Prestigious Footer — NO visible portal button/link */}
      <footer className="bg-[#101411] text-white border-t border-[#C5A56A]/30 no-print">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-14 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
            <div className="md:col-span-5">
              <div className="flex items-center gap-4 mb-5">
                {/* Discrete hidden trigger: 5 quick clicks on this emblem open /plc-portal/login */}
                <button
                  type="button"
                  onClick={handleSecretFooterLogoTap}
                  className="shrink-0 cursor-default focus:outline-none"
                  aria-label="Pakistan Lawyers Company Emblem"
                >
                  <PlcLogo size={74} logoDataUrl={state.media.logoDataUrl} />
                </button>
                <div className="min-w-0">
                  <p className={`font-display font-bold text-xl sm:text-2xl text-white leading-tight ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? 'پاکستان لائرز کمپنی' : 'Pakistan Lawyers Company'}
                  </p>
                  <p className="text-xs font-bold tracking-[0.14em] text-[#C5A56A] mt-1">
                    {isUr ? 'سیالکوٹ، پنجاب، پاکستان' : state.settings.cityLine}
                  </p>
                </div>
              </div>
              <p className={`text-sm leading-relaxed text-[#BFC8C4] max-w-md ${isUr ? 'font-urdu text-[15px]' : ''}`}>
                {isUr
                  ? 'پاکستان لائرز کمپنی سیالکوٹ میں پیشہ ورانہ وکالت، قانونی مشاورت اور موکلین کے حقوق کے تحفظ کے لیے وقف ایک مستند قانونی چیمبر ہے۔'
                  : 'A Pakistani legal chamber based in Sialkot bringing together advocates dedicated to bold advocacy, thoughtful legal guidance, and client-centred representation.'}
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-extrabold tracking-[0.14em] text-[#C5A56A] mb-5 uppercase">
                {isUr ? 'صفحات' : 'Navigation'}
              </h3>
              <ul className="space-y-3">
                {NAV_LINKS.map((item) => (
                  <li key={item.path}>
                    <button
                      type="button"
                      onClick={() => navigate(item.path)}
                      className={`text-sm font-semibold text-[#BFC8C4] hover:text-white transition-colors cursor-pointer ${
                        isUr ? 'font-urdu' : ''
                      }`}
                    >
                      {isUr ? item.labelUr : item.labelEn}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="text-xs font-extrabold tracking-[0.14em] text-[#C5A56A] mb-5 uppercase">
                {isUr ? 'چیمبر رابطہ' : 'Chamber Contact'}
              </h3>
              <div className="space-y-2.5 text-sm text-[#BFC8C4]">
                <p className="font-semibold text-white">
                  {isUr ? 'سیالکوٹ، پنجاب، پاکستان' : state.settings.cityLine}
                </p>
                <p className="text-xs text-[#BFC8C4]/80">{state.settings.officeAddress}</p>
                <p className="tabular-nums font-bold text-[#00E52B]">
                  WhatsApp: {state.settings.officialWhatsapp || OFFICIAL_WHATSAPP_DISPLAY}
                </p>
                {state.settings.officialEmail && <p>Email: {state.settings.officialEmail}</p>}
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#BFC8C4]/70">
            <p>© {new Date().getFullYear()} Pakistan Lawyers Company (PLC). All rights reserved.</p>
            <p>
              {isUr
                ? 'اس ویب سائٹ کا کوئی مواد قانونی ضمانت تصور نہ کیا جائے۔'
                : 'No content on this website constitutes legal advice or a guarantee of outcome.'}
            </p>
          </div>
        </div>
      </footer>

      {/* Organized Floating WhatsApp + AI Chat Assistant Widget */}
      <FloatingConcierge />
    </div>
  );
};
