import React, { useEffect, useRef, useState } from 'react';
import { Bot, CalendarCheck2, CheckCircle2, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { usePlc } from '../context/PlcContext';
import { OFFICIAL_WHATSAPP_DIGITS, OFFICIAL_WHATSAPP_DISPLAY } from '../data/defaults';
import { SafeRichText } from './SafeRichText';

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

const WhatsAppGlyph: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="currentColor" className={className} aria-hidden="true">
    <path d="M16.02 3C8.84 3 3 8.8 3 15.96c0 2.28.6 4.5 1.74 6.46L3 29l6.78-1.77a13.06 13.06 0 0 0 6.24 1.59h.01c7.17 0 13-5.8 13-12.96C29.03 8.8 23.2 3 16.02 3zm0 23.62h-.01a10.8 10.8 0 0 1-5.51-1.51l-.4-.23-4.02 1.05 1.07-3.91-.26-.4a10.7 10.7 0 0 1-1.65-5.72c0-5.95 4.86-10.79 10.8-10.79 2.89 0 5.6 1.12 7.64 3.16a10.72 10.72 0 0 1 3.16 7.63c0 5.96-4.86 10.72-10.82 10.72zm5.92-8.04c-.32-.16-1.92-.95-2.22-1.06-.3-.11-.52-.16-.73.16-.22.33-.84 1.06-1.03 1.28-.19.22-.38.24-.7.08-.32-.16-1.37-.5-2.61-1.6-.96-.86-1.61-1.92-1.8-2.24-.19-.33-.02-.5.14-.66.15-.15.32-.38.49-.57.16-.19.22-.33.32-.54.11-.22.06-.41-.02-.57-.08-.16-.73-1.76-1-2.41-.26-.63-.53-.55-.73-.56h-.62c-.22 0-.57.08-.87.41-.3.33-1.14 1.11-1.14 2.71s1.17 3.14 1.33 3.36c.16.22 2.3 3.51 5.57 4.92.78.34 1.39.54 1.86.69.78.25 1.49.21 2.05.13.63-.09 1.92-.79 2.19-1.55.27-.76.27-1.41.19-1.55-.08-.14-.3-.22-.62-.38z" />
  </svg>
);

const QUICK_TOPICS_EN = [
  { label: 'Book Appointment', prompt: 'How do I book a consultation appointment with PLC?' },
  { label: 'Property / Civil', prompt: 'I need senior counsel guidance on a property / civil dispute in Sialkot/Punjab. What is the procedure and required documents?' },
  { label: 'Family / Khula', prompt: 'Explain the procedure and required documents for khula, maintenance, or child custody before the Family Court in Punjab.' },
  { label: 'Bail / FIR', prompt: 'Outline the legal steps and documents needed for pre-arrest or post-arrest bail and FIR matters in Pakistan.' },
  { label: 'Overseas Property', prompt: 'I am an overseas Pakistani facing a property issue in Punjab. How can PLC assist remotely?' },
];

const QUICK_TOPICS_UR = [
  { label: 'مشاورت بک کریں', prompt: 'میں پاکستان لائرز کمپنی سیالکوٹ سے مشاورت کیسے بک کرواؤں؟' },
  { label: 'جائیداد کا تنازعہ', prompt: 'پنجاب میں جائیداد یا زمین کے تنازعہ کا قانونی طریقہ کار اور ضروری کاغذات کیا ہیں؟' },
  { label: 'فیملی / خلع', prompt: 'فیملی کورٹ پنجاب میں خلع، نان نفقہ یا بچوں کی حوالگی کا طریقہ کار کیا ہے؟' },
  { label: 'ضمانت / FIR', prompt: 'FIR یا قبل از گرفتاری / بعد از گرفتاری ضمانت میں کون سے اقدامات اور دستاویزات درکار ہیں؟' },
  { label: 'اوورسیز جائیداد', prompt: 'بیرون ملک مقیم پاکستانیوں کے جائیداد کے مسائل میں PLC کس طرح مدد کر سکتی ہے؟' },
];

export const FloatingConcierge: React.FC = () => {
  const { state, siteLang, submitEnquiry, navigate } = usePlc();
  const isUr = siteLang === 'ur';

  const whatsappRaw = state.settings.officialWhatsapp || OFFICIAL_WHATSAPP_DISPLAY;
  const whatsappDigits = whatsappRaw.replace(/[^\d]/g, '') || OFFICIAL_WHATSAPP_DIGITS;
  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    isUr
      ? 'السلام علیکم، مجھے پاکستان لائرز کمپنی (PLC) سے قانونی مشاورت درکار ہے۔'
      : 'Assalam-o-Alaikum, I would like to book a legal consultation with Pakistan Lawyers Company (PLC).'
  )}`;

  const [chatOpen, setChatOpen] = useState(false);
  const [mode, setMode] = useState<'chat' | 'book'>('chat');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const buildWelcomeMsg = (): ChatMsg => ({
    role: 'assistant',
    text: isUr
      ? 'السلام علیکم! میں **پاکستان لائرز کمپنی (PLC)، سیالکوٹ** کا سینئر قانونی مشیر و بکنگ معاون ہوں۔ آپ اردو، انگریزی یا رومن اردو میں کیس کے طریقہ کار، ضروری کاغذات، وکلاء کی معلومات یا ملاقات بکنگ کے متعلق سوال پوچھ سکتے ہیں۔'
      : 'Assalam-o-Alaikum! I am the **Senior Legal Counsel & Consultation Desk** for **Pakistan Lawyers Company (PLC), Sialkot**. Ask in English, اردو, or Roman Urdu about case strategy, Punjab court procedures, required documents, our advocates, or consultation booking.',
  });

  const [messages, setMessages] = useState<ChatMsg[]>([buildWelcomeMsg()]);

  // Booking form state
  const [bName, setBName] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bCity, setBCity] = useState('Sialkot');
  const [bMatter, setBMatter] = useState('Civil / Property Dispute');
  const [bPref, setBPref] = useState('In-Chamber Consultation (Sialkot)');
  const [bNotes, setBNotes] = useState('');
  const [bErr, setBErr] = useState('');
  const [bookedWaUrl, setBookedWaUrl] = useState('');

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatOpen, mode]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || busy) return;
    setInput('');
    setMode('chat');
    const priorHistory = messages.slice(-8);
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setBusy(true);

    try {
      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'public',
          message: trimmed,
          language: siteLang,
          history: priorHistory,
          chamberContext: {
            whatsapp: whatsappRaw,
            services: state.services.map((s) => s.title).slice(0, 16),
            executives: state.executives
              .filter((e) => e.visible)
              .map((e) => `${e.fullName} — ${e.designation}`),
            blogs: state.blogs
              .filter((b) => b.published)
              .slice(0, 6)
              .map((b) => `${b.title} (${b.category})`),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text:
              data.error ||
              (isUr
                ? `اس وقت AI معاون دستیاب نہیں۔ براہ کرم WhatsApp (${whatsappRaw}) پر رابطہ کریں۔`
                : `AI assistant is currently unavailable. Please message PLC directly on WhatsApp at **${whatsappRaw}**.`),
          },
        ]);
        return;
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: isUr
            ? `نیٹ ورک مسئلہ۔ براہِ کرم WhatsApp (${whatsappRaw}) پر پیغام بھیجیں۔`
            : `Connection issue. Please message PLC directly on WhatsApp at **${whatsappRaw}**.`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBErr('');
    if (bName.trim().length < 2) {
      setBErr(isUr ? 'براہ کرم اپنا پورا نام درج کریں۔' : 'Please enter your full name.');
      return;
    }
    if (bPhone.trim().length < 7) {
      setBErr(isUr ? 'براہ کرم درست فون یا واٹس ایپ نمبر درج کریں۔' : 'Please enter a valid phone / WhatsApp number.');
      return;
    }
    submitEnquiry({
      fullName: bName.trim(),
      phone: bPhone.trim(),
      whatsapp: bPhone.trim(),
      email: '',
      city: bCity.trim() || 'Sialkot',
      matterType: bMatter,
      preference: bPref,
      message: bNotes.trim() || `Consultation booking requested via AI Assistant (${bMatter}).`,
    });

    const waText = `Assalam-o-Alaikum PLC,\nI just requested a consultation booking:\nName: ${bName.trim()}\nPhone: ${bPhone.trim()}\nCity: ${bCity.trim() || 'Sialkot'}\nMatter: ${bMatter}\nMode: ${bPref}\nSummary: ${bNotes.trim() || 'Will share details in consultation.'}`;
    const url = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(waText)}`;
    setBookedWaUrl(url);

    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        text: isUr
          ? `شکریہ **${bName.trim()}**! آپ کی مشاورت کی درخواست (${bMatter}) چیمبر ان باکس میں محفوظ ہو گئی ہے۔ فوری تصدیق کے لیے نیچے WhatsApp (${whatsappRaw}) پر پیغام بھیجیں۔`
          : `Thank you **${bName.trim()}**! Your consultation booking for **${bMatter}** (${bPref}) has been saved to the PLC chamber inbox. For the fastest confirmation, send your summary on WhatsApp (**${whatsappRaw}**).`,
      },
    ]);
    setBName('');
    setBPhone('');
    setBNotes('');
  };

  const quickTopics = isUr ? QUICK_TOPICS_UR : QUICK_TOPICS_EN;

  return (
    <div className="no-print">
      {/* AI Chat & Booking Panel */}
      {chatOpen && (
        <div
          className="fixed bottom-40 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[390px] max-w-[390px] bg-[#FAF9F4] border border-[#064D2C]/30 shadow-2xl shadow-black/35 flex flex-col overflow-hidden"
          style={{ maxHeight: 'min(560px, calc(100vh - 11.25rem))' }}
          dir={isUr ? 'rtl' : 'ltr'}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#064D2C] via-[#085F36] to-[#101411] text-white px-4 py-3 flex items-center justify-between gap-2 border-b border-[#C5A56A]/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#C5A56A]/20 border border-[#C5A56A]/70 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[#C5A56A]" />
              </div>
              <div className="min-w-0">
                <p className={`font-extrabold text-xs tracking-[0.03em] truncate ${isUr ? 'font-urdu text-sm leading-tight' : ''}`}>
                  {isUr ? 'PLC سینئر قانونی مشیر' : 'PLC Senior Legal Counsel'}
                </p>
                <p className="text-[10px] text-[#00E52B] font-semibold truncate">
                  {isUr ? 'آن لائن · اردو / English / Roman Urdu' : 'Sialkot Chambers · EN · اردو · Roman Urdu'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMessages([buildWelcomeMsg()])}
                className="p-1.5 text-white/75 hover:text-white cursor-pointer"
                title={isUr ? 'نئی گفتگو' : 'New consultation chat'}
                aria-label="Start new chat"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="p-1.5 text-white/80 hover:text-white cursor-pointer"
                aria-label="Close AI Assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 bg-[#EDF4EF] border-b border-[#174A32]/15 text-[11px] font-extrabold">
            <button
              type="button"
              onClick={() => setMode('chat')}
              className={`py-2.5 flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                mode === 'chat'
                  ? 'bg-white text-[#064D2C] border-b-2 border-[#064D2C]'
                  : 'text-[#4F6156] hover:text-[#101411]'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              {isUr ? 'قانونی رہنمائی' : 'Ask Lawyer AI'}
            </button>
            <button
              type="button"
              onClick={() => {
                setBookedWaUrl('');
                setMode('book');
              }}
              className={`py-2.5 flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                mode === 'book'
                  ? 'bg-white text-[#064D2C] border-b-2 border-[#C5A56A]'
                  : 'text-[#4F6156] hover:text-[#101411]'
              }`}
            >
              <CalendarCheck2 className="w-3.5 h-3.5 text-[#A88952]" />
              {isUr ? 'مشاورت بک کریں' : 'Book Appointment'}
            </button>
          </div>

          {mode === 'chat' ? (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FAF9F4]">
                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-[#064D2C] text-white font-medium whitespace-pre-wrap'
                          : 'bg-white border border-[#174A32]/15 text-[#18211C] shadow-xs'
                      }`}
                    >
                      {m.role === 'assistant' ? <SafeRichText text={m.text} /> : m.text}
                    </div>
                  </div>
                ))}

                {messages.length === 1 && !busy && (
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {quickTopics.map((topic) => (
                      <button
                        key={topic.label}
                        type="button"
                        onClick={() =>
                          topic.label.includes('Book') || topic.label.includes('ملاقات')
                            ? setMode('book')
                            : sendMessage(topic.prompt)
                        }
                        className="px-2.5 py-1.5 text-[10.5px] font-bold bg-white border border-[#064D2C]/25 text-[#064D2C] hover:bg-[#064D2C] hover:text-white transition-colors cursor-pointer"
                      >
                        {topic.label}
                      </button>
                    ))}
                  </div>
                )}

                {busy && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-[#174A32]/15 px-3.5 py-2 text-xs font-semibold text-[#064D2C]">
                      {isUr ? 'جواب تیار ہو رہا ہے...' : 'Preparing legal guidance...'}
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* Input */}
              <form onSubmit={handleSend} className="p-2.5 bg-white border-t border-[#174A32]/15 flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={isUr ? 'سوال لکھیں (اردو / English)...' : 'Ask in English, Urdu, or Roman Urdu...'}
                  className={`flex-1 min-w-0 px-3 py-2 text-xs bg-[#FAF9F4] border border-[#174A32]/20 focus:border-[#064D2C] outline-none ${
                    isUr ? 'font-urdu text-right' : ''
                  }`}
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  className="p-2.5 bg-[#064D2C] text-white hover:bg-[#08783C] disabled:opacity-50 cursor-pointer shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 bg-[#FAF9F4] text-xs space-y-3">
              {bookedWaUrl ? (
                <div className="bg-white border border-[#08783C]/30 p-5 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-[#08783C] mx-auto" />
                  <h4 className="font-display font-bold text-xl text-[#101411]">
                    {isUr ? 'بکنگ درخواست موصول ہو گئی' : 'Booking Request Saved!'}
                  </h4>
                  <p className="text-[#4F6156] leading-relaxed">
                    {isUr
                      ? 'آپ کی درخواست PLC چیمبر ان باکس میں محفوظ کر لی گئی ہے۔ فوری وقت کی تصدیق کے لیے نیچے WhatsApp بٹن دبائیں۔'
                      : 'Your appointment request is recorded in the PLC chamber inbox. Tap below to confirm your exact time slot on WhatsApp.'}
                  </p>
                  <a
                    href={bookedWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full py-3 bg-[#08783C] text-white font-extrabold hover:bg-[#064D2C]"
                  >
                    <WhatsAppGlyph className="w-4 h-4" />
                    {isUr ? 'WhatsApp پر تصدیق کریں' : 'Confirm Slot on WhatsApp'}
                  </a>
                  <button
                    type="button"
                    onClick={() => setMode('chat')}
                    className="w-full py-2 border border-[#174A32]/20 font-bold text-[#064D2C] cursor-pointer"
                  >
                    {isUr ? 'چیٹ پر واپس جائیں' : 'Back to Assistant Chat'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} className="space-y-3">
                  <p className="text-[11px] text-[#4F6156] leading-relaxed">
                    {isUr
                      ? 'ملاقات کے لیے نیچے تفصیل درج کریں۔ آپ کی درخواست براہِ راست چیمبر کو ملے گی۔'
                      : 'Schedule a confidential consultation with our Sialkot advocates. Requests save directly to the PLC inbox.'}
                  </p>
                  {bErr && <p className="p-2 bg-red-50 border border-red-200 text-red-800 font-semibold">{bErr}</p>}
                  <input
                    required
                    value={bName}
                    onChange={(e) => setBName(e.target.value)}
                    placeholder={isUr ? 'پورا نام *' : 'Full Name *'}
                    className="w-full px-3 py-2 bg-white border border-[#174A32]/25 outline-none focus:border-[#064D2C]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      value={bPhone}
                      onChange={(e) => setBPhone(e.target.value)}
                      placeholder={isUr ? 'فون / واٹس ایپ *' : 'Phone / WhatsApp *'}
                      className="w-full px-3 py-2 bg-white border border-[#174A32]/25 outline-none focus:border-[#064D2C]"
                    />
                    <input
                      value={bCity}
                      onChange={(e) => setBCity(e.target.value)}
                      placeholder={isUr ? 'شہر' : 'City'}
                      className="w-full px-3 py-2 bg-white border border-[#174A32]/25 outline-none focus:border-[#064D2C]"
                    />
                  </div>
                  <select
                    value={bMatter}
                    onChange={(e) => setBMatter(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#174A32]/25 outline-none"
                  >
                    <option>Civil / Property Dispute</option>
                    <option>Family Law / Khula / Custody</option>
                    <option>Criminal Defence / Bail / FIR</option>
                    <option>Legal Notice / Contract Drafting</option>
                    <option>Corporate / Tax Matter</option>
                    <option>High Court Writ Petition</option>
                    <option>General Legal Consultation</option>
                  </select>
                  <select
                    value={bPref}
                    onChange={(e) => setBPref(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#174A32]/25 outline-none"
                  >
                    <option>In-Chamber Consultation (Sialkot)</option>
                    <option>Phone Call Consultation</option>
                    <option>Online Video Consultation</option>
                  </select>
                  <textarea
                    rows={2}
                    value={bNotes}
                    onChange={(e) => setBNotes(e.target.value)}
                    placeholder={isUr ? 'معاملے کا مختصر حال...' : 'Brief summary of your legal matter...'}
                    className="w-full px-3 py-2 bg-white border border-[#174A32]/25 outline-none focus:border-[#064D2C]"
                  />
                  <button
                    type="submit"
                    className="w-full py-3 bg-[#064D2C] text-white font-extrabold hover:bg-[#08783C] transition-colors cursor-pointer"
                  >
                    {isUr ? 'بکنگ درخواست جمع کریں' : 'Confirm Consultation Request'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Quick links footer */}
          <div className="px-3 py-2 bg-[#EDF4EF] border-t border-[#174A32]/12 flex items-center justify-between gap-2 text-[10.5px]">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="font-extrabold text-[#064D2C] hover:underline whitespace-nowrap"
            >
              WhatsApp: {whatsappRaw}
            </a>
            <button
              type="button"
              onClick={() => {
                setChatOpen(false);
                navigate('/contact');
              }}
              className="font-bold text-[#A88952] hover:text-[#064D2C] cursor-pointer whitespace-nowrap"
            >
              {isUr ? 'رابطہ صفحہ' : 'Contact Page'}
            </button>
          </div>

          <p className="px-3 py-1.5 bg-[#101411] text-[9.5px] text-center text-[#BFC8C4]">
            {isUr
              ? 'صرف عمومی رہنمائی — باقاعدہ قانونی مشاورت چیمبر وکیل کی نظرثانی سے مشروط ہے۔'
              : 'General orientation only — formal advice follows advocate review.'}
          </p>
        </div>
      )}

      {/* Organized Floating Right-Side Stack: WhatsApp on TOP, AI Chat Assistant BELOW */}
      <div className="fixed bottom-5 right-4 sm:right-6 z-40 flex flex-col items-end gap-3">
        {/* 1. WhatsApp Floating Button */}
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          aria-label={`Chat on WhatsApp ${whatsappRaw}`}
          title={`WhatsApp: ${whatsappRaw}`}
          className="group flex items-center gap-2.5 rounded-full bg-gradient-to-br from-[#12B85E] to-[#08783C] text-white shadow-xl shadow-[#064D2C]/40 ring-2 ring-[#C5A56A]/65 hover:ring-[#00E52B] hover:scale-[1.04] transition-all duration-200 px-3.5 sm:px-4 h-12 sm:h-[52px]"
        >
          <WhatsAppGlyph className="w-6 h-6 shrink-0" />
          <span className="hidden sm:inline text-xs font-extrabold tracking-[0.03em] whitespace-nowrap">
            WhatsApp
          </span>
        </a>

        {/* 2. AI Chat Assistant Button Directly Below WhatsApp */}
        <button
          type="button"
          onClick={() => setChatOpen((v) => !v)}
          aria-label="Open PLC AI Chat Assistant"
          title={isUr ? 'PLC AI چیٹ معاون' : 'PLC AI Chat Assistant'}
          className="group flex items-center gap-2.5 rounded-full bg-gradient-to-br from-[#101411] via-[#07361F] to-[#064D2C] text-white shadow-xl shadow-black/40 ring-2 ring-[#C5A56A]/70 hover:ring-[#C5A56A] hover:scale-[1.04] transition-all duration-200 px-3.5 sm:px-4 h-12 sm:h-[52px] cursor-pointer"
        >
          {chatOpen ? (
            <X className="w-5 h-5 text-[#C5A56A] shrink-0" />
          ) : (
            <Bot className="w-5 h-5 text-[#C5A56A] shrink-0" />
          )}
          <span className="hidden sm:inline text-xs font-extrabold tracking-[0.03em] whitespace-nowrap">
            {isUr ? 'AI معاون' : 'AI Assistant'}
          </span>
        </button>
      </div>
    </div>
  );
};
