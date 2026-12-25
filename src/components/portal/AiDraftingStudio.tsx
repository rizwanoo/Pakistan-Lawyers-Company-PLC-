import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  FileText,
  GitCompare,
  Languages,
  MessageSquareText,
  Printer,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { usePlc } from '../../context/PlcContext';
import { exportLegalDocx, printLegalDocument } from '../../lib/exportDocument';
import type { LegalDocumentRecord } from '../../types/plc';
import { SeniorCounselChat } from './SeniorCounselChat';

export const AiDraftingStudio: React.FC = () => {
  const {
    state,
    session,
    permissions,
    aiConfigured,
    refreshHealth,
    saveLegalDocument,
    updateDocumentStatus,
    logAction,
  } = usePlc();

  const [workspaceMode, setWorkspaceMode] = useState<'draft' | 'counsel'>('counsel');
  const [language, setLanguage] = useState<'en' | 'ur'>('en');
  const [documentType, setDocumentType] = useState(state.settings.documentTypes[0] ?? 'Legal Application');
  const [docTitle, setDocTitle] = useState('');
  const [clientId, setClientId] = useState('');
  const [caseId, setCaseId] = useState('');
  const [caseTitle, setCaseTitle] = useState('');
  const [caseNumber, setCaseNumber] = useState('');
  const [courtName, setCourtName] = useState('');
  const [judgeName, setJudgeName] = useState('');
  const [parties, setParties] = useState('');
  const [facts, setFacts] = useState('');
  const [legalGrounds, setLegalGrounds] = useState('');
  const [suppliedLaws, setSuppliedLaws] = useState('');
  const [supportingNotes, setSupportingNotes] = useState('');
  const [instructions, setInstructions] = useState('');
  const [redactPII, setRedactPII] = useState(true);

  // Active editor state
  const [activeDocId, setActiveDocId] = useState<string | undefined>(undefined);
  const [editorText, setEditorText] = useState('');
  const [docStatus, setDocStatus] = useState<LegalDocumentRecord['status']>('Draft');
  const [aiGeneratedFlag, setAiGeneratedFlag] = useState(false);

  // Section regeneration & translation
  const [showTranslateModal, setShowTranslateModal] = useState(false);
  const [translateBusy, setTranslateBusy] = useState(false);
  const [regenInstruction, setRegenInstruction] = useState('');
  const [selectedExcerpt, setSelectedExcerpt] = useState('');
  const [showCompare, setShowCompare] = useState(false);
  const [compareVersionA, setCompareVersionA] = useState<number>(1);
  const [compareVersionB, setCompareVersionB] = useState<number>(1);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error' | 'info'; text: string } | null>(null);

  const activeDoc = useMemo(
    () => (activeDocId ? state.documents.find((d) => d.id === activeDocId) : undefined),
    [activeDocId, state.documents]
  );

  const handleSelectClient = (id: string) => {
    setClientId(id);
    const c = state.clients.find((cl) => cl.id === id);
    if (c) {
      if (!caseTitle) setCaseTitle(c.caseTitle);
      if (!caseNumber) setCaseNumber(c.caseNumber);
      if (!courtName) setCourtName(c.courtName);
      if (!judgeName) setJudgeName(c.judgeName);
      if (!parties) setParties(`Client: ${c.fullName}`);
    }
  };

  const handleSelectCase = (id: string) => {
    setCaseId(id);
    const cs = state.cases.find((item) => item.id === id);
    if (cs) {
      setCaseTitle(cs.caseTitle);
      setCaseNumber(cs.caseNumber);
      setCourtName(cs.courtName);
      setJudgeName(cs.judgeName);
      setParties(`${cs.clientName}\nVersus\n${cs.opposingParty || '[Opposing Party]'}`);
      if (!facts && cs.summary) setFacts(cs.summary);
      if (cs.clientId) setClientId(cs.clientId);
    }
  };

  const handleGenerate = async () => {
    setFeedback(null);
    setBusy(true);
    try {
      const redactNames = [
        state.clients.find((c) => c.id === clientId)?.fullName ?? '',
        state.cases.find((cs) => cs.id === caseId)?.opposingParty ?? '',
      ].filter(Boolean);

      const res = await fetch('/api/ai-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          documentType,
          courtName,
          judgeName,
          caseTitle,
          caseNumber,
          parties,
          facts,
          legalGrounds,
          suppliedLaws,
          supportingNotes,
          instructions,
          redactPII,
          redactNames,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Could not generate legal draft.' });
        if (data.configured === false) await refreshHealth();
        return;
      }
      setEditorText(data.draft);
      setAiGeneratedFlag(true);
      if (!docTitle.trim()) {
        setDocTitle(`${documentType}${caseNumber ? ` — ${caseNumber}` : ''}`);
      }
      setDocStatus('Draft');
      logAction('AI Draft Generated', `Generated ${language.toUpperCase()} ${documentType} working draft (PII redaction: ${redactPII ? 'ON' : 'OFF'}).`);
      setFeedback({
        type: 'ok',
        text: 'AI working draft generated. Carefully review all facts and verify every legal reference before use.',
      });
    } catch {
      setFeedback({ type: 'error', text: 'Network error contacting the drafting service.' });
    } finally {
      setBusy(false);
    }
  };

  const handleSave = (asNewVersion = false) => {
    if (!editorText.trim()) {
      setFeedback({ type: 'error', text: 'Document editor is empty.' });
      return;
    }
    const clientName = state.clients.find((c) => c.id === clientId)?.fullName ?? '';
    const titleFinal = docTitle.trim() || `${documentType} (${language === 'ur' ? 'اردو' : 'English'})`;
    const saved = saveLegalDocument({
      id: activeDocId,
      title: titleFinal,
      clientId: clientId || undefined,
      clientName,
      caseId: caseId || undefined,
      caseNumber: caseNumber.trim(),
      language,
      documentType,
      content: editorText,
      status: docStatus,
      createdBy: session?.fullName ?? 'Advocate',
      aiGenerated: aiGeneratedFlag,
      redactedUsed: redactPII,
      saveAsNewVersion: asNewVersion,
      versionNote: asNewVersion ? 'Manual revision saved as new version' : 'Working draft saved',
    });
    setActiveDocId(saved.id);
    setDocTitle(saved.title);
    setFeedback({
      type: 'ok',
      text: asNewVersion ? `Saved as version v${saved.versionNumber}.` : `Draft saved (v${saved.versionNumber}).`,
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(editorText);
      setFeedback({ type: 'info', text: 'Copied draft text to clipboard.' });
    } catch {
      setFeedback({ type: 'error', text: 'Could not access clipboard.' });
    }
  };

  const handleTranslate = async (direction: 'en-to-ur' | 'ur-to-en') => {
    if (!editorText.trim()) {
      setFeedback({ type: 'error', text: 'Enter or generate text first before translating.' });
      return;
    }
    setTranslateBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/ai-translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: editorText, direction }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Translation failed.' });
        return;
      }
      setEditorText(data.translated);
      setLanguage(direction === 'en-to-ur' ? 'ur' : 'en');
      setShowTranslateModal(false);
      logAction('Legal Translation Completed', `Translated draft (${direction}).`);
      setFeedback({ type: 'ok', text: `Translated successfully to ${direction === 'en-to-ur' ? 'Urdu (RTL)' : 'English (LTR)'}. Review carefully before use.` });
    } catch {
      setFeedback({ type: 'error', text: 'Translation request failed.' });
    } finally {
      setTranslateBusy(false);
    }
  };

  const handleRegenerateSection = async () => {
    if (!selectedExcerpt.trim() || !regenInstruction.trim()) {
      setFeedback({ type: 'error', text: 'Paste or select a section and enter revision instructions.' });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/ai-regenerate-section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedText: selectedExcerpt,
          instruction: regenInstruction,
          language,
          context: editorText.slice(0, 2000),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Section revision failed.' });
        return;
      }
      if (editorText.includes(selectedExcerpt)) {
        setEditorText(editorText.replace(selectedExcerpt, data.revised));
      } else {
        setEditorText(`${editorText}\n\n${data.revised}`);
      }
      setSelectedExcerpt('');
      setRegenInstruction('');
      setFeedback({ type: 'ok', text: 'Selected section revised. Review changes before saving.' });
    } catch {
      setFeedback({ type: 'error', text: 'Network error revising section.' });
    } finally {
      setBusy(false);
    }
  };

  const handleExportDocx = async () => {
    const temp: LegalDocumentRecord = activeDoc
      ? { ...activeDoc, content: editorText, title: docTitle || activeDoc.title, language }
      : {
          id: 'preview',
          title: docTitle || documentType,
          clientName: state.clients.find((c) => c.id === clientId)?.fullName ?? '',
          caseNumber,
          language,
          documentType,
          content: editorText || '[Empty document]',
          status: docStatus,
          versionNumber: 1,
          versions: [],
          createdBy: session?.fullName ?? 'Advocate',
          createdAt: new Date().toISOString(),
          lastModified: new Date().toISOString(),
          aiGenerated: aiGeneratedFlag,
        };
    await exportLegalDocx(temp);
    logAction('Document Downloaded', `Exported Word DOCX: ${temp.title}`);
  };

  const handlePrintPdf = () => {
    const temp: LegalDocumentRecord = activeDoc
      ? { ...activeDoc, content: editorText, title: docTitle || activeDoc.title, language }
      : {
          id: 'preview',
          title: docTitle || documentType,
          clientName: state.clients.find((c) => c.id === clientId)?.fullName ?? '',
          caseNumber,
          language,
          documentType,
          content: editorText || '[Empty document]',
          status: docStatus,
          versionNumber: 1,
          versions: [],
          createdBy: session?.fullName ?? 'Advocate',
          createdAt: new Date().toISOString(),
          lastModified: new Date().toISOString(),
          aiGenerated: aiGeneratedFlag,
        };
    printLegalDocument(temp);
    logAction('Document Downloaded', `Opened PDF print layout: ${temp.title}`);
  };

  const loadExistingDoc = (doc: LegalDocumentRecord) => {
    setActiveDocId(doc.id);
    setDocTitle(doc.title);
    setLanguage(doc.language);
    setDocumentType(doc.documentType);
    setClientId(doc.clientId ?? '');
    setCaseId(doc.caseId ?? '');
    setCaseNumber(doc.caseNumber);
    setEditorText(doc.content);
    setDocStatus(doc.status);
    setAiGeneratedFlag(doc.aiGenerated);
    setCompareVersionA(doc.versions[0]?.version ?? 1);
    setCompareVersionB(doc.versionNumber);
    setFeedback({ type: 'info', text: `Loaded "${doc.title}" (v${doc.versionNumber}).` });
  };

  if (!permissions.canUseAiDrafting) {
    return (
      <div className="bg-white border border-[#174A32]/15 p-10 text-center max-w-xl mx-auto">
        <ShieldCheck className="w-10 h-10 text-[#A88952] mx-auto mb-3" />
        <h2 className="font-display text-2xl text-[#101411]">Restricted Module</h2>
        <p className="mt-2 text-sm text-[#4F6156]">
          AI Legal Drafting is restricted to the Owner, Executive Members, and authorised Advocates.
          Clerk accounts do not have access to this workspace.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header, Workspace Mode & Language Selector */}
      <div className="bg-[#064D2C] text-white p-4 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10.5px] sm:text-[11px] font-semibold tracking-[0.14em] sm:tracking-[0.16em] text-[#C5A56A]">
              PLC AI Senior Legal Counsel &amp; Drafting Suite
            </p>
            <h2 className="font-display text-xl sm:text-3xl mt-1 leading-tight">
              {workspaceMode === 'counsel'
                ? 'Senior Legal Counsel AI — Sialkot Chambers'
                : 'Bilingual Drafting Studio — English & اردو'}
            </h2>
            <p className="text-xs text-[#EDF4EF]/80 mt-1">
              {workspaceMode === 'counsel'
                ? 'Ask case strategy, Punjab court procedure, hearing prep, and client briefing questions in English, اردو, or Roman Urdu.'
                : 'Every generated draft strictly preserves supplied facts, flags unverified legal references, and requires final advocate review before any use.'}
            </p>
          </div>

          <div className="inline-flex items-center bg-[#101411]/60 p-1 border border-[#C5A56A]/35 shrink-0 self-start max-w-full">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 sm:px-5 py-2 text-[11px] sm:text-xs font-bold tracking-[0.04em] sm:tracking-[0.06em] cursor-pointer transition-colors whitespace-nowrap ${
                language === 'en' ? 'bg-[#C5A56A] text-[#101411]' : 'text-white/80 hover:text-white'
              }`}
            >
              ENGLISH (LTR)
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ur')}
              className={`px-3 sm:px-5 py-2 text-xs sm:text-sm font-bold font-urdu cursor-pointer transition-colors whitespace-nowrap ${
                language === 'ur' ? 'bg-[#C5A56A] text-[#101411]' : 'text-white/80 hover:text-white'
              }`}
            >
              اردو (RTL)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-3 border-t border-white/15">
          <button
            type="button"
            onClick={() => setWorkspaceMode('counsel')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold cursor-pointer transition-colors ${
              workspaceMode === 'counsel'
                ? 'bg-white text-[#064D2C]'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <MessageSquareText className="w-4 h-4" />
            Senior Counsel AI Chat
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceMode('draft')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold cursor-pointer transition-colors ${
              workspaceMode === 'draft'
                ? 'bg-white text-[#064D2C]'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Document Drafting Studio
          </button>
        </div>
      </div>

      {workspaceMode === 'counsel' ? (
        <SeniorCounselChat
          selectedCaseId={caseId}
          onCaseChange={handleSelectCase}
          language={language}
          onSendToDraft={(text) => {
            setInstructions(text.slice(0, 1800));
            setEditorText((prev) => (prev.trim() ? `${prev}\n\n---\n${text}` : text));
            setWorkspaceMode('draft');
            setFeedback({
              type: 'ok',
              text: 'Senior Counsel AI notes transferred into the Drafting Studio. Review carefully before finalizing.',
            });
          }}
        />
      ) : (
        <>

      {/* Honest AI Configuration Status */}
      {aiConfigured === false && (
        <div className="p-4 bg-amber-50 border border-amber-300 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>AI provider key not configured:</strong> Set <code>GEMINI_API_KEY</code> in{' '}
            <strong>Settings &gt; Secrets</strong> to activate live AI drafting and translation. The
            manual English/Urdu legal editor, versioning, Word DOCX export, and PDF printing remain
            fully operational.
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 text-xs font-medium border ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : feedback.type === 'ok'
                ? 'bg-[#EDF4EF] border-[#08783C]/30 text-[#064D2C]'
                : 'bg-[#FAF9F4] border-[#174A32]/20 text-[#174A32]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Structured Drafting Intake */}
        <div className="xl:col-span-5 bg-white border border-[#174A32]/15 p-5 space-y-4">
          <h3 className="font-display text-xl text-[#101411] pb-2 border-b border-[#174A32]/12">
            Drafting Parameters
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="font-semibold">Document Type</span>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]"
              >
                {state.settings.documentTypes.map((dt) => (
                  <option key={dt}>{dt}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-semibold">Link Client</span>
              <select
                value={clientId}
                onChange={(e) => handleSelectClient(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]"
              >
                <option value="">Optional — Manual</option>
                {state.clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.fullName}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="font-semibold">Link Case</span>
              <select
                value={caseId}
                onChange={(e) => handleSelectCase(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]"
              >
                <option value="">Optional — Manual</option>
                {state.cases.map((cs) => (
                  <option key={cs.id} value={cs.id}>{cs.caseNumber || cs.caseTitle}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-semibold">Case Number</span>
              <input value={caseNumber} onChange={(e) => setCaseNumber(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-semibold">Case Title</span>
            <input value={caseTitle} onChange={(e) => setCaseTitle(e.target.value)} placeholder="e.g. Petitioner vs. Respondent" className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="font-semibold">Court Name</span>
              <input list="draft-courts" value={courtName} onChange={(e) => setCourtName(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              <datalist id="draft-courts">
                {state.courts.map((c) => <option key={c.id} value={c.courtName} />)}
              </datalist>
            </label>
            <label className="block">
              <span className="font-semibold">Judge Name (if applicable)</span>
              <input list="draft-judges" value={judgeName} onChange={(e) => setJudgeName(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              <datalist id="draft-judges">
                {state.judges.map((j) => <option key={j.id} value={j.judgeName} />)}
              </datalist>
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-semibold">Parties&apos; Information</span>
            <textarea
              rows={2}
              dir={language === 'ur' ? 'rtl' : 'ltr'}
              value={parties}
              onChange={(e) => setParties(e.target.value)}
              placeholder={language === 'ur' ? 'فریقین کی تفصیلات درج کریں...' : 'Petitioner / Plaintiff & Respondent / Defendant...'}
              className={`mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4] ${language === 'ur' ? 'urdu-editor' : ''}`}
            />
          </label>

          <label className="block text-xs">
            <span className="font-semibold">Facts &amp; Background</span>
            <textarea
              rows={4}
              dir={language === 'ur' ? 'rtl' : 'ltr'}
              value={facts}
              onChange={(e) => setFacts(e.target.value)}
              placeholder={language === 'ur' ? 'مصدقہ حقائق درج کریں...' : 'Enter verified chronological facts only...'}
              className={`mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4] ${language === 'ur' ? 'urdu-editor' : ''}`}
            />
          </label>

          <label className="block text-xs">
            <span className="font-semibold">Legal Grounds</span>
            <textarea
              rows={2}
              dir={language === 'ur' ? 'rtl' : 'ltr'}
              value={legalGrounds}
              onChange={(e) => setLegalGrounds(e.target.value)}
              className={`mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4] ${language === 'ur' ? 'urdu-editor' : ''}`}
            />
          </label>

          <label className="block text-xs">
            <span className="font-semibold">Advocate-Supplied Laws / References</span>
            <textarea
              rows={2}
              value={suppliedLaws}
              onChange={(e) => setSuppliedLaws(e.target.value)}
              placeholder="Paste exact verified statutes or citations here. AI will NOT invent missing references."
              className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]"
            />
          </label>

          <label className="block text-xs">
            <span className="font-semibold">Supporting Document Notes / Instructions</span>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Tone, relief sought, verification block requirements..."
              className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]"
            />
          </label>

          <label className="block text-xs">
            <span className="font-semibold">Upload Supporting Text Note (optional .txt)</span>
            <input
              type="file"
              accept=".txt,.md"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const reader = new FileReader();
                reader.onload = () => setSupportingNotes(String(reader.result || '').slice(0, 3000));
                reader.readAsText(f);
              }}
              className="mt-1 block w-full text-[11px] text-[#4F6156]"
            />
          </label>

          {/* Privacy Redaction Safeguard */}
          <label className="flex items-start gap-2.5 p-3 bg-[#EDF4EF] border border-[#174A32]/15 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={redactPII}
              onChange={(e) => setRedactPII(e.target.checked)}
              className="mt-0.5 accent-[#064D2C]"
            />
            <span>
              <strong>Redact client-identifying details before AI submission</strong>
              <span className="block text-[11px] text-[#4F6156] mt-0.5">
                Masks linked party names, emails, CNIC patterns, and phone numbers before sending text server-side to the AI model.
              </span>
            </span>
          </label>

          <button
            type="button"
            disabled={busy}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 bg-[#064D2C] text-white text-xs font-bold tracking-[0.04em] hover:bg-[#08783C] disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#C5A56A]" />
            {busy ? 'Generating Working Draft...' : 'Generate Legal Draft'}
          </button>
        </div>

        {/* Right: Editable Legal Draft Workspace */}
        <div className="xl:col-span-7 space-y-5">
          <div className="bg-white border border-[#174A32]/15 p-5 space-y-4">
            {/* Mandatory Legal Disclaimer Banner */}
            <div className="p-3 bg-[#fdf6e7] border border-[#C5A56A] text-center text-[11px] font-bold tracking-[0.04em] text-[#6d4708]">
              AI-GENERATED WORKING DRAFT — SUBJECT TO ADVOCATE REVIEW AND APPROVAL
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Document title (e.g. Bail Application — Case No.)"
                className="flex-1 px-3 py-2 text-sm font-semibold border border-[#174A32]/25 bg-[#FAF9F4]"
              />
              <select
                value={docStatus}
                onChange={(e) => {
                  const st = e.target.value as LegalDocumentRecord['status'];
                  setDocStatus(st);
                  if (activeDocId) updateDocumentStatus(activeDocId, st);
                }}
                className="px-3 py-2 text-xs font-semibold border border-[#174A32]/25 bg-[#FAF9F4]"
              >
                <option value="Draft">Draft</option>
                <option value="Reviewed">Reviewed</option>
                {permissions.canApproveDocuments && <option value="Approved">Approved</option>}
              </select>
            </div>

            {/* Editor Toolbar */}
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#174A32]/12">
              <button type="button" onClick={() => handleSave(false)} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#064D2C] text-white text-xs font-bold cursor-pointer">
                <Save className="w-3.5 h-3.5" /> Save Draft
              </button>
              <button type="button" onClick={() => handleSave(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#064D2C]/30 text-[#064D2C] text-xs font-semibold cursor-pointer">
                <FileText className="w-3.5 h-3.5" /> Save New Version
              </button>
              <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#174A32]/20 text-xs font-semibold cursor-pointer">
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
              <button type="button" onClick={() => setShowTranslateModal(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#174A32]/20 text-xs font-semibold cursor-pointer">
                <Languages className="w-3.5 h-3.5" /> EN ↔ اردو Translate
              </button>
              <button type="button" onClick={handleExportDocx} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#C5A56A] text-[#101411] text-xs font-bold cursor-pointer">
                <Download className="w-3.5 h-3.5" /> Word (.docx)
              </button>
              <button type="button" onClick={handlePrintPdf} className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#174A32]/20 text-xs font-semibold cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Print / PDF
              </button>
              {activeDoc && activeDoc.versions.length > 1 && (
                <button type="button" onClick={() => setShowCompare((v) => !v)} className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#174A32]/20 text-xs font-semibold cursor-pointer">
                  <GitCompare className="w-3.5 h-3.5" /> Compare Versions
                </button>
              )}
            </div>

            {/* Editable Legal Textarea */}
            <textarea
              value={editorText}
              onChange={(e) => setEditorText(e.target.value)}
              dir={language === 'ur' ? 'rtl' : 'ltr'}
              rows={20}
              placeholder={
                language === 'ur'
                  ? 'یہاں اپنا اردو قانونی مسودہ لکھیں یا بائیں جانب سے AI مسودہ تیار کریں۔ دائیں سے بائیں (RTL) ترتیب فعال ہے۔'
                  : 'Write or edit your legal document manually here, or click "Generate Legal Draft" to produce a structured working draft for advocate review.'
              }
              className={`w-full p-3.5 sm:p-5 min-h-[280px] sm:min-h-[380px] border border-[#174A32]/20 bg-[#FAF9F4] focus:bg-white outline-none text-sm leading-relaxed resize-y ${
                language === 'ur' ? 'urdu-editor text-base' : 'font-serif text-[15px]'
              }`}
            />

            {/* Regenerate Selected Section */}
            <div className="pt-3 border-t border-[#174A32]/12 space-y-2.5 text-xs">
              <p className="font-semibold text-[#174A32] flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" />
                Regenerate Selected Section
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  value={selectedExcerpt}
                  onChange={(e) => setSelectedExcerpt(e.target.value)}
                  placeholder="Paste paragraph/section to revise..."
                  className="px-3 py-2 border border-[#174A32]/20 bg-[#FAF9F4]"
                />
                <input
                  value={regenInstruction}
                  onChange={(e) => setRegenInstruction(e.target.value)}
                  placeholder="How should this section be revised?"
                  className="px-3 py-2 border border-[#174A32]/20 bg-[#FAF9F4]"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleRegenerateSection}
                className="px-4 py-1.5 border border-[#064D2C]/35 text-[#064D2C] font-semibold hover:bg-[#EDF4EF] cursor-pointer"
              >
                Revise Section with AI
              </button>
            </div>
          </div>

          {/* Side-by-Side Version Compare */}
          {showCompare && activeDoc && (
            <div className="bg-white border border-[#174A32]/15 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-display text-lg text-[#101411]">Compare Saved Versions</h4>
                <div className="flex items-center gap-2 text-xs">
                  <select value={compareVersionA} onChange={(e) => setCompareVersionA(Number(e.target.value))} className="px-2 py-1 border border-[#174A32]/25">
                    {activeDoc.versions.map((v) => <option key={v.version} value={v.version}>v{v.version} ({v.savedAt.slice(0, 10)})</option>)}
                  </select>
                  <span>vs</span>
                  <select value={compareVersionB} onChange={(e) => setCompareVersionB(Number(e.target.value))} className="px-2 py-1 border border-[#174A32]/25">
                    {activeDoc.versions.map((v) => <option key={v.version} value={v.version}>v{v.version} ({v.savedAt.slice(0, 10)})</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <pre dir={language === 'ur' ? 'rtl' : 'ltr'} className={`p-3 bg-[#FAF9F4] border border-[#174A32]/12 whitespace-pre-wrap max-h-64 overflow-y-auto ${language === 'ur' ? 'urdu-editor' : ''}`}>
                  {activeDoc.versions.find((v) => v.version === compareVersionA)?.content}
                </pre>
                <pre dir={language === 'ur' ? 'rtl' : 'ltr'} className={`p-3 bg-[#EDF4EF] border border-[#174A32]/12 whitespace-pre-wrap max-h-64 overflow-y-auto ${language === 'ur' ? 'urdu-editor' : ''}`}>
                  {activeDoc.versions.find((v) => v.version === compareVersionB)?.content}
                </pre>
              </div>
            </div>
          )}

          {/* Saved Drafts List */}
          <div className="bg-white border border-[#174A32]/15 p-5">
            <h4 className="font-display text-lg text-[#101411] mb-3">Saved Chamber Drafts</h4>
            {state.documents.length === 0 ? (
              <p className="text-xs text-[#4F6156]">No saved drafts yet. Click &ldquo;Save Draft&rdquo; to store a document with version history.</p>
            ) : (
              <div className="divide-y divide-[#174A32]/10">
                {state.documents.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => loadExistingDoc(d)}
                    className="w-full py-2.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 hover:bg-[#FAF9F4] px-2 cursor-pointer text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#101411] break-words">{d.title}</span>
                      <span className="block sm:inline text-[#4F6156] sm:ml-2">
                        {d.language === 'ur' ? 'اردو' : 'EN'} · {d.documentType} · v{d.versionNumber}
                      </span>
                    </div>
                    <span className="font-semibold text-[#08783C] whitespace-nowrap">{d.status}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Translate Modal */}
      {showTranslateModal && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white border border-[#174A32]/20 p-6 max-w-md w-full space-y-4">
            <h3 className="font-display text-2xl text-[#101411]">Legal Translation</h3>
            <p className="text-xs text-[#4F6156]">
              Translates the current draft using the server-side AI provider while preserving numbering,
              bracketed placeholders, and verification tags.
            </p>
            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                disabled={translateBusy}
                onClick={() => handleTranslate('en-to-ur')}
                className="py-3 px-4 bg-[#064D2C] text-white text-xs font-bold cursor-pointer hover:bg-[#08783C]"
              >
                {translateBusy ? 'Translating...' : 'Translate English → اردو (RTL)'}
              </button>
              <button
                type="button"
                disabled={translateBusy}
                onClick={() => handleTranslate('ur-to-en')}
                className="py-3 px-4 bg-[#C5A56A] text-[#101411] text-xs font-bold cursor-pointer hover:bg-[#d8b97e]"
              >
                {translateBusy ? 'Translating...' : 'Translate اردو → English (LTR)'}
              </button>
              <button
                type="button"
                onClick={() => setShowTranslateModal(false)}
                className="py-2 text-xs text-[#4F6156] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
