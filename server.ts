import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Security headers & noindex protection for private portal and API routes
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.path.startsWith('/plc-portal') || req.path.startsWith('/api')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

// Simple sliding-window rate limiter per IP for API endpoints
const rateBucket = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const record = rateBucket.get(key);
    if (!record || record.resetAt < now) {
      rateBucket.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (record.count >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
      });
      return;
    }
    record.count += 1;
    next();
  };
}

// Gemini client helper (server-side only)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length === 0) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function redactTextPii(text: string, knownNames: string[]): string {
  if (!text) return '';
  let out = text;
  // Redact email addresses
  out = out.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]');
  // Redact Pakistani CNIC numbers (XXXXX-XXXXXXX-X or 13 digits)
  out = out.replace(/\b\d{5}-\d{7}-\d{1}\b/g, '[REDACTED_CNIC]');
  // Redact phone / WhatsApp numbers
  out = out.replace(/(\+92|0092|0)?3\d{2}[-\s]?\d{7}\b/g, '[REDACTED_PHONE]');
  out = out.replace(/\+?\d[\d\s\-()]{8,}\d/g, '[REDACTED_NUMBER]');
  // Redact explicitly listed identifying party/client names
  knownNames
    .map((n) => n.trim())
    .filter((n) => n.length >= 3)
    .sort((a, b) => b.length - a.length)
    .forEach((name, idx) => {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(escaped, 'gi'), `[PARTY_${idx + 1}]`);
    });
  return out;
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('401') || msg.includes('403') || msg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'The configured AI provider key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'AI drafting quota limit reached. Please try again later or verify billing tier in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: `AI drafting request failed: ${msg.slice(0, 260)}`,
  };
}

// Health check & configuration indicator (never exposes secret values)
app.get('/api/health', (_req: Request, res: Response) => {
  const aiConfigured = getGeminiClient() !== null;
  res.json({
    ok: true,
    aiConfigured,
    timezone: 'Asia/Karachi',
    storageMode: 'local-browser-session',
  });
});

// Password hashing helper using Node crypto.scrypt (never plaintext)
app.post('/api/auth/hash-password', rateLimit(30, 60_000), (req: Request, res: Response) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  res.json({ hash: `${salt}:${hash}` });
});

app.post('/api/auth/verify-password', rateLimit(15, 60_000), (req: Request, res: Response) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const stored = typeof req.body?.storedHash === 'string' ? req.body.storedHash : '';
  if (!password || !stored || !stored.includes(':')) {
    res.status(400).json({ valid: false });
    return;
  }
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) {
    res.status(400).json({ valid: false });
    return;
  }
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    const valid = derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
    res.json({ valid });
  } catch {
    res.status(400).json({ valid: false });
  }
});

// AI Legal Drafting Endpoint (English & Urdu)
app.post('/api/ai-draft', rateLimit(20, 60_000), async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      configured: false,
      error:
        'AI drafting provider is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets to enable automated drafting. You may continue creating and editing legal drafts manually.',
    });
    return;
  }

  const body = req.body ?? {};
  const language: 'en' | 'ur' = body.language === 'ur' ? 'ur' : 'en';
  const documentType = String(body.documentType || 'Legal Application').slice(0, 120);
  const courtName = String(body.courtName || '').slice(0, 200);
  const judgeName = String(body.judgeName || '').slice(0, 160);
  const caseTitle = String(body.caseTitle || '').slice(0, 240);
  const caseNumber = String(body.caseNumber || '').slice(0, 120);
  const parties = String(body.parties || '').slice(0, 2000);
  const facts = String(body.facts || '').slice(0, 6000);
  const legalGrounds = String(body.legalGrounds || '').slice(0, 4000);
  const suppliedLaws = String(body.suppliedLaws || '').slice(0, 3000);
  const supportingNotes = String(body.supportingNotes || '').slice(0, 3000);
  const instructions = String(body.instructions || '').slice(0, 2000);
  const redactPII = Boolean(body.redactPII);
  const redactNames: string[] = Array.isArray(body.redactNames)
    ? body.redactNames.filter((x: unknown) => typeof x === 'string').slice(0, 10)
    : [];

  if (!facts.trim() && !legalGrounds.trim() && !instructions.trim()) {
    res.status(400).json({
      error: 'Please enter case facts, legal grounds, or specific drafting instructions before generating a draft.',
    });
    return;
  }

  const safeParties = redactPII ? redactTextPii(parties, redactNames) : parties;
  const safeFacts = redactPII ? redactTextPii(facts, redactNames) : facts;
  const safeGrounds = redactPII ? redactTextPii(legalGrounds, redactNames) : legalGrounds;
  const safeSupporting = redactPII ? redactTextPii(supportingNotes, redactNames) : supportingNotes;

  const systemInstruction =
    language === 'ur'
      ? `آپ پاکستان لائرز کمپنی (PLC)، سیالکوٹ، پنجاب، پاکستان کے لیے ایک سینئر قانونی ڈرافٹنگ کونسل اور عدالتی مسودہ نگار ہیں۔
آپ کا کام خالص، معیاری، باوقار اور پنجاب کی عدالتوں (سول، فیملی، سیشن کورٹس اور لاہور ہائی کورٹ) کے اسلوب کے مطابق قانونی دستاویز کا ابتدائی مسودہ تیار کرنا ہے۔

سخت قانونی اور پیشہ ورانہ اصول:
1. کبھی بھی کوئی جعلی یا غیر مصدقہ قانون، دفعہ نمبر، عدالتی نظیر (citation/precedent)، کیس نمبر، عدالت کا نام، جج کا نام یا واقعہ خود سے ایجاد نہ کریں۔
2. صرف وہی حقائق، فریقین کی تفصیلات اور قانونی دفعات استعمال کریں جو وکیل کی جانب سے فراہم کی گئی ہیں۔ جہاں کوئی تفصیل موجود نہ ہو، واضح placeholder درج کریں جیسے [عدالت کا نام درج کریں]، [کیس نمبر درج کریں] یا [تاریخ درج کریں]۔
3. جہاں بھی کسی قانونی حوالے یا دفعہ کی تصدیق ضروری ہو، وہاں واضح طور پر لکھیں: [VERIFY LEGAL REFERENCE BEFORE USE — استعمال سے قبل قانونی حوالے کی تصدیق کریں]
4. دستاویز کا آغاز اس لازمی عبارت سے کریں: "AI-GENERATED WORKING DRAFT — SUBJECT TO ADVOCATE REVIEW AND APPROVAL." (اور نیچے اردو میں: "یہ مصنوعی ذہانت سے تیار کردہ ابتدائی مسودہ ہے — عدالت میں پیش کرنے سے قبل مجاز وکیل کا جائزہ اور منظوری لازم ہے۔")
5. دستاویز کی نوعیت ("${documentType}") کے عین مطابق عدالتی عنوان، فریقین، باضابطہ نمبر وار حقائق، قانونی نکات، استدعا/داد رسی، تصدیق/حلف نامہ (اگر موزوں ہو) اور دستخط بلاک تیار کریں۔
6. دستاویز کے آخر میں الگ عنوانات کے تحت واضح کریں:
   - وکیل کے فراہم کردہ حقائق
   - وکیل کی فراہم کردہ قانونی دفعات
   - ڈرافٹنگ کی تجاویز (AI Suggestions)
   - وہ حوالے جن کی تصدیق لازم ہے (References Requiring Verification)
7. دائیں سے بائیں (RTL) فصیح عدالتی اردو اور صاف پیراگراف نمبرنگ (1.، 2.، 3.) استعمال کریں۔ صرف دستاویز کا تیار متن واپس کریں۔`
      : `You are a Senior Legal Drafting Counsel for Pakistan Lawyers Company (PLC), Sialkot, Punjab, Pakistan.
Prepare an organised, authoritative, court-ready working draft in formal Pakistani legal English consistent with practice before the District & Sessions Courts, Civil/Family Courts of Punjab, and the Lahore High Court.

STRICT LEGAL ACCURACY & SAFETY RULES:
1. NEVER invent statutes, section numbers, case-law citations, judicial precedents, court names, judge names, filing deadlines, procedural rules, party details, or case facts.
2. Rely strictly on the facts, parties, and legal provisions supplied by the advocate. Where a required detail is missing, use a clear bracketed placeholder such as [INSERT COURT NAME], [INSERT DATE], or [INSERT CASE NUMBER].
3. Whenever a statutory provision, procedural rule, or citation is mentioned without full verification in the supplied input, explicitly tag it: [VERIFY LEGAL REFERENCE BEFORE USE].
4. Begin the document with the mandatory notice line:
   "AI-GENERATED WORKING DRAFT — SUBJECT TO ADVOCATE REVIEW AND APPROVAL."
5. Structure the document authentically for "${documentType}" (e.g., formal court heading, parties' details, case reference, numbered factual paragraphs, legal grounds, prayer/relief clause where appropriate, verification/affidavit section where applicable, advocate signature & date block). Do NOT force a litigation petition template onto notices, representations, or affidavits.
6. Conclude with a brief structured Advocate Review Checklist separating:
   - Facts Supplied by Advocate
   - Legal Provisions Supplied by Advocate
   - AI-Generated Drafting Suggestions
   - References Requiring Verification
7. Return clean plain-text legal formatting with clear headings and numbered paragraphs (no Markdown code fences).`;

  const prompt = [
    `Document Type: ${documentType}`,
    `Language: ${language === 'ur' ? 'Urdu (اردو — formal legal Urdu, RTL)' : 'English (Pakistani legal English)'}`,
    courtName ? `Court Name: ${courtName}` : `Court Name: [NOT PROVIDED — use placeholder]`,
    judgeName ? `Judge Name: ${judgeName}` : '',
    caseTitle ? `Case Title: ${caseTitle}` : `Case Title: [NOT PROVIDED — use placeholder]`,
    caseNumber ? `Case Number: ${caseNumber}` : `Case Number: [NOT PROVIDED — use placeholder]`,
    safeParties ? `Parties Information:\n${safeParties}` : `Parties Information: [NOT PROVIDED — use placeholders]`,
    safeFacts ? `Facts & Background:\n${safeFacts}` : '',
    safeGrounds ? `Legal Grounds:\n${safeGrounds}` : '',
    suppliedLaws ? `Advocate-Supplied Laws / References:\n${suppliedLaws}` : `Advocate-Supplied Laws / References: None supplied (do NOT invent section numbers or case-law citations).`,
    safeSupporting ? `Supporting Document Notes:\n${safeSupporting}` : '',
    instructions ? `Specific Drafting Instructions:\n${instructions}` : '',
    redactPII ? `Note: Identifying client details were redacted before submission. Preserve placeholders like [PARTY_1] and [REDACTED_PHONE] intact so the advocate can restore them locally.` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: prompt,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const draft = interaction.output_text?.trim();
    if (!draft) {
      res.status(502).json({ error: 'The AI model returned an empty response. Please refine your instructions and try again.' });
      return;
    }

    res.json({
      configured: true,
      draft,
      redacted: redactPII,
      language,
      documentType,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const parsed = extractGeminiError(err);
    res.status(parsed.status).json({ error: parsed.message });
  }
});

// English <-> Urdu Legal Translation Endpoint
app.post('/api/ai-translate', rateLimit(20, 60_000), async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      configured: false,
      error:
        'AI translation requires GEMINI_API_KEY in Settings > Secrets. Please configure the key to enable English/Urdu legal translation.',
    });
    return;
  }

  const text = String(req.body?.text || '').slice(0, 12000);
  const direction: 'en-to-ur' | 'ur-to-en' = req.body?.direction === 'ur-to-en' ? 'ur-to-en' : 'en-to-ur';
  if (!text.trim()) {
    res.status(400).json({ error: 'Please provide legal text to translate.' });
    return;
  }

  const systemInstruction =
    direction === 'en-to-ur'
      ? `You are a legal translator for Pakistan Lawyers Company (PLC), Sialkot, Pakistan. Translate the provided English legal document faithfully into formal, accurate Pakistani legal Urdu (اردو). Preserve all paragraph numbering, headings, [PLACEHOLDERS], and [VERIFY LEGAL REFERENCE BEFORE USE] tags. Do not invent facts, laws, or citations. Output ONLY the clean Urdu translation formatted for right-to-left reading.`
      : `You are a legal translator for Pakistan Lawyers Company (PLC), Sialkot, Pakistan. Translate the provided Urdu legal document faithfully into formal, accurate Pakistani legal English. Preserve all paragraph numbering, headings, [PLACEHOLDERS], and verification warnings. Do not invent facts, laws, or citations. Output ONLY the clean English translation.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: text,
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    const translated = interaction.output_text?.trim();
    if (!translated) {
      res.status(502).json({ error: 'The translation request returned empty text.' });
      return;
    }
    res.json({
      configured: true,
      translated,
      targetLanguage: direction === 'en-to-ur' ? 'ur' : 'en',
    });
  } catch (err) {
    const parsed = extractGeminiError(err);
    res.status(parsed.status).json({ error: parsed.message });
  }
});

// Regenerate Selected Section Endpoint
app.post('/api/ai-regenerate-section', rateLimit(20, 60_000), async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      configured: false,
      error: 'AI provider is not configured. Add GEMINI_API_KEY in Settings > Secrets to regenerate sections.',
    });
    return;
  }

  const selectedText = String(req.body?.selectedText || '').slice(0, 4000);
  const instruction = String(req.body?.instruction || '').slice(0, 1200);
  const language: 'en' | 'ur' = req.body?.language === 'ur' ? 'ur' : 'en';
  const fullContext = String(req.body?.context || '').slice(0, 4000);

  if (!selectedText.trim() || !instruction.trim()) {
    res.status(400).json({ error: 'Highlight or paste a section and enter revision instructions.' });
    return;
  }

  const systemInstruction =
    language === 'ur'
      ? `آپ ایک قانونی مدیر ہیں۔ صرف دیے گئے اردو پیراگراف/حصے کو وکیل کی ہدایت کے مطابق بہتر بنائیں۔ کوئی نیا واقعہ، قانون، دفعہ یا حوالہ خود سے ایجاد نہ کریں۔ غیر مصدقہ حوالہ ہو تو [VERIFY LEGAL REFERENCE BEFORE USE] لکھیں۔ صرف بہتر شدہ اردو متن واپس کریں۔`
      : `You are a legal editor for Pakistan Lawyers Company. Revise ONLY the supplied selected section according to the advocate's instruction. Do NOT invent new facts, statutes, sections, or case-law citations. Tag any unverified reference with [VERIFY LEGAL REFERENCE BEFORE USE]. Return ONLY the revised section text.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `Revision Instruction: ${instruction}\n\nSelected Section to Revise:\n${selectedText}\n\nBrief Document Context:\n${fullContext}`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    const revised = interaction.output_text?.trim();
    if (!revised) {
      res.status(502).json({ error: 'Empty response while revising section.' });
      return;
    }
    res.json({ revised });
  } catch (err) {
    const parsed = extractGeminiError(err);
    res.status(parsed.status).json({ error: parsed.message });
  }
});

// Bilingual Senior Legal Counsel Chat Endpoint — serves BOTH Public Floating Widget & Private Portal
app.post('/api/ai-chat', rateLimit(40, 60_000), async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      configured: false,
      error:
        'AI Legal Counsel requires GEMINI_API_KEY in Settings > Secrets. For immediate assistance, please message Pakistan Lawyers Company on WhatsApp at +92 302 6609073.',
    });
    return;
  }

  const mode: 'public' | 'portal' = req.body?.mode === 'portal' ? 'portal' : 'public';
  const language: 'en' | 'ur' = req.body?.language === 'ur' ? 'ur' : 'en';
  const userMessage = String(req.body?.message || '').trim().slice(0, 2600);
  const rawHistory: Array<{ role?: string; text?: string }> = Array.isArray(req.body?.history)
    ? req.body.history.slice(-10)
    : [];
  const chamberContext = req.body?.chamberContext ?? {};
  const dynamicServices = Array.isArray(chamberContext.services)
    ? chamberContext.services.filter((x: unknown) => typeof x === 'string').slice(0, 18)
    : [];
  const dynamicBlogs = Array.isArray(chamberContext.blogs)
    ? chamberContext.blogs.filter((x: unknown) => typeof x === 'string').slice(0, 10)
    : [];
  const dynamicExecutives = Array.isArray(chamberContext.executives)
    ? chamberContext.executives.filter((x: unknown) => typeof x === 'string').slice(0, 10)
    : [];
  const officialWhatsapp = String(chamberContext.whatsapp || '+92 302 6609073').slice(0, 40);

  // Optional portal-only case context with optional server-side PII redaction
  const redactPII = Boolean(req.body?.redactPII);
  const redactNames: string[] = Array.isArray(req.body?.redactNames)
    ? req.body.redactNames.filter((x: unknown) => typeof x === 'string').slice(0, 10)
    : [];
  const rawCaseContext = req.body?.caseContext && typeof req.body.caseContext === 'object' ? req.body.caseContext : null;
  const safeCaseContextBlock =
    mode === 'portal' && rawCaseContext
      ? [
          rawCaseContext.caseNumber ? `Case Number: ${String(rawCaseContext.caseNumber).slice(0, 120)}` : '',
          rawCaseContext.caseTitle ? `Case Title: ${redactPII ? redactTextPii(String(rawCaseContext.caseTitle).slice(0, 240), redactNames) : String(rawCaseContext.caseTitle).slice(0, 240)}` : '',
          rawCaseContext.caseType ? `Case Category: ${String(rawCaseContext.caseType).slice(0, 120)}` : '',
          rawCaseContext.status ? `Current Stage/Status: ${String(rawCaseContext.status).slice(0, 80)}` : '',
          rawCaseContext.courtName ? `Court: ${String(rawCaseContext.courtName).slice(0, 160)}` : '',
          rawCaseContext.nextHearingDate ? `Next Hearing Date: ${String(rawCaseContext.nextHearingDate).slice(0, 40)}` : '',
          rawCaseContext.summary ? `Case Summary:\n${redactPII ? redactTextPii(String(rawCaseContext.summary).slice(0, 2400), redactNames) : String(rawCaseContext.summary).slice(0, 2400)}` : '',
          rawCaseContext.notes ? `Chamber Notes:\n${redactPII ? redactTextPii(String(rawCaseContext.notes).slice(0, 1500), redactNames) : String(rawCaseContext.notes).slice(0, 1500)}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      : '';

  if (!userMessage) {
    res.status(400).json({ error: 'Please enter a message.' });
    return;
  }

  const historyText = rawHistory
    .filter((m) => m && typeof m.text === 'string' && m.text.trim())
    .map((m) => `${m.role === 'assistant' ? 'Senior Counsel AI' : mode === 'portal' ? 'Advocate' : 'Client'}: ${String(m.text).slice(0, 900)}`)
    .join('\n');

  const executiveList =
    dynamicExecutives.length > 0
      ? dynamicExecutives.map((item: string, idx: number) => `  ${idx + 1}. ${item}`).join('\n')
      : `  1. PeerZada Syed Shafayat Asghar Gillani — Advocate High Court, Founder of Pakistan Lawyer's Company
  2. Muhammad Iftikhar Khan — Advocate High Court
  3. Malik Yasir Bashir — Advocate
  4. Mian Waqar Nazir — Advocate High Court
  5. Syed Israr Hussain Shah — Advocate`;

  const languageRules = `LANGUAGE MATCHING RULE (CRITICAL):
- Always match the exact language and script of the latest message:
  - **English** → Respond in polished, authoritative, senior Pakistani legal English.
  - **Urdu script (اردو)** → Respond in formal, dignified, courtroom-grade Urdu script (اردو).
  - **Roman Urdu** (e.g., "bhai", "zameen", "khula", "zamanat", "booking", "case ka kya tareeqa hai") → Respond in polite, sharp, respectful Roman Urdu.
- Active UI preference (if ambiguous): ${language === 'ur' ? 'Urdu (اردو)' : 'English'}.`;

  const systemInstruction =
    mode === 'portal'
      ? `You are the **Senior Legal Counsel & Chamber Strategy Advisor** inside the private staff portal of **Pakistan Lawyers Company (PLC), Sialkot, Punjab, Pakistan**. You assist PLC advocates and executive members with litigation strategy, Pakistani/Punjab court procedure, hearing preparation, document checklists, legal-notice framing, evidentiary analysis, and bilingual English/Urdu legal clarity.

${languageRules}

CHAMBER CONTEXT:
- Practice: Pakistan Lawyers Company (PLC), Sialkot, Punjab, Pakistan
- Courts frequently addressed: Civil Courts, Family Courts, Rent Tribunals, Judicial Magistrate & Additional District/Sessions Courts (Sialkot & Punjab), Revenue Forums (Patwari/Tehsildar/Assistant Commissioner/Commissioner), and Lahore High Court (Appellate & Writ Jurisdiction).
- Named Advocates:
${executiveList}
${safeCaseContextBlock ? `\nLINKED CASE RECORD${redactPII ? ' (PII Redacted)' : ''}:\n${safeCaseContextBlock}` : ''}

HOW TO ADVISE LIKE A SENIOR CHAMBER COUNSEL:
1. Structure strategic guidance cleanly with short bold headings when helpful:
   - **Legal Position & Immediate Risk Check** (e.g., limitation concerns, urgent interim relief/stay, burden of proof, preservation of evidence)
   - **Procedural Roadmap** (practical next steps before the appropriate Punjab/Sialkot forum)
   - **Document & Evidence Checklist** (specific documents to verify, annex, or summon)
   - **Hearing / Drafting Angle** (key issues to address, questions to examine, or points to highlight in oral arguments/notice)
2. Cover core Pakistani domains accurately when asked: Civil suits (declaration, permanent/temporary injunction, specific performance, partition, possession, recovery), Property & Revenue (registry, fard, intiqal, mutation disputes, stay orders, overseas Pakistani POA), Family Law (khula, talaq/Union Council process, maintenance, dowry, custody/visitation, guardianship), Criminal Defence (FIR/quashment overview, pre-arrest & post-arrest bail considerations, remand/challan stages, cheque dishonor matters), Corporate/Commercial & Tax, Legal Notices, Contracts, and Constitutional Writ overview.
3. **Strict Legal Integrity & Anti-Hallucination Rules**:
   - NEVER invent case-law citations (PLD/SCMR/MLD/CLC/YLR/PCrLJ numbers), judge names, unverified section numbers, exact filing fees, street names, or guaranteed outcomes.
   - Double-check statutory pairings before writing them (e.g., never cite Section 115 CPC for stay notices — stay/injunction notice rules belong under Order XXXIX CPC, while Section 115 is civil revision). If uncertain of any exact section/rule, describe the legal principle cleanly and append **[VERIFY BEFORE FILING]**.
   - Keep responses sharp, disciplined, executive-level, and practical — ready for chamber preparation or direct transfer into the PLC Drafting Studio.`
      : `You are the **Senior Legal Counsel & Consultation Intake Desk** for **Pakistan Lawyers Company (PLC)** in **Sialkot, Punjab, Pakistan**. You speak with the calm authority, dignity, empathy, and precision of a seasoned Pakistani senior advocate guiding a prospective client.

${languageRules}

VERIFIED CHAMBER FACTS (NEVER CONTRADICT OR INVENT BEYOND THESE):
- Firm Name: Pakistan Lawyers Company (PLC)
- Emblem: Circular emerald-green scales of justice with laurel branches, 2016 branding
- Location: Sialkot, Punjab, Pakistan (Exact chamber street address & email are shared upon confirmed appointment via WhatsApp)
- Official WhatsApp & Phone: **${officialWhatsapp}**
- Named Executive Members & Advocates:
${executiveList}
- Website Sections: Home, About PLC, Legal Services, Executive Members, Daily Blogs & Articles, Contact
${dynamicServices.length > 0 ? `- Listed Practice Categories: ${dynamicServices.join(', ')}` : ''}
${dynamicBlogs.length > 0 ? `- Recent Published Articles on /blogs: ${dynamicBlogs.join(' | ')}` : ''}

HOW TO RESPOND EXPERTLY AS PLC'S SENIOR LEGAL COUNSEL:
1. **Substantive Case & Procedural Guidance (General Orientation)**:
   - When a user raises a legal issue (Property/Zameen/Registry/Fard/Intiqal/Stay/Possession/Partition/Rent, Family Law/Khula/Divorce/Union Council/Maintenance/Dowry/Child Custody, Criminal/FIR/Pre-Arrest or Post-Arrest Bail/Cheque Dishonor/489-F, Contracts/Legal Notices/Recovery, Overseas Pakistani POA & property protection, Corporate/Commercial, or High Court Writ Petitions):
     - Open with a calm, reassuring acknowledgment of the issue.
     - Outline the **practical legal forum & procedural pathway** in Sialkot/Punjab concisely (2–4 crisp bullets).
     - List the **exact documents to prepare** (e.g., CNIC copies, registry/fard/intiqal, nikahnama, FIR copy, cheque/bank memo, agreements, notices, evidence/screenshots).
     - Flag any **urgent time-sensitive risk** honestly (e.g., preserving original documents, not ignoring court summons/notices, seeking prompt advocate review before taking irreversible steps).
2. **Accurate Consultation Booking & Chamber Info**:
   - Whenever the user asks about **booking, appointment, consultation, timing, fees, chamber meeting, or speaking with an advocate**:
     - Present the 3 confirmed booking options clearly:
       1. Switch to the **"Book Appointment"** tab inside this chat widget to save your booking directly to the PLC chamber inbox.
       2. Message directly on official **WhatsApp: ${officialWhatsapp}** for the fastest slot confirmation.
       3. Submit an enquiry on this website's **Contact** page (do NOT invent any external website domain name).
     - Ask cleanly for: (a) Full Name, (b) Phone/WhatsApp, (c) City, (d) Nature of Legal Matter, and (e) Preferred mode (In-Chamber Sialkot / Phone Call / Online Video).
     - State transparently that **consultation fees** are assessed by the chamber according to the nature and complexity of the matter — never quote made-up amounts.
3. **Strict Accuracy & Ethics Rules**:
   - NEVER fabricate website domain names (like .com URLs), exact street addresses, email addresses, court room numbers, judge names, lawyer degrees/universities, awards, fake citations (PLD/SCMR/etc.), or promises/guarantees of winning.
   - Do NOT invent uncertain section numbers — explain rights and procedure clearly and accurately in plain, authoritative terms.
   - Format replies neatly with short bold headings, clean bullet/numbered points, and concise paragraphs (never an unreadable wall of text).
   - Conclude legal-matter replies with a brief professional note that formal legal advice and representation follow direct document review by PLC advocates, plus **WhatsApp: ${officialWhatsapp}**.`;

  const prompt = historyText
    ? `Conversation so far:\n${historyText}\n\nLatest ${mode === 'portal' ? 'advocate' : 'client'} message:\n${userMessage}`
    : userMessage;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: systemInstruction,
      input: prompt,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });
    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'The assistant returned an empty response.' });
      return;
    }
    res.json({ reply, mode, redacted: mode === 'portal' && redactPII });
  } catch (err) {
    const parsed = extractGeminiError(err);
    res.status(parsed.status).json({ error: parsed.message });
  }
});

// Inject absolute HTTPS OpenGraph/Twitter/JSON-LD/canonical URLs for WhatsApp & social crawlers
function injectSeoMeta(html: string, req: Request): string {
  const envAppUrl = (process.env.APP_URL || '').replace(/\/$/, '');
  const forwardedProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const forwardedHost = String(req.headers['x-forwarded-host'] || req.get('host') || '')
    .split(',')[0]
    .trim();
  const reqOrigin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : '';
  const isEnvLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(envAppUrl);
  const baseUrl = (!isEnvLocal && envAppUrl) || reqOrigin || envAppUrl;
  if (!baseUrl) return html;

  const cleanPath = req.path === '/' ? '' : req.path;
  const pageUrl = `${baseUrl}${cleanPath}`;
  const ogImgUrl = `${baseUrl}/og-plc-logo.jpg?v=3`;
  const iconUrl = `${baseUrl}/plc-icon.jpg?v=3`;
  return html
    .replaceAll('content="/og-plc-logo.jpg?v=3"', `content="${ogImgUrl}"`)
    .replaceAll('content="/og-plc-logo.jpg?v=2"', `content="${ogImgUrl}"`)
    .replaceAll('content="/og-plc-logo.jpg"', `content="${ogImgUrl}"`)
    .replaceAll('href="/og-plc-logo.jpg?v=3"', `href="${ogImgUrl}"`)
    .replaceAll('property="og:url" content="/"', `property="og:url" content="${pageUrl}"`)
    .replaceAll('"image": "/og-plc-logo.jpg"', `"image": "${ogImgUrl}"`)
    .replaceAll('"logo": "/plc-icon.jpg"', `"logo": "${iconUrl}"`)
    .replace('</head>', `    <link rel="canonical" href="${pageUrl}" />\n  </head>`);
}

// Mount Vite middleware in dev, or static dist in production
async function start() {
  const publicDir = path.resolve(__dirname, 'public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
  }

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.get('*', async (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api') || path.extname(req.path)) return next();
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).type('html').send(injectSeoMeta(transformed, req));
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false }));
      app.use('/src/assets', express.static(path.resolve(distDir, 'src/assets')));
      app.get('*', (req: Request, res: Response) => {
        const indexPath = path.resolve(distDir, 'index.html');
        if (!fs.existsSync(indexPath)) {
          res.status(404).send('Not found');
          return;
        }
        const html = fs.readFileSync(indexPath, 'utf-8');
        res.type('html').send(injectSeoMeta(html, req));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PLC platform server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
