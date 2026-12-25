import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, MapPin, Phone, MessageSquare } from 'lucide-react';
import { PlcLogo } from '../components/PlcLogo';
import { PublicLayout } from '../components/PublicLayout';
import { usePlc } from '../context/PlcContext';

export const ContactPage: React.FC = () => {
  const { state, submitEnquiry, siteLang } = usePlc();
  const isUr = siteLang === 'ur';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Sialkot');
  const [matterType, setMatterType] = useState('');
  const [preference, setPreference] = useState('In-Chamber Consultation');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submittedNote, setSubmittedNote] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmittedNote(false);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setError('Please provide at least a phone number or email address so our chamber can reach you.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 8) {
      setError('Please share a brief description of your legal matter (at least 8 characters).');
      return;
    }

    submitEnquiry({
      fullName: fullName.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp.trim(),
      email: email.trim(),
      city: city.trim() || 'Sialkot',
      matterType: matterType.trim() || 'General Consultation',
      preference,
      message: message.trim(),
    });

    setFullName('');
    setPhone('');
    setWhatsapp('');
    setEmail('');
    setMatterType('');
    setMessage('');
    setSubmittedNote(true);
  };

  const whatsappDigits = state.settings.officialWhatsapp.replace(/[^\d]/g, '');

  return (
    <PublicLayout transparentHero>
      <section className="bg-[#064D2C] text-white pt-36 pb-20">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 flex flex-col md:flex-row md:items-center gap-8">
          <PlcLogo size={84} logoDataUrl={state.media.logoDataUrl} className="shrink-0" />
          <div>
            <p className="text-xs font-extrabold tracking-[0.16em] text-[#C5A56A] mb-2 uppercase">
              {isUr ? 'رابطہ و مشاورت' : 'Contact & Consultation'}
            </p>
            <h1 className={isUr ? 'font-urdu font-bold text-3xl sm:text-5xl leading-[1.85] text-right' : 'font-display font-bold text-4xl sm:text-5xl leading-[1.08]'}>
              {isUr ? 'پاکستان لائرز کمپنی سے رابطہ کریں' : 'Contact Pakistan Lawyers Company'}
            </h1>
            <p className={`mt-4 text-[15px] leading-relaxed text-[#EDF4EF]/90 max-w-2xl ${isUr ? 'font-urdu text-right text-lg leading-[2.1]' : ''}`}>
              {isUr
                ? 'سیالکوٹ، پنجاب میں قانونی مشاورت کے لیے نیچے دیا گیا فارم پُر کریں یا واٹس ایپ +92 302 6609073 پر براہِ راست رابطہ کریں۔'
                : 'Submit your consultation enquiry for Sialkot, Punjab, or reach our official WhatsApp line directly at +92 302 6609073.'}
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-[#FAF9F4]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-14">
          {/* Chamber Contact Details */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <p className="text-xs font-extrabold tracking-[0.14em] text-[#08783C] mb-3 uppercase">
                {isUr ? 'چیمبر کا مقام' : 'Chamber Location'}
              </p>
              <h2 className="font-display font-bold text-3xl text-[#101411]">Sialkot, Punjab, Pakistan</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4F6156]">
                {isUr
                  ? 'فوری رابطے کے لیے واٹس ایپ پر پیغام بھیجیں یا نیچے دیا گیا مشاورت فارم جمع کروائیں۔'
                  : 'Message us directly on WhatsApp for urgent enquiries or submit the confidential consultation form alongside.'}
              </p>
            </div>

            <div className="space-y-5 pt-6 border-t border-[#174A32]/15 text-sm">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#08783C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#101411]">Chamber Address</p>
                  <p className="text-[#4F6156] mt-0.5">{state.settings.officeAddress}</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-[#08783C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#101411]">Official Phone</p>
                  <p className="text-[#4F6156] mt-0.5 tabular-nums">
                    {state.settings.officialPhone || '[Official phone number pending verification]'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-[#08783C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#101411]">Official Email</p>
                  <p className="text-[#4F6156] mt-0.5">
                    {state.settings.officialEmail || '[Official email address pending verification]'}
                  </p>
                </div>
              </div>
              {whatsappDigits && (
                <div className="flex items-start gap-3.5">
                  <MessageSquare className="w-5 h-5 text-[#08783C] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#101411]">Official WhatsApp</p>
                    <a
                      href={`https://wa.me/${whatsappDigits}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#064D2C] font-semibold hover:underline mt-0.5 inline-block tabular-nums"
                    >
                      {state.settings.officialWhatsapp}
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-[#174A32]/15">
              <p className="text-xs font-semibold tracking-[0.12em] text-[#A88952] mb-3">
                Named Executive Members
              </p>
              <ul className="space-y-2 text-sm text-[#202923]/85">
                {state.executives.filter((e) => e.visible).map((ex) => (
                  <li key={ex.id} className="flex items-baseline justify-between gap-4 border-b border-[#174A32]/10 pb-2">
                    <span className="font-medium">{ex.fullName}</span>
                    <span className="text-[11px] text-[#4F6156] text-right">{ex.designation.split('—')[0].trim()}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Consultation Request Form */}
          <div className="lg:col-span-7 bg-white border border-[#174A32]/15 p-8 sm:p-10">
            <h2 className="font-display text-2xl sm:text-3xl text-[#101411]">
              Request a Legal Consultation
            </h2>
            <p className="mt-2 text-xs text-[#4F6156] leading-relaxed">
              Submitting this form records your enquiry directly in the local PLC Portal Enquiries inbox
              for demonstration. External email/SMTP dispatch requires configuring a mail server.
            </p>

            {submittedNote && (
              <div className="mt-6 p-4 bg-[#EDF4EF] border border-[#08783C]/30 flex items-start gap-3 text-sm text-[#064D2C]">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Enquiry saved to local chamber inbox.</p>
                  <p className="text-xs mt-1 text-[#202923]/80">
                    Authorised staff can review it under <strong>Portal → Enquiries</strong>. Note: no external email or SMS was dispatched because SMTP/messaging services are not connected.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-6 p-3.5 bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <label className="block">
                  <span className="text-xs font-semibold text-[#202923]">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#202923]">Phone Number *</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +92 3XX XXXXXXX"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <label className="block">
                  <span className="text-xs font-semibold text-[#202923]">WhatsApp Number</span>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Optional"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#202923]">Email Address</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <label className="block">
                  <span className="text-xs font-semibold text-[#202923]">City</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#202923]">Legal Matter Type</span>
                  <input
                    type="text"
                    value={matterType}
                    onChange={(e) => setMatterType(e.target.value)}
                    placeholder="Briefly state category"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#202923]">Consultation Preference</span>
                  <select
                    value={preference}
                    onChange={(e) => setPreference(e.target.value)}
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
                  >
                    <option>In-Chamber Consultation</option>
                    <option>Phone Consultation</option>
                    <option>Online Meeting</option>
                    <option>Written Opinion Enquiry</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-[#202923]">Message / Brief Summary *</span>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Do not share highly confidential documents here. Share a concise summary of your consultation request."
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none resize-y"
                />
              </label>

              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#064D2C] text-white text-xs font-bold tracking-[0.04em] hover:bg-[#08783C] transition-colors cursor-pointer"
              >
                Request a Legal Consultation
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
