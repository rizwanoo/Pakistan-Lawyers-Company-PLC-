import React, { useState } from 'react';
import { ArrowRight, Info } from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import { PublicLayout } from '../components/PublicLayout';
import { usePlc } from '../context/PlcContext';
import { LEGAL_DESK_IMAGE } from '../data/defaults';

export const ServicesPage: React.FC = () => {
  const { state, navigate, siteLang } = usePlc();
  const isUr = siteLang === 'ur';
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'proposed'>('all');

  const confirmed = state.services.filter((s) => s.status === 'confirmed');
  const proposed = state.services.filter((s) => s.status === 'proposed');

  const visible =
    filter === 'confirmed'
      ? confirmed
      : filter === 'proposed'
        ? proposed
        : state.services;

  return (
    <PublicLayout transparentHero>
      <section className="bg-[#064D2C] text-white pt-36 pb-20">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
          <div className="lg:col-span-7">
            <p className="text-xs font-extrabold tracking-[0.16em] text-[#C5A56A] mb-3 uppercase">
              {isUr ? 'قانونی خدمات کی فہرست' : 'Legal Services Directory'}
            </p>
            <h1 className={isUr ? 'font-urdu font-bold text-3xl sm:text-5xl leading-[1.9] text-right' : 'font-display font-bold text-4xl sm:text-5xl md:text-6xl leading-[1.08]'}>
              {isUr ? 'آپ کے معاملے کے مطابق منظم قانونی رہنمائی' : 'Structured counsel tailored to your matter.'}
            </h1>
            <p className={`mt-5 text-[15.5px] leading-[1.75] text-[#EDF4EF]/90 max-w-2xl ${isUr ? 'font-urdu text-right text-lg leading-[2.1]' : ''}`}>
              {isUr
                ? 'پاکستان لائرز کمپنی میں ہر قانونی شعبے کی تصدیق اور متعلقہ وکیل کی تفصیل منظم انداز میں محفوظ کی جاتی ہے۔'
                : 'Pakistan Lawyers Company maintains a configurable practice-area directory so only formally confirmed services and assigned advocates are presented publicly.'}
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[16/10] overflow-hidden border border-[#C5A56A]/40 bg-[#101411]">
              <MediaImage
                src={LEGAL_DESK_IMAGE}
                alt="Legal reference desk and scales of justice"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-[#FAF9F4]">
        <div className="max-w-[1200px] mx-auto px-6 sm:px-8">
          {/* Transparent Verification Banner */}
          <div className="mb-10 p-5 bg-[#EDF4EF] border border-[#174A32]/15 flex items-start gap-3.5 text-sm text-[#174A32]">
            <Info className="w-5 h-5 shrink-0 mt-0.5 text-[#08783C]" />
            <div>
              <p className="font-semibold">Practice Area Verification Policy</p>
              <p className="mt-1 text-xs leading-relaxed text-[#202923]/80">
                Categories marked <strong>Proposed — Pending Confirmation</strong> are editorial templates
                supplied for chamber review, not confirmed PLC specialisations. Administrators may confirm,
                assign advocates, edit descriptions, or remove categories inside the PLC Practice Management Portal.
              </p>
            </div>
          </div>

          {/* Interactive Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-[#174A32]/15">
            <div className="inline-flex items-center gap-1 p-1 bg-[#EEF1EF]">
              {[
                { key: 'all', label: `All (${state.services.length})` },
                { key: 'confirmed', label: `Confirmed (${confirmed.length})` },
                { key: 'proposed', label: `Proposed (${proposed.length})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key as 'all' | 'confirmed' | 'proposed')}
                  className={`px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    filter === tab.key
                      ? 'bg-white text-[#064D2C] shadow-sm'
                      : 'text-[#4F6156] hover:text-[#101411]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="inline-flex items-center gap-2 text-xs font-bold text-[#064D2C] hover:text-[#08783C] cursor-pointer"
            >
              Discuss Your Legal Matter
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Editorial Directory Rows */}
          {visible.length === 0 ? (
            <div className="py-16 text-center border-b border-[#174A32]/15">
              <p className="font-display text-2xl text-[#101411]">No practice areas in this view yet.</p>
              <p className="mt-2 text-sm text-[#4F6156]">
                Authorised administrators can publish confirmed services from Portal → Settings.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#174A32]/15 border-b border-[#174A32]/15">
              {visible.map((service, idx) => (
                <article
                  key={service.id}
                  className="py-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                >
                  <div className="md:col-span-4">
                    <span className="text-xs font-semibold text-[#A88952] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <h2 className="font-display text-2xl text-[#101411] mt-1">{service.title}</h2>
                    <p className="mt-2 text-[11px] font-semibold tracking-[0.06em] text-[#4F6156]">
                      {service.status === 'confirmed'
                        ? 'Confirmed Chamber Practice'
                        : 'Proposed · Pending Confirmation'}
                      {service.assignedAdvocate ? ` · ${service.assignedAdvocate}` : ''}
                    </p>
                  </div>
                  <div className="md:col-span-5">
                    <p className="text-sm leading-relaxed text-[#202923]/85">
                      {service.summary}
                    </p>
                  </div>
                  <div className="md:col-span-3 md:text-right">
                    <button
                      type="button"
                      onClick={() => navigate('/contact')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#064D2C]/30 text-[#064D2C] text-xs font-bold hover:bg-[#064D2C] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Book Consultation
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="mt-14 bg-[#101411] text-white p-10 md:p-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl text-white">
                Need preliminary guidance on a specific matter?
              </h2>
              <p className="mt-2 text-sm text-[#BFC8C4] max-w-xl">
                Submit an enquiry through our consultation page and our chamber team will follow up
                once verified contact channels are configured.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#C5A56A] text-[#101411] text-xs font-bold tracking-[0.04em] hover:bg-[#d8b97e] cursor-pointer whitespace-nowrap shrink-0"
            >
              Book a Legal Consultation
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
