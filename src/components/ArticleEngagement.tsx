import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  MessageSquare,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { usePlc } from '../context/PlcContext';
import { OFFICIAL_WHATSAPP_DIGITS, OFFICIAL_WHATSAPP_DISPLAY } from '../data/defaults';
import type { BlogPost } from '../types/plc';
import { containsUrduScript } from './SafeRichText';

interface ArticleEngagementProps {
  post: BlogPost;
}

const COOLDOWN_KEY = 'plc_last_comment_ts';
const COOLDOWN_MS = 15_000;

export const ArticleEngagement: React.FC<ArticleEngagementProps> = ({ post }) => {
  const { state, siteLang, submitBlogComment, submitEnquiry } = usePlc();
  const isUr = siteLang === 'ur';

  const whatsappRaw = state.settings.officialWhatsapp || OFFICIAL_WHATSAPP_DISPLAY;
  const whatsappDigits = whatsappRaw.replace(/[^\d]/g, '') || OFFICIAL_WHATSAPP_DIGITS;

  const [tab, setTab] = useState<'comment' | 'private'>('comment');

  // Public comment state
  const [cName, setCName] = useState('');
  const [cText, setCText] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [cError, setCError] = useState('');
  const [cSuccess, setCSuccess] = useState('');

  // Private inquiry state
  const [iName, setIName] = useState('');
  const [iPhone, setIPhone] = useState('');
  const [iCity, setICity] = useState('Sialkot');
  const [iMessage, setIMessage] = useState('');
  const [iError, setIError] = useState('');
  const [inquiryWaUrl, setInquiryWaUrl] = useState('');

  const approvedComments = useMemo(
    () =>
      state.blogComments
        .filter((c) => c.blogId === post.id && c.status === 'approved')
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [post.id, state.blogComments]
  );

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCError('');
    setCSuccess('');

    // Silent bot trap
    if (honeypot.trim().length > 0) {
      setCSuccess(
        isUr
          ? 'آپ کا سوال موصول ہو گیا ہے اور جائزے کے بعد شائع کیا جائے گا۔'
          : 'Thank you — your question has been submitted for advocate review.'
      );
      setCName('');
      setCText('');
      return;
    }

    if (cName.trim().length < 2) {
      setCError(isUr ? 'براہ کرم اپنا نام درج کریں۔' : 'Please enter your name (at least 2 characters).');
      return;
    }
    if (cText.trim().length < 10) {
      setCError(
        isUr
          ? 'براہ کرم کم از کم 10 حروف پر مشتمل واضح سوال یا تبصرہ لکھیں۔'
          : 'Please write a clear question or comment (at least 10 characters).'
      );
      return;
    }

    try {
      const lastTs = Number(sessionStorage.getItem(COOLDOWN_KEY) || '0');
      const elapsed = Date.now() - lastTs;
      if (elapsed < COOLDOWN_MS) {
        const waitSec = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
        setCError(
          isUr
            ? `براہ کرم اگلا تبصرہ بھیجنے سے پہلے ${waitSec} سیکنڈ انتظار کریں۔`
            : `Please wait ${waitSec} seconds before submitting another comment.`
        );
        return;
      }
      sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }

    submitBlogComment({
      blogId: post.id,
      blogTitle: post.title,
      authorName: cName,
      question: cText,
    });

    setCName('');
    setCText('');
    setCSuccess(
      isUr
        ? 'شکریہ! آپ کا سوال موصول ہو گیا ہے۔ PLC وکیل کے جائزے اور منظوری کے بعد یہ یہاں شائع کیا جائے گا۔'
        : 'Thank you! Your question is queued for advocate moderation and will appear publicly once approved.'
    );
  };

  const handlePrivateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIError('');
    setInquiryWaUrl('');

    if (iName.trim().length < 2) {
      setIError(isUr ? 'براہ کرم اپنا پورا نام درج کریں۔' : 'Please enter your full name.');
      return;
    }
    if (iPhone.trim().length < 7) {
      setIError(isUr ? 'براہ کرم درست فون یا واٹس ایپ نمبر درج کریں۔' : 'Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (iMessage.trim().length < 8) {
      setIError(isUr ? 'براہ کرم اپنا سوال مختصر الفاظ میں بیان کریں۔' : 'Please describe your follow-up question briefly.');
      return;
    }

    submitEnquiry({
      fullName: iName.trim(),
      phone: iPhone.trim(),
      whatsapp: iPhone.trim(),
      email: '',
      city: iCity.trim() || 'Sialkot',
      matterType: 'Article Follow-up Inquiry',
      preference: 'WhatsApp / Chamber Follow-up',
      message: `[Article: ${post.title}]\n${iMessage.trim()}`,
    });

    const waText = `Assalam-o-Alaikum PLC,\nI have a confidential follow-up question about your article "${post.title}":\nName: ${iName.trim()}\nPhone: ${iPhone.trim()}\nCity: ${iCity.trim() || 'Sialkot'}\nQuestion: ${iMessage.trim()}`;
    setInquiryWaUrl(`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(waText)}`);

    setIName('');
    setIPhone('');
    setIMessage('');
  };

  return (
    <section
      className="mt-14 bg-white border border-[#064D2C]/20 shadow-xs"
      dir={isUr ? 'rtl' : 'ltr'}
    >
      {/* Header */}
      <div className="px-6 py-5 bg-[#EDF4EF] border-b border-[#064D2C]/15">
        <p className="text-[11px] font-extrabold tracking-[0.12em] text-[#08783C] uppercase">
          {isUr ? 'مضمون سے متعلق رہنمائی' : 'Reader Q&A & Chamber Follow-up'}
        </p>
        <h2
          className={`mt-1 text-[#101411] font-bold ${
            isUr ? 'font-urdu text-2xl leading-[1.7] text-right' : 'font-display text-2xl sm:text-3xl'
          }`}
        >
          {isUr ? 'اس مضمون پر اپنا سوال پوچھیں' : 'Have a follow-up question on this article?'}
        </h2>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-[#064D2C]/15 text-xs font-extrabold">
        <button
          type="button"
          onClick={() => setTab('comment')}
          className={`py-3.5 px-4 flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            tab === 'comment'
              ? 'bg-white text-[#064D2C] border-b-2 border-[#064D2C]'
              : 'bg-[#FAF9F4] text-[#4F6156] hover:text-[#101411]'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          {isUr
            ? `عوامی تبصرے و سوالات (${approvedComments.length})`
            : `Public Q&A (${approvedComments.length})`}
        </button>
        <button
          type="button"
          onClick={() => setTab('private')}
          className={`py-3.5 px-4 flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            tab === 'private'
              ? 'bg-white text-[#064D2C] border-b-2 border-[#C5A56A]'
              : 'bg-[#FAF9F4] text-[#4F6156] hover:text-[#101411]'
          }`}
        >
          <Lock className="w-4 h-4 text-[#A88952]" />
          {isUr ? 'نجی / خفیہ قانونی استفسار' : 'Private Confidential Inquiry'}
        </button>
      </div>

      <div className="p-6 space-y-6">
        {tab === 'comment' ? (
          <>
            {/* Approved Comments Feed */}
            {approvedComments.length > 0 ? (
              <div className="space-y-4">
                {approvedComments.map((cmt) => {
                  const qIsUr = containsUrduScript(cmt.question);
                  const rIsUr = cmt.advocateReply ? containsUrduScript(cmt.advocateReply) : false;
                  return (
                    <article
                      key={cmt.id}
                      className="p-4 bg-[#FAF9F4] border border-[#064D2C]/12 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#101411]">{cmt.authorName}</span>
                        <span className="text-[11px] text-[#4F6156] tabular-nums">
                          {cmt.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      <p
                        dir={qIsUr ? 'rtl' : 'ltr'}
                        className={`text-sm text-[#18211C] whitespace-pre-wrap leading-relaxed ${
                          qIsUr ? 'font-urdu text-right text-base leading-[2.1]' : ''
                        }`}
                      >
                        {cmt.question}
                      </p>

                      {cmt.advocateReply && (
                        <div className="mt-3 pt-3 border-t border-[#C5A56A]/35 ps-4 border-s-2 border-s-[#064D2C] bg-white p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold mb-1.5">
                            <span className="text-[#064D2C] inline-flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#08783C]" />
                              {cmt.repliedBy || 'PLC Advocate'} — Official Response
                            </span>
                            {cmt.repliedAt && (
                              <span className="text-[#4F6156] tabular-nums">
                                {cmt.repliedAt.slice(0, 10)}
                              </span>
                            )}
                          </div>
                          <p
                            dir={rIsUr ? 'rtl' : 'ltr'}
                            className={`text-sm text-[#18211C] whitespace-pre-wrap leading-relaxed ${
                              rIsUr ? 'font-urdu text-right text-base leading-[2.1]' : ''
                            }`}
                          >
                            {cmt.advocateReply}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className={`text-xs text-[#4F6156] ${isUr ? 'font-urdu text-right text-sm' : ''}`}>
                {isUr
                  ? 'ابھی تک کوئی منظور شدہ سوال موجود نہیں۔ پہلا سوال پوچھیں یا خفیہ معاملے کے لیے نجی استفسار استعمال کریں۔'
                  : 'No published questions yet. Be the first to ask a general question about this article.'}
              </p>
            )}

            {/* Moderated Submission Form */}
            <form
              onSubmit={handleCommentSubmit}
              className="pt-5 border-t border-[#064D2C]/12 space-y-3.5 text-xs"
            >
              <div className="p-3 bg-[#fdf6e7] border border-[#C5A56A]/55 text-[11px] text-[#6d4708] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {isUr
                    ? 'حفاظتی تنبیہ: عوامی تبصرے میں شناختی کارڈ نمبر، کیس نمبر یا خفیہ معلومات درج نہ کریں۔ حساس معاملات کے لیے "نجی / خفیہ قانونی استفسار" ٹیب استعمال کریں۔ تمام تبصرے وکیل کی منظوری کے بعد شائع ہوتے ہیں۔'
                    : 'Privacy Notice: Do not post CNIC numbers, case numbers, phone numbers, or confidential details in public comments. For sensitive matters, switch to Private Confidential Inquiry. All comments are moderated by PLC advocates before publication.'}
                </span>
              </div>

              {cError && (
                <p className="p-2.5 bg-red-50 border border-red-200 text-red-800 font-semibold">
                  {cError}
                </p>
              )}
              {cSuccess && (
                <p className="p-3 bg-[#EDF4EF] border border-[#08783C]/30 text-[#064D2C] font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {cSuccess}
                </p>
              )}

              {/* Hidden anti-spam honeypot field */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                name="website"
              />

              <label className="block">
                <span className="font-bold text-[#101411]">
                  {isUr ? 'آپ کا نام *' : 'Your Name *'}
                </span>
                <input
                  required
                  maxLength={60}
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder={isUr ? 'مثال: احمد رضا' : 'e.g., Muhammad Ali'}
                  className="mt-1 w-full px-3.5 py-2.5 bg-[#FAF9F4] border border-[#174A32]/25 focus:bg-white focus:border-[#064D2C] outline-none"
                />
              </label>

              <label className="block">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#101411]">
                    {isUr ? 'آپ کا سوال یا تبصرہ *' : 'Your Question or Comment *'}
                  </span>
                  <span className="text-[10.5px] text-[#4F6156] tabular-nums">
                    {cText.length}/800
                  </span>
                </div>
                <textarea
                  required
                  rows={3}
                  maxLength={800}
                  value={cText}
                  onChange={(e) => setCText(e.target.value)}
                  placeholder={
                    isUr
                      ? 'مضمون سے متعلق اپنا عمومی قانونی سوال لکھیں...'
                      : 'Ask a general follow-up question about this article...'
                  }
                  className={`mt-1 w-full px-3.5 py-2.5 bg-[#FAF9F4] border border-[#174A32]/25 focus:bg-white focus:border-[#064D2C] outline-none ${
                    isUr ? 'font-urdu text-right text-sm' : ''
                  }`}
                />
              </label>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#064D2C] text-white font-extrabold hover:bg-[#08783C] transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {isUr ? 'سوال جائزے کے لیے بھیجیں' : 'Submit Question for Review'}
              </button>
            </form>
          </>
        ) : inquiryWaUrl ? (
          <div className="bg-[#EDF4EF] border border-[#08783C]/30 p-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-[#08783C] mx-auto" />
            <h3 className="font-display font-bold text-2xl text-[#101411]">
              {isUr ? 'آپ کا خفیہ سوال موصول ہو گیا' : 'Confidential Inquiry Received'}
            </h3>
            <p className="text-xs text-[#4F6156] max-w-md mx-auto leading-relaxed">
              {isUr
                ? 'آپ کا استفسار براہِ راست PLC چیمبر ان باکس میں محفوظ کر لیا گیا ہے (عوامی صفحہ پر ظاہر نہیں ہوگا)۔ فوری رابطے کے لیے نیچے WhatsApp استعمال کریں۔'
                : 'Your follow-up inquiry has been saved privately inside the PLC chamber inbox and will never be posted publicly. Tap below for faster WhatsApp response.'}
            </p>
            <a
              href={inquiryWaUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#08783C] text-white text-xs font-extrabold hover:bg-[#064D2C]"
            >
              {isUr ? `WhatsApp (${whatsappRaw}) پر بھیجیں` : `Send on WhatsApp (${whatsappRaw})`}
            </a>
          </div>
        ) : (
          <form onSubmit={handlePrivateSubmit} className="space-y-3.5 text-xs">
            <p className="text-[11.5px] text-[#4F6156] leading-relaxed">
              {isUr
                ? 'حساس یا ذاتی نوعیت کے قانونی سوالات یہاں بھیجیں۔ یہ پیغام عوامی صفحے پر شائع نہیں ہوگا بلکہ صرف PLC چیمبر ان باکس کو موصول ہوگا۔'
                : 'Submit private case-specific questions directly to the PLC chamber inbox. This inquiry is never displayed publicly on the website.'}
            </p>
            {iError && (
              <p className="p-2.5 bg-red-50 border border-red-200 text-red-800 font-semibold">
                {iError}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={iName}
                onChange={(e) => setIName(e.target.value)}
                placeholder={isUr ? 'پورا نام *' : 'Full Name *'}
                className="px-3.5 py-2.5 bg-[#FAF9F4] border border-[#174A32]/25 focus:bg-white focus:border-[#064D2C] outline-none"
              />
              <input
                required
                value={iPhone}
                onChange={(e) => setIPhone(e.target.value)}
                placeholder={isUr ? 'فون / واٹس ایپ *' : 'Phone / WhatsApp *'}
                className="px-3.5 py-2.5 bg-[#FAF9F4] border border-[#174A32]/25 focus:bg-white focus:border-[#064D2C] outline-none"
              />
              <input
                value={iCity}
                onChange={(e) => setICity(e.target.value)}
                placeholder={isUr ? 'شہر' : 'City'}
                className="px-3.5 py-2.5 bg-[#FAF9F4] border border-[#174A32]/25 focus:bg-white focus:border-[#064D2C] outline-none"
              />
            </div>
            <textarea
              required
              rows={3}
              value={iMessage}
              onChange={(e) => setIMessage(e.target.value)}
              placeholder={
                isUr
                  ? 'اس مضمون کے حوالے سے اپنا خفیہ قانونی سوال درج کریں...'
                  : 'Briefly share your private follow-up question regarding this article...'
              }
              className={`w-full px-3.5 py-2.5 bg-[#FAF9F4] border border-[#174A32]/25 focus:bg-white focus:border-[#064D2C] outline-none ${
                isUr ? 'font-urdu text-right text-sm' : ''
              }`}
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#064D2C] text-white font-extrabold hover:bg-[#08783C] cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-[#C5A56A]" />
              {isUr ? 'خفیہ استفسار چیمبر کو بھیجیں' : 'Send Confidential Inquiry'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
