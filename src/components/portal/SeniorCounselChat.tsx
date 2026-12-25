import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Copy,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { usePlc } from '../../context/PlcContext';
import { SafeRichText } from '../SafeRichText';

interface CounselMessage {
  role: 'user' | 'assistant';
  text: string;
  redacted?: boolean;
}

interface SeniorCounselChatProps {
  selectedCaseId?: string;
  onCaseChange?: (caseId: string) => void;
  language: 'en' | 'ur';
  onSendToDraft: (text: string) => void;
}

const PORTAL_PROMPTS_EN = [
  { label: 'Hearing Prep Checklist', prompt: 'Prepare a senior counsel hearing preparation checklist, immediate risks, and oral argument points for this matter in Punjab courts.' },
  { label: 'Procedural Roadmap', prompt: 'Outline the step-by-step procedural roadmap before the relevant Sialkot / Punjab forum, flagging any points marked [VERIFY BEFORE FILING].' },
  { label: 'Document & Evidence Audit', prompt: 'Provide a strict checklist of documents, certified copies, revenue/court records, and evidentiary items we must verify before filing.' },
  { label: 'Legal Notice Strategy', prompt: 'How should we frame a sharp, dignified pre-litigation legal notice in this matter, including notice demands and preservation warnings?' },
  { label: 'Cross-Examination Points', prompt: 'Suggest structured cross-examination themes and contradiction areas to watch for during witness evidence.' },
  { label: 'Client Briefing (Urdu)', prompt: 'Write a clear, reassuring, formal Urdu briefing explaining the current procedural stage and next steps for our client.' },
];

const PORTAL_PROMPTS_UR = [
  { label: 'سماعت کی تیاری چیک لسٹ', prompt: 'پنجاب کی عدالتوں میں اس معاملے کی سماعت کی تیاری، فوری قانونی خطرات اور زبانی دلائل کے اہم نکات کی چیک لسٹ تیار کریں۔' },
  { label: 'عدالتی طریقہ کار', prompt: 'سیالکوٹ / پنجاب کے متعلقہ فورم کے سامنے مرحلہ وار قانونی طریقہ کار واضح کریں اور تصدیق طلب نکات پر [VERIFY BEFORE FILING] نشان لگائیں۔' },
  { label: 'دستاویزات و شہادت آڈٹ', prompt: 'دائر کرنے سے قبل تصدیق شدہ نقول، ریونیو / عدالتی ریکارڈ اور شہادت کی لازمی دستاویزات کی فہرست فراہم کریں۔' },
  { label: 'قانونی نوٹس حکمتِ عملی', prompt: 'اس معاملے میں مؤثر، باوقار اور مضبوط قانونی نوٹس میں کن نکات، مطالبات اور تحفظاتی تنبیہات کو شامل کرنا چاہیے؟' },
  { label: 'جرح کے اہم نکات', prompt: 'گواہان کی شہادت کے دوران جرح (cross-examination) کے لیے بنیادی موضوعات اور ممکنہ تضادات کی نشان دہی کریں۔' },
  { label: 'مؤکل کے لیے بریفنگ', prompt: 'مؤکل کو موجودہ مرحلے، ضروری کاغذات اور آئندہ اقدامات آسان اور باوقار عدالتی اردو میں سمجھانے کے لیے مختصر بریفنگ لکھیں۔' },
];

export const SeniorCounselChat: React.FC<SeniorCounselChatProps> = ({
  selectedCaseId = '',
  onCaseChange,
  language,
  onSendToDraft,
}) => {
  const { state, aiConfigured, refreshHealth, logAction } = usePlc();
  const isUr = language === 'ur';

  const [caseId, setCaseId] = useState(selectedCaseId);
  const [redactPII, setRedactPII] = useState(true);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    setCaseId(selectedCaseId);
  }, [selectedCaseId]);

  const buildWelcome = (): CounselMessage => ({
    role: 'assistant',
    text: isUr
      ? 'السلام علیکم! میں **پاکستان لائرز کمپنی (PLC)، سیالکوٹ** کا داخلی **سینئر قانونی مشیر (Senior Counsel AI)** ہوں۔ آپ کسی بھی زیرِ سماعت یا نئے کیس کی حکمتِ عملی، پنجاب عدالتی طریقہ کار، شہادت، جرح، یا قانونی نوٹس سے متعلق سوال پوچھ سکتے ہیں۔ نیچے کسی کیس کو لنک کریں یا براہِ راست سوال لکھیں۔'
      : 'Welcome to the **PLC Senior Legal Counsel Desk** (Internal Chambers — Sialkot). Link an active case below (with optional PII redaction) or ask directly about Punjab/Sialkot court procedure, litigation strategy, evidence checklists, hearing prep, or Urdu/English legal framing.',
  });

  const [messages, setMessages] = useState<CounselMessage[]>([buildWelcome()]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const linkedCase = caseId ? state.cases.find((c) => c.id === caseId) : undefined;

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || busy) return;
    setInput('');
    const priorHistory = messages.slice(-8);
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setBusy(true);

    try {
      const redactNames = linkedCase
        ? [linkedCase.clientName, linkedCase.opposingParty].filter(Boolean)
        : [];

      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'portal',
          language,
          message: trimmed,
          history: priorHistory,
          redactPII,
          redactNames,
          caseContext: linkedCase
            ? {
                caseNumber: linkedCase.caseNumber,
                caseTitle: linkedCase.caseTitle,
                caseType: linkedCase.natureOfMatter,
                status: linkedCase.status,
                courtName: linkedCase.courtName,
                nextHearingDate: linkedCase.nextHearingDate,
                summary: linkedCase.summary,
                notes: linkedCase.privateNotes,
              }
            : null,
          chamberContext: {
            executives: state.executives
              .filter((e) => e.visible)
              .map((e) => `${e.fullName} — ${e.designation}`),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: data.error || 'Could not reach Senior Counsel AI.' },
        ]);
        if (data.configured === false) await refreshHealth();
        return;
      }

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.reply, redacted: Boolean(data.redacted) },
      ]);
      logAction(
        'AI Draft Generated',
        `Consulted Senior Counsel AI (${language.toUpperCase()}${linkedCase ? `, case: ${linkedCase.caseNumber || linkedCase.caseTitle}` : ''}).`
      );
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Network error contacting Senior Counsel AI. Please try again.' },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const prompts = isUr ? PORTAL_PROMPTS_UR : PORTAL_PROMPTS_EN;

  return (
    <div className="space-y-5">
      {aiConfigured === false && (
        <div className="p-4 bg-amber-50 border border-amber-300 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>AI provider key not configured:</strong> Add <code>GEMINI_API_KEY</code> in{' '}
            <strong>Settings &gt; Secrets</strong> to activate live Senior Counsel AI responses.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Case Context & Quick Strategy Prompts */}
        <div className="xl:col-span-4 bg-white border border-[#174A32]/15 p-5 space-y-4 text-xs">
          <div className="pb-2 border-b border-[#174A32]/12 flex items-center justify-between">
            <h3 className="font-display text-xl text-[#101411]">Counsel Context</h3>
            <button
              type="button"
              onClick={() => setMessages([buildWelcome()])}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#064D2C] hover:text-[#08783C] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Chat
            </button>
          </div>

          <label className="block">
            <span className="font-semibold text-[#101411]">Link Active Case (optional)</span>
            <select
              value={caseId}
              onChange={(e) => {
                setCaseId(e.target.value);
                onCaseChange?.(e.target.value);
              }}
              className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]"
            >
              <option value="">General Chamber Query (No Case Linked)</option>
              {state.cases.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.caseNumber ? `${cs.caseNumber} — ` : ''}
                  {cs.caseTitle}
                </option>
              ))}
            </select>
          </label>

          {linkedCase && (
            <div className="p-3 bg-[#EDF4EF] border border-[#174A32]/15 space-y-1 text-[11px]">
              <p className="font-bold text-[#064D2C]">{linkedCase.caseTitle}</p>
              <p className="text-[#4F6156]">
                {linkedCase.natureOfMatter} · {linkedCase.status}
              </p>
              {linkedCase.courtName && <p className="text-[#4F6156]">Court: {linkedCase.courtName}</p>}
              {linkedCase.nextHearingDate && (
                <p className="text-[#08783C] font-semibold tabular-nums">
                  Next Hearing: {linkedCase.nextHearingDate}
                </p>
              )}
            </div>
          )}

          <label className="flex items-start gap-2.5 p-3 bg-[#FAF9F4] border border-[#174A32]/15 cursor-pointer">
            <input
              type="checkbox"
              checked={redactPII}
              onChange={(e) => setRedactPII(e.target.checked)}
              className="mt-0.5 accent-[#064D2C]"
            />
            <span>
              <strong className="text-[#101411]">Redact client names, CNIC &amp; phone</strong>
              <span className="block text-[10.5px] text-[#4F6156] mt-0.5">
                Protects sensitive party identifiers server-side before submitting case context.
              </span>
            </span>
          </label>

          <div className="space-y-2 pt-1">
            <p className="font-bold text-[#174A32] uppercase tracking-[0.06em] text-[10.5px]">
              {isUr ? 'فوری مشاورتی سوالات' : 'Quick Counsel Prompts'}
            </p>
            <div className="flex flex-col gap-2">
              {prompts.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={busy}
                  onClick={() => sendMessage(item.prompt)}
                  className={`w-full px-3 py-2.5 border border-[#174A32]/20 bg-[#FAF9F4] hover:border-[#064D2C] hover:bg-[#EDF4EF] text-[#064D2C] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                    isUr ? 'font-urdu text-right text-sm leading-relaxed' : 'text-left'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 bg-[#fdf6e7] border border-[#C5A56A]/60 text-[10.5px] text-[#6d4708] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Verify all statutes, rules, and procedural deadlines marked{' '}
              <strong>[VERIFY BEFORE FILING]</strong> against current Punjab amendments before court use.
            </span>
          </div>
        </div>

        {/* Right: Senior Counsel Conversation Workspace */}
        <div className="xl:col-span-8 bg-white border border-[#174A32]/15 flex flex-col min-h-[420px] sm:min-h-[520px] lg:min-h-[580px] max-h-[75dvh] lg:max-h-[720px]">
          <div className="px-3.5 sm:px-5 py-3 sm:py-3.5 bg-[#101411] text-white border-b border-[#C5A56A]/45 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#C5A56A]/20 border border-[#C5A56A]/70 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[#C5A56A]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold tracking-[0.03em] truncate">
                  {isUr ? 'PLC سینئر قانونی مشیر — اندرونی چیمبر' : 'PLC Senior Legal Counsel — Internal Chambers'}
                </p>
                <p className="text-[10px] text-[#00E52B] font-semibold truncate">
                  {linkedCase
                    ? `Grounded in Case: ${linkedCase.caseNumber || linkedCase.caseTitle}${redactPII ? ' · PII Redacted' : ''}`
                    : 'Sialkot · Punjab Courts · English, اردو & Roman Urdu'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4 bg-[#FAF9F4]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[94%] sm:max-w-[88%] px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-[13px] ${
                    m.role === 'user'
                      ? 'bg-[#064D2C] text-white font-medium whitespace-pre-wrap'
                      : 'bg-white border border-[#174A32]/15 text-[#18211C] shadow-xs'
                  }`}
                >
                  {m.role === 'assistant' ? <SafeRichText text={m.text} /> : m.text}
                </div>
                {m.role === 'assistant' && idx > 0 && (
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] font-semibold text-[#4F6156]">
                    <button
                      type="button"
                      onClick={() => handleCopy(m.text, idx)}
                      className="inline-flex items-center gap-1 hover:text-[#064D2C] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedIdx === idx ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSendToDraft(m.text)}
                      className="inline-flex items-center gap-1 text-[#064D2C] hover:text-[#08783C] cursor-pointer"
                    >
                      Send to Draft Editor
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    {m.redacted && (
                      <span className="text-[10px] text-[#A88952]">PII Redacted</span>
                    )}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#174A32]/15 px-4 py-2.5 text-xs font-semibold text-[#064D2C]">
                  {isUr ? 'سینئر قانونی رائے تیار کی جا رہی ہے...' : 'Analyzing case strategy & procedure...'}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className="p-3.5 bg-white border-t border-[#174A32]/15 flex items-center gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              dir={isUr ? 'rtl' : 'ltr'}
              placeholder={
                isUr
                  ? 'کیس حکمتِ عملی، طریقہ کار یا اردو قانونی سوال لکھیں...'
                  : 'Ask strategy, hearing prep, procedure, or legal drafting question (EN / اردو / Roman Urdu)...'
              }
              className={`flex-1 min-w-0 px-3.5 py-2.5 text-xs sm:text-sm bg-[#FAF9F4] border border-[#174A32]/25 focus:border-[#064D2C] outline-none ${
                isUr ? 'font-urdu text-right' : ''
              }`}
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="px-4 py-2.5 bg-[#064D2C] text-white text-xs font-bold hover:bg-[#08783C] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{isUr ? 'بھیجیں' : 'Consult'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
