import React, { useState } from 'react';
import {
  CheckSquare,
  Copy,
  Download,
  Eye,
  EyeOff,
  Lock,
  MessageSquare,
  Newspaper,
  Pencil,
  Plus,
  Search,
  Shield,
  Square,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePlc } from '../../context/PlcContext';
import { formatPKTDateTime, getTodayPKT } from '../../data/defaults';
import { exportLegalDocx, printLegalDocument } from '../../lib/exportDocument';
import {
  downloadAllDiariesPdf,
  downloadCompleteChamberDossierPdf,
} from '../../lib/exportReportsPdf';
import { compressImageToCloudDataUrl } from '../../lib/imageCompression';
import type { BlogPost, HearingRecord, LegalDocumentRecord, UserRole } from '../../types/plc';
import { MediaImage } from '../MediaImage';
import { PlcLogo } from '../PlcLogo';
import { BlogCommentsAdmin } from './BlogCommentsAdmin';
import { CloudSyncBar } from './CloudSyncBar';

export const HearingsModule: React.FC = () => {
  const { state, saveHearing, deleteHearing } = usePlc();
  const [show, setShow] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [caseNumber, setCaseNumber] = useState('');
  const [caseTitle, setCaseTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [courtName, setCourtName] = useState('');
  const [courtNumber, setCourtNumber] = useState('');
  const [bench, setBench] = useState('');
  const [judgeName, setJudgeName] = useState('');
  const [hearingDate, setHearingDate] = useState(getTodayPKT());
  const [hearingTime, setHearingTime] = useState('09:30');
  const [nextHearingDate, setNextHearingDate] = useState('');
  const [outcome, setOutcome] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<HearingRecord['status']>('Scheduled');

  const openCreate = () => {
    setEditingId(undefined);
    setCaseNumber(''); setCaseTitle(''); setClientName(''); setCourtName(''); setCourtNumber('');
    setBench(''); setJudgeName(''); setHearingDate(getTodayPKT()); setHearingTime('09:30');
    setNextHearingDate(''); setOutcome(''); setNotes(''); setStatus('Scheduled');
    setShow(true);
  };

  const openEdit = (h: HearingRecord) => {
    setEditingId(h.id);
    setCaseNumber(h.caseNumber); setCaseTitle(h.caseTitle); setClientName(h.clientName);
    setCourtName(h.courtName); setCourtNumber(h.courtNumber); setBench(h.bench);
    setJudgeName(h.judgeName); setHearingDate(h.hearingDate); setHearingTime(h.hearingTime);
    setNextHearingDate(h.nextHearingDate); setOutcome(h.outcome); setNotes(h.notes);
    setStatus(h.status);
    setShow(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveHearing({
      id: editingId,
      caseId: '',
      caseNumber,
      caseTitle: caseTitle || 'Untitled Hearing',
      clientName,
      courtName,
      courtNumber,
      bench,
      judgeName,
      hearingDate,
      hearingTime,
      nextHearingDate,
      notes,
      outcome,
      assignedAdvocate: state.executives[0]?.fullName ?? 'PeerZada Syed Shafayat Asghar Gillani',
      status,
    });
    setShow(false);
    setEditingId(undefined);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between bg-white border border-[#174A32]/15 p-4">
        <p className="text-xs text-[#4F6156]">
          Create, read, update, and delete court hearings, presiding judges, court numbers, benches, orders, and next dates.
        </p>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064D2C] text-white text-xs font-bold cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add Court Hearing
        </button>
      </div>

      <div className="bg-white border border-[#174A32]/15 overflow-x-auto">
        {state.hearings.length === 0 ? (
          <div className="py-14 text-center text-sm text-[#4F6156]">No hearing records added yet.</div>
        ) : (
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-[#EDF4EF] text-[#174A32] border-b border-[#174A32]/15">
              <tr>
                <th className="py-3 px-4 font-semibold">Hearing Date</th>
                <th className="py-3 px-4 font-semibold">Case</th>
                <th className="py-3 px-4 font-semibold">Court &amp; Bench</th>
                <th className="py-3 px-4 font-semibold">Judge Name</th>
                <th className="py-3 px-4 font-semibold">Outcome / Next Date</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174A32]/10">
              {state.hearings.map((h) => (
                <tr key={h.id}>
                  <td className="py-3 px-4 tabular-nums">
                    <div className="font-semibold text-[#101411]">{h.hearingDate}</div>
                    <div className="text-[#4F6156]">{h.hearingTime}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#101411]">{h.caseTitle}</div>
                    <div className="text-[#4F6156]">{h.caseNumber} · {h.clientName}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div>{h.courtName || '—'}</div>
                    <div className="text-[#4F6156]">{h.courtNumber} {h.bench}</div>
                  </td>
                  <td className="py-3 px-4">{h.judgeName || 'To be confirmed'}</td>
                  <td className="py-3 px-4">
                    <div>{h.outcome || h.status}</div>
                    {h.nextHearingDate && <div className="text-[#08783C] tabular-nums">Next: {h.nextHearingDate}</div>}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(h)} className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#174A32]/20 text-[#064D2C] font-semibold mr-1.5 cursor-pointer hover:bg-[#EDF4EF]">
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                    <button type="button" onClick={() => deleteHearing(h.id)} className="p-1.5 text-red-700 border border-red-200 hover:bg-red-50 cursor-pointer" aria-label="Delete hearing">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {show && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white border border-[#174A32]/20 p-4 sm:p-6 w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs max-h-[92dvh] overflow-y-auto">
            <h3 className="sm:col-span-2 font-display text-2xl text-[#101411] pb-2 border-b border-[#174A32]/12">
              {editingId ? 'Edit Court Hearing' : 'Schedule Court Hearing'}
            </h3>
            <input required placeholder="Case Title *" value={caseTitle} onChange={(e) => setCaseTitle(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <input placeholder="Case Number" value={caseNumber} onChange={(e) => setCaseNumber(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <input placeholder="Client Name" value={clientName} onChange={(e) => setClientName(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <select value={status} onChange={(e) => setStatus(e.target.value as HearingRecord['status'])} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]">
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
              <option value="Adjourned">Adjourned</option>
              <option value="Order Awaited">Order Awaited</option>
            </select>
            <input type="date" value={hearingDate} onChange={(e) => setHearingDate(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <input type="time" value={hearingTime} onChange={(e) => setHearingTime(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <input placeholder="Court Name" value={courtName} onChange={(e) => setCourtName(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <input placeholder="Court Number" value={courtNumber} onChange={(e) => setCourtNumber(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <input placeholder="Bench" value={bench} onChange={(e) => setBench(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <input placeholder="Confirmed Judge Name" value={judgeName} onChange={(e) => setJudgeName(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <input type="date" placeholder="Next Hearing Date" value={nextHearingDate} onChange={(e) => setNextHearingDate(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <input placeholder="Order / Outcome" value={outcome} onChange={(e) => setOutcome(e.target.value)} className="sm:col-span-2 px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <textarea placeholder="Hearing notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="sm:col-span-2 px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
            <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShow(false)} className="px-4 py-2 text-[#4F6156] cursor-pointer">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-[#064D2C] text-white font-bold cursor-pointer">
                {editingId ? 'Update Hearing' : 'Save Hearing'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const CourtsJudgesModule: React.FC = () => {
  const { state, saveCourt, removeCourt, saveJudge, removeJudge } = usePlc();
  const [editCourtId, setEditCourtId] = useState<string | undefined>(undefined);
  const [cName, setCName] = useState('');
  const [cNum, setCNum] = useState('');
  const [cBench, setCBench] = useState('');
  const [editJudgeId, setEditJudgeId] = useState<string | undefined>(undefined);
  const [jName, setJName] = useState('');
  const [jDesig, setJDesig] = useState('');
  const [jCourt, setJCourt] = useState('');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white border border-[#174A32]/15 p-5 space-y-4">
        <h3 className="font-display text-2xl text-[#101411]">Court Directory</h3>
        <p className="text-xs text-[#4F6156]">Verified courts entered by authorised chamber staff.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Court name" className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          <input value={cNum} onChange={(e) => setCNum(e.target.value)} placeholder="Room No." className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          <input value={cBench} onChange={(e) => setCBench(e.target.value)} placeholder="Bench" className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              if (!cName.trim()) return;
              saveCourt({ id: editCourtId, courtName: cName.trim(), courtNumber: cNum.trim(), bench: cBench.trim(), location: 'Sialkot', notes: '' });
              setEditCourtId(undefined); setCName(''); setCNum(''); setCBench('');
            }}
            className="px-4 py-2 bg-[#064D2C] text-white text-xs font-bold cursor-pointer"
          >
            {editCourtId ? 'Update Court' : '+ Add Court'}
          </button>
          {editCourtId && (
            <button type="button" onClick={() => { setEditCourtId(undefined); setCName(''); setCNum(''); setCBench(''); }} className="px-3 py-2 text-xs text-[#4F6156] cursor-pointer">
              Cancel
            </button>
          )}
        </div>
        <div className="divide-y divide-[#174A32]/10 pt-2">
          {state.courts.length === 0 ? (
            <p className="text-xs text-[#4F6156] py-4">No courts added yet.</p>
          ) : (
            state.courts.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                <div>
                  <div className="font-semibold text-[#101411]">{c.courtName}</div>
                  <div className="text-[#4F6156]">{c.courtNumber || '—'} · {c.bench || 'General'}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setEditCourtId(c.id); setCName(c.courtName); setCNum(c.courtNumber); setCBench(c.bench); }}
                    className="p-1 text-[#064D2C] hover:bg-[#EDF4EF] cursor-pointer"
                    aria-label="Edit court"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => removeCourt(c.id)} className="text-red-700 p-1 cursor-pointer" aria-label="Delete court"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-white border border-[#174A32]/15 p-5 space-y-4">
        <h3 className="font-display text-2xl text-[#101411]">Judge Directory</h3>
        <p className="text-xs text-[#4F6156]">No judicial names are pre-populated. Enter confirmed presiding judges only.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <input value={jName} onChange={(e) => setJName(e.target.value)} placeholder="Judge name" className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          <input value={jDesig} onChange={(e) => setJDesig(e.target.value)} placeholder="Designation" className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          <input value={jCourt} onChange={(e) => setJCourt(e.target.value)} placeholder="Court" className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              if (!jName.trim()) return;
              saveJudge({ id: editJudgeId, judgeName: jName.trim(), designation: jDesig.trim(), courtName: jCourt.trim(), courtNumber: '', bench: '', verifiedDate: getTodayPKT(), notes: '' });
              setEditJudgeId(undefined); setJName(''); setJDesig(''); setJCourt('');
            }}
            className="px-4 py-2 bg-[#064D2C] text-white text-xs font-bold cursor-pointer"
          >
            {editJudgeId ? 'Update Judge' : '+ Add Judge'}
          </button>
          {editJudgeId && (
            <button type="button" onClick={() => { setEditJudgeId(undefined); setJName(''); setJDesig(''); setJCourt(''); }} className="px-3 py-2 text-xs text-[#4F6156] cursor-pointer">
              Cancel
            </button>
          )}
        </div>
        <div className="divide-y divide-[#174A32]/10 pt-2">
          {state.judges.length === 0 ? (
            <p className="text-xs text-[#4F6156] py-4">No judges entered yet.</p>
          ) : (
            state.judges.map((j) => (
              <div key={j.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                <div>
                  <div className="font-semibold text-[#101411]">{j.judgeName}</div>
                  <div className="text-[#4F6156]">{j.designation || '—'} · {j.courtName || '—'}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setEditJudgeId(j.id); setJName(j.judgeName); setJDesig(j.designation); setJCourt(j.courtName); }}
                    className="p-1 text-[#064D2C] hover:bg-[#EDF4EF] cursor-pointer"
                    aria-label="Edit judge"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => removeJudge(j.id)} className="text-red-700 p-1 cursor-pointer" aria-label="Delete judge"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const FollowUpsModule: React.FC = () => {
  const { state, saveFollowUp, toggleFollowUpComplete, deleteFollowUp } = usePlc();
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [dueDate, setDueDate] = useState(getTodayPKT());
  const [priority, setPriority] = useState<'Standard' | 'Urgent'>('Standard');

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#174A32]/15 p-5 space-y-3">
        <p className="text-xs text-[#4F6156]">
          Create, edit, complete, and remove chamber follow-up tasks and deadline reminders.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Follow-up task title" className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Client name" className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          <div className="flex gap-2">
            <select value={priority} onChange={(e) => setPriority(e.target.value as 'Standard' | 'Urgent')} className="px-2 py-2 border border-[#174A32]/25 bg-[#FAF9F4]">
              <option>Standard</option>
              <option>Urgent</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!title.trim()) return;
                saveFollowUp({
                  id: editId,
                  title: title.trim(),
                  clientName: clientName.trim(),
                  caseNumber: '',
                  dueDate,
                  dueTime: '12:00',
                  assignedTo: state.executives[0]?.fullName ?? 'PeerZada Syed Shafayat Asghar Gillani',
                  priority,
                  completed: editId ? Boolean(state.followUps.find((f) => f.id === editId)?.completed) : false,
                  notes: '',
                });
                setEditId(undefined);
                setTitle('');
                setClientName('');
              }}
              className="flex-1 bg-[#064D2C] text-white font-bold cursor-pointer"
            >
              {editId ? 'Update' : 'Add'}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#174A32]/15 divide-y divide-[#174A32]/10">
        {state.followUps.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#4F6156]">No follow-up tasks scheduled.</p>
        ) : (
          state.followUps.map((task) => {
            const overdue = !task.completed && task.dueDate < getTodayPKT();
            return (
              <div key={task.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => toggleFollowUpComplete(task.id)}
                  className="flex items-start gap-3 text-left cursor-pointer"
                >
                  {task.completed ? (
                    <CheckSquare className="w-4 h-4 text-[#08783C] shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-[#4F6156] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className={`font-semibold ${task.completed ? 'line-through text-[#4F6156]' : 'text-[#101411]'}`}>
                      {task.title}
                    </p>
                    <p className="text-[#4F6156] mt-0.5 tabular-nums">
                      {task.clientName || 'General'} · Due {task.dueDate} · {task.priority}
                      {overdue ? ' · OVERDUE' : ''}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(task.id);
                      setTitle(task.title);
                      setClientName(task.clientName);
                      setDueDate(task.dueDate);
                      setPriority(task.priority);
                    }}
                    className="p-1.5 border border-[#174A32]/20 text-[#064D2C] hover:bg-[#EDF4EF] cursor-pointer"
                    aria-label="Edit follow-up"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFollowUp(task.id)}
                    className="p-1.5 border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                    aria-label="Delete follow-up"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const DocumentsLibraryModule: React.FC = () => {
  const { state, permissions, updateDocumentStatus, saveLegalDocument, deleteLegalDocument } = usePlc();
  const [activeDoc, setActiveDoc] = useState<LegalDocumentRecord | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  if (!permissions.canViewConfidentialNotes) {
    return (
      <div className="bg-white border border-[#174A32]/15 p-10 text-center max-w-lg mx-auto">
        <Lock className="w-8 h-8 text-[#A88952] mx-auto mb-3" />
        <h3 className="font-display text-2xl text-[#101411]">Privileged Document Vault</h3>
        <p className="text-xs text-[#4F6156] mt-2">
          Clerk accounts do not have automatic access to privileged legal drafts or documents.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#174A32]/15 overflow-x-auto">
        {state.documents.length === 0 ? (
          <div className="py-14 text-center text-xs text-[#4F6156]">
            No legal drafts stored yet. Create one in the AI Legal Drafting Assistant.
          </div>
        ) : (
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-[#EDF4EF] text-[#174A32] border-b border-[#174A32]/15">
              <tr>
                <th className="py-3 px-4 font-semibold">Document Title</th>
                <th className="py-3 px-4 font-semibold">Client / Case</th>
                <th className="py-3 px-4 font-semibold">Lang &amp; Type</th>
                <th className="py-3 px-4 font-semibold">Version</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions &amp; Exports</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174A32]/10">
              {state.documents.map((doc) => (
                <tr key={doc.id}>
                  <td className="py-3 px-4 font-semibold text-[#101411]">{doc.title}</td>
                  <td className="py-3 px-4">{doc.clientName || '—'} · {doc.caseNumber || '—'}</td>
                  <td className="py-3 px-4">{doc.language === 'ur' ? 'اردو (RTL)' : 'English'} · {doc.documentType}</td>
                  <td className="py-3 px-4 tabular-nums">v{doc.versionNumber}</td>
                  <td className="py-3 px-4">
                    <select
                      value={doc.status}
                      onChange={(e) => updateDocumentStatus(doc.id, e.target.value as 'Draft' | 'Reviewed' | 'Approved')}
                      className="px-2 py-1 border border-[#174A32]/20 bg-[#FAF9F4] text-xs font-semibold"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Reviewed">Reviewed</option>
                      <option value="Approved">Approved</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDoc(doc);
                        setEditTitle(doc.title);
                        setEditContent(doc.content);
                      }}
                      className="text-[#064D2C] font-bold hover:underline cursor-pointer"
                    >
                      View / Edit
                    </button>
                    <button type="button" onClick={() => exportLegalDocx(doc)} className="text-[#064D2C] font-semibold hover:underline cursor-pointer">DOCX</button>
                    <button type="button" onClick={() => printLegalDocument(doc)} className="text-[#A88952] font-semibold hover:underline cursor-pointer">PDF</button>
                    <button
                      type="button"
                      onClick={() => deleteLegalDocument(doc.id)}
                      className="text-red-700 hover:underline font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {activeDoc && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-3xl border border-[#174A32]/20 p-4 sm:p-6 space-y-4 max-h-[92dvh] overflow-y-auto text-xs">
            <h3 className="font-display text-2xl text-[#101411]">Read / Edit Legal Document</h3>
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4] font-semibold"
            />
            <textarea
              rows={14}
              dir={activeDoc.language === 'ur' ? 'rtl' : 'ltr'}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className={`w-full px-3 py-2.5 border border-[#174A32]/25 bg-[#FAF9F4] ${activeDoc.language === 'ur' ? 'urdu-editor' : 'leading-relaxed'}`}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setActiveDoc(null)} className="px-4 py-2 text-[#4F6156] cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  saveLegalDocument({
                    ...activeDoc,
                    title: editTitle.trim() || activeDoc.title,
                    content: editContent,
                    saveAsNewVersion: true,
                    versionNote: 'Updated from Legal Documents library',
                  });
                  setActiveDoc(null);
                }}
                className="px-5 py-2 bg-[#064D2C] text-white font-bold cursor-pointer"
              >
                Save New Version
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const EnquiriesModule: React.FC = () => {
  const { state, updateEnquiryStatus, deleteEnquiry } = usePlc();
  return (
    <div className="bg-white border border-[#174A32]/15 overflow-x-auto">
      {state.enquiries.length === 0 ? (
        <div className="py-14 text-center text-xs text-[#4F6156]">
          No consultation enquiries received from the public Contact page or AI Assistant yet.
        </div>
      ) : (
        <table className="w-full text-left text-xs min-w-[780px]">
          <thead className="bg-[#EDF4EF] text-[#174A32] border-b border-[#174A32]/15">
            <tr>
              <th className="py-3 px-4 font-semibold">Received</th>
              <th className="py-3 px-4 font-semibold">Name &amp; Contact</th>
              <th className="py-3 px-4 font-semibold">Matter &amp; Preference</th>
              <th className="py-3 px-4 font-semibold">Message</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#174A32]/10">
            {state.enquiries.map((eq) => (
              <tr key={eq.id}>
                <td className="py-3 px-4 tabular-nums whitespace-nowrap">{formatPKTDateTime(eq.submittedAt)}</td>
                <td className="py-3 px-4">
                  <div className="font-semibold">{eq.fullName} ({eq.city})</div>
                  <div className="text-[#4F6156]">{eq.phone} {eq.email ? `· ${eq.email}` : ''}</div>
                </td>
                <td className="py-3 px-4">{eq.matterType}<div className="text-[#4F6156]">{eq.preference}</div></td>
                <td className="py-3 px-4 max-w-xs">{eq.message}</td>
                <td className="py-3 px-4">
                  <select
                    value={eq.status}
                    onChange={(e) => updateEnquiryStatus(eq.id, e.target.value as 'New' | 'Reviewed' | 'Scheduled')}
                    className="px-2 py-1 border border-[#174A32]/20 bg-[#FAF9F4]"
                  >
                    <option>New</option>
                    <option>Reviewed</option>
                    <option>Scheduled</option>
                  </select>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => deleteEnquiry(eq.id)}
                    className="p-1.5 border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                    aria-label="Delete enquiry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export const ExecutivesMediaModule: React.FC = () => {
  const { state, permissions, updateMedia, updateExecutive, updateSettings } = usePlc();
  const [msg, setMsg] = useState('');

  const handleUploadBrand = async (
    key: 'logoDataUrl' | 'clientInteractionPhotoUrl' | 'ownerHeroPhotoUrl' | 'ownerGownPhotoUrl' | 'ownerChamberPhotoUrl' | 'ownerPodiumPhotoUrl',
    file?: File
  ) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageToCloudDataUrl(file, key === 'logoDataUrl' ? 600 : 960);
      updateMedia({ [key]: dataUrl });
      setMsg('Authentic photograph saved and live across the public website.');
    } catch {
      setMsg('Could not process that image. Please try a JPEG, PNG, or WebP file.');
    }
  };

  const handleUploadExec = async (id: string, file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageToCloudDataUrl(file, 860);
      updateExecutive(id, { photoDataUrl: dataUrl });
      setMsg('Executive member portrait updated.');
    } catch {
      setMsg('Could not process that image. Please try a JPEG, PNG, or WebP file.');
    }
  };

  const brandSlots: {
    key: 'logoDataUrl' | 'ownerGownPhotoUrl' | 'ownerHeroPhotoUrl' | 'ownerChamberPhotoUrl' | 'ownerPodiumPhotoUrl' | 'clientInteractionPhotoUrl';
    label: string;
    note: string;
  }[] = [
    { key: 'logoDataUrl', label: 'Original PLC Logo', note: 'Circular green scales-of-justice emblem on black.' },
    { key: 'ownerGownPhotoUrl', label: 'PeerZada Syed Shafayat Asghar Gillani — Gown Portrait', note: 'Lahore High Court robe portrait.' },
    { key: 'ownerHeroPhotoUrl', label: 'PeerZada Syed Shafayat Asghar Gillani — Studio Suit', note: 'Formal black suit studio portrait.' },
    { key: 'ownerChamberPhotoUrl', label: 'PeerZada Syed Shafayat Asghar Gillani — Tan Suit', note: 'Full-length chamber portrait.' },
    { key: 'ownerPodiumPhotoUrl', label: 'PeerZada Syed Shafayat Asghar Gillani — Podium Address', note: 'Speaking at microphone.' },
    { key: 'clientInteractionPhotoUrl', label: 'Client Relationship Photograph', note: 'Blue suit advocate with uniformed client (confirm consent).' },
  ];

  return (
    <div className="space-y-6">
      <CloudSyncBar />
      {msg && (
        <div className="p-3 bg-[#EDF4EF] border border-[#08783C]/30 text-xs font-semibold text-[#064D2C]">{msg}</div>
      )}

      {/* Brand Logo & Owner / Client Authentic Photo Slots */}
      <div className="bg-white border border-[#174A32]/15 p-5 space-y-5">
        <div>
          <h3 className="font-display text-2xl text-[#101411]">Original PLC Logo &amp; Authentic Photographs</h3>
          <p className="text-xs text-[#4F6156] mt-1">
            Upload your exact original image files directly here — they immediately replace the vector emblem or monogram frames across the Navbar, Hero, About, Executive Members, Footer, and Portal. No AI replacement faces are ever generated.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {brandSlots.map((slot) => (
            <div key={slot.key} className="border border-[#174A32]/15 p-3.5 space-y-3 bg-[#FAF9F4]">
              <div className="aspect-[4/3] overflow-hidden bg-[#101411] flex items-center justify-center">
                {slot.key === 'logoDataUrl' ? (
                  <PlcLogo size={120} logoDataUrl={state.media.logoDataUrl} />
                ) : (
                  <MediaImage
                    src={state.media[slot.key]}
                    alt={slot.label}
                    className="w-full h-full object-cover object-top"
                    monogram="PLC"
                    fallbackLabel="Awaiting Upload"
                  />
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-[#101411]">{slot.label}</p>
                <p className="text-[11px] text-[#4F6156]">{slot.note}</p>
              </div>
              {permissions.canManageExecutives && (
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#064D2C] text-white text-[11px] font-bold cursor-pointer hover:bg-[#08783C]">
                    <Upload className="w-3 h-3" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadBrand(slot.key, e.target.files?.[0])}
                    />
                  </label>
                  {state.media[slot.key] && (
                    <button
                      type="button"
                      onClick={() => updateMedia({ [slot.key]: undefined })}
                      className="text-[11px] text-red-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-[#202923] pt-2 cursor-pointer">
          <input
            type="checkbox"
            checked={state.settings.consentConfirmedForClientPhoto}
            onChange={(e) => updateSettings({ consentConfirmedForClientPhoto: e.target.checked })}
            className="accent-[#064D2C]"
          />
          Client consent has been confirmed for displaying the client relationship photograph publicly.
        </label>
      </div>

      {/* Individual Executive Member Profiles & Photos (Full CRUD) */}
      <div className="bg-white border border-[#174A32]/15 p-5 space-y-5">
        <ExecutiveCrudRoster />
      </div>
    </div>
  );
};

const ExecutiveCrudRoster: React.FC = () => {
  const { state, permissions, addExecutive, updateExecutive, deleteExecutive } = usePlc();
  const [newName, setNewName] = useState('');
  const [newDesig, setNewDesig] = useState('Advocate');
  const [newBio, setNewBio] = useState('');

  const handleUploadExec = async (id: string, file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageToCloudDataUrl(file, 860);
      updateExecutive(id, { photoDataUrl: dataUrl });
    } catch {
      // ignore invalid file
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-2xl text-[#101411]">Executive Members Roster (Full CRUD)</h3>
      </div>

      {permissions.canManageExecutives && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs bg-[#FAF9F4] p-3.5 border border-[#174A32]/15">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Advocate full name" className="px-3 py-2 border border-[#174A32]/25 bg-white" />
          <input value={newDesig} onChange={(e) => setNewDesig(e.target.value)} placeholder="Designation" className="px-3 py-2 border border-[#174A32]/25 bg-white" />
          <input value={newBio} onChange={(e) => setNewBio(e.target.value)} placeholder="Short bio" className="px-3 py-2 border border-[#174A32]/25 bg-white" />
          <button
            type="button"
            onClick={() => {
              if (!newName.trim()) return;
              addExecutive({
                fullName: newName.trim(),
                designation: newDesig.trim() || 'Advocate',
                shortBio: newBio.trim(),
                verifiedDetails: [],
                displayOrder: state.executives.length + 1,
                visible: true,
              });
              setNewName(''); setNewDesig('Advocate'); setNewBio('');
            }}
            className="bg-[#064D2C] text-white font-bold px-4 py-2 cursor-pointer"
          >
            + Add Member
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {state.executives.map((ex) => (
          <div key={ex.id} className="border border-[#174A32]/15 p-4 space-y-3">
            <div className="aspect-[3/4] max-h-60 w-full overflow-hidden bg-[#101411]">
              <MediaImage
                src={ex.photoDataUrl}
                alt={ex.fullName}
                className="w-full h-full object-cover object-top"
                monogram={ex.fullName.slice(0, 2).toUpperCase()}
                fallbackLabel={ex.fullName}
              />
            </div>
            {permissions.canManageExecutives ? (
              <div className="space-y-2 text-[11px]">
                <input
                  value={ex.fullName}
                  onChange={(e) => updateExecutive(ex.id, { fullName: e.target.value })}
                  className="w-full px-2.5 py-1.5 font-bold border border-[#174A32]/20 bg-[#FAF9F4]"
                />
                <input
                  value={ex.designation}
                  onChange={(e) => updateExecutive(ex.id, { designation: e.target.value })}
                  className="w-full px-2.5 py-1.5 font-semibold text-[#08783C] border border-[#174A32]/20 bg-[#FAF9F4]"
                />
                <textarea
                  rows={2}
                  value={ex.shortBio}
                  onChange={(e) => updateExecutive(ex.id, { shortBio: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-[#174A32]/20 bg-[#FAF9F4]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#064D2C] text-white font-bold cursor-pointer">
                    <Upload className="w-3 h-3" />
                    Portrait
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadExec(ex.id, e.target.files?.[0])} />
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateExecutive(ex.id, { visible: !ex.visible })}
                      className="px-2 py-1 border border-[#174A32]/20 font-semibold cursor-pointer"
                    >
                      {ex.visible ? 'Hide' : 'Show'}
                    </button>
                    {!ex.isFounder && (
                      <button
                        type="button"
                        onClick={() => deleteExecutive(ex.id)}
                        className="p-1.5 border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                        aria-label="Delete member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <p className="font-display text-lg text-[#101411]">{ex.fullName}</p>
                <p className="text-[11px] font-semibold text-[#08783C]">{ex.designation}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ReportsModule: React.FC = () => {
  const { state, permissions } = usePlc();
  if (!permissions.canViewReports) {
    return <p className="text-xs text-[#4F6156] bg-white p-8 border border-[#174A32]/15">Reports are restricted to Advocates, Executive Members, and the Owner.</p>;
  }

  const activeCases = state.cases.filter((c) => !['Completed', 'Closed', 'Archived'].includes(c.status)).length;
  const completedFollowUps = state.followUps.filter((f) => f.completed).length;
  const diaryCount = Object.keys(state.diaryNotes).length;

  return (
    <div className="space-y-6">
      <CloudSyncBar />
      <div className="bg-white border border-[#174A32]/15 p-5 sm:p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl text-[#101411]">Chamber Practice Summary &amp; PDF Downloads</h3>
            <p className="text-xs text-[#4F6156] mt-0.5">
              Live figures computed from stored records. Download branded PDF archives directly for chamber files or printing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadCompleteChamberDossierPdf(state)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#064D2C] text-white text-xs font-bold hover:bg-[#08783C] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download Complete Chamber PDF
            </button>
            <button
              type="button"
              onClick={() => downloadAllDiariesPdf(state)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#C5A56A] text-[#101411] text-xs font-bold hover:bg-[#d6b77b] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download All Diaries PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 border border-[#174A32]/25 text-xs font-semibold hover:bg-[#FAF9F4] cursor-pointer whitespace-nowrap"
            >
              Print Report
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 border-t border-b border-[#174A32]/15 py-6 tabular-nums">
          <div><p className="text-xs text-[#4F6156]">Total Clients</p><p className="font-display text-3xl text-[#064D2C]">{state.clients.length}</p></div>
          <div><p className="text-xs text-[#4F6156]">Active Cases</p><p className="font-display text-3xl text-[#064D2C]">{activeCases}</p></div>
          <div><p className="text-xs text-[#4F6156]">Court Hearings</p><p className="font-display text-3xl text-[#064D2C]">{state.hearings.length}</p></div>
          <div><p className="text-xs text-[#4F6156]">Daily Diaries</p><p className="font-display text-3xl text-[#064D2C]">{diaryCount}</p></div>
          <div><p className="text-xs text-[#4F6156]">Calendar Events</p><p className="font-display text-3xl text-[#064D2C]">{state.calendarEvents.length}</p></div>
          <div><p className="text-xs text-[#4F6156]">Follow-ups Done</p><p className="font-display text-3xl text-[#064D2C]">{completedFollowUps} / {state.followUps.length}</p></div>
        </div>
        <div className="text-xs text-[#4F6156]">
          Saved Legal Drafts: <strong className="text-[#101411]">{state.documents.length}</strong> · Approved:{' '}
          <strong className="text-[#101411]">{state.documents.filter((d) => d.status === 'Approved').length}</strong> ·
          Public Consultation Enquiries: <strong className="text-[#101411]">{state.enquiries.length}</strong> ·
          Courts: <strong className="text-[#101411]">{state.courts.length}</strong> ·
          Judges: <strong className="text-[#101411]">{state.judges.length}</strong>
        </div>
      </div>
    </div>
  );
};

export const UsersAuditModule: React.FC<{ mode: 'users' | 'audit' }> = ({ mode }) => {
  const { state, permissions, addUser, updateUser, deleteUser, toggleUserActive } = usePlc();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('advocate');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  if (mode === 'users' && !permissions.canManageUsers) {
    return <p className="text-xs text-[#4F6156] bg-white p-8 border border-[#174A32]/15">User Management is restricted to Owner / Super Admin.</p>;
  }
  if (mode === 'audit' && !permissions.canViewAuditLogs) {
    return <p className="text-xs text-[#4F6156] bg-white p-8 border border-[#174A32]/15">Audit logs are restricted to Owner / Super Admin.</p>;
  }

  if (mode === 'audit') {
    return (
      <div className="bg-white border border-[#174A32]/15 overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[700px]">
          <thead className="bg-[#EDF4EF] text-[#174A32] border-b border-[#174A32]/15">
            <tr>
              <th className="py-3 px-4 font-semibold">Timestamp (PKT)</th>
              <th className="py-3 px-4 font-semibold">Actor</th>
              <th className="py-3 px-4 font-semibold">Action</th>
              <th className="py-3 px-4 font-semibold">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#174A32]/10">
            {state.auditLogs.map((log) => (
              <tr key={log.id}>
                <td className="py-2.5 px-4 tabular-nums whitespace-nowrap">{formatPKTDateTime(log.timestamp)}</td>
                <td className="py-2.5 px-4 font-medium">{log.actor} ({log.role})</td>
                <td className={`py-2.5 px-4 font-semibold ${log.severity === 'security' ? 'text-amber-800' : 'text-[#064D2C]'}`}>{log.action}</td>
                <td className="py-2.5 px-4 text-[#4F6156]">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await addUser({ fullName: name, email, role, designation: role.toUpperCase(), active: true, mfaEnabled: false }, password);
      setName(''); setEmail(''); setPassword('');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Failed to create user.');
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white border border-[#174A32]/15 p-5 space-y-3 text-xs">
        <h3 className="font-display text-2xl text-[#101411]">Add Chamber User (scrypt-hashed)</h3>
        {err && <p className="text-red-700 font-semibold">{err}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]">
            <option value="owner">Owner / Super Admin</option>
            <option value="advocate">Advocate</option>
            <option value="executive">Executive Member</option>
            <option value="clerk">Clerk / Assistant</option>
          </select>
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (6+ chars)" className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
        </div>
        <button type="submit" className="px-5 py-2 bg-[#064D2C] text-white font-bold cursor-pointer">Create User Account</button>
      </form>

      <div className="bg-white border border-[#174A32]/15 divide-y divide-[#174A32]/10">
        {state.users.length === 0 ? (
          <p className="p-6 text-xs text-[#4F6156]">No stored user accounts yet.</p>
        ) : (
          state.users.map((u) => (
            <div key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={u.fullName}
                  onChange={(e) => updateUser(u.id, { fullName: e.target.value })}
                  className="px-2 py-1 border border-[#174A32]/20 font-semibold bg-[#FAF9F4]"
                />
                <select
                  value={u.role}
                  onChange={(e) => updateUser(u.id, { role: e.target.value as UserRole, designation: e.target.value.toUpperCase() })}
                  className="px-2 py-1 border border-[#174A32]/20 bg-[#FAF9F4]"
                >
                  <option value="owner">owner</option>
                  <option value="advocate">advocate</option>
                  <option value="executive">executive</option>
                  <option value="clerk">clerk</option>
                </select>
                <span className="text-[#4F6156]">{u.email} · {u.active ? 'Active' : 'Revoked'}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleUserActive(u.id)}
                  className="px-3 py-1.5 border border-[#174A32]/25 font-semibold cursor-pointer"
                >
                  {u.active ? 'Revoke' : 'Restore'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteUser(u.id)}
                  className="p-1.5 border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                  aria-label="Delete user"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const SettingsModule: React.FC = () => {
  const {
    state,
    permissions,
    aiConfigured,
    updateSettings,
    addService,
    updateService,
    removeService,
    loadDemoRecords,
    clearPracticeRecords,
    exportEncryptedBackup,
    restoreEncryptedBackup,
  } = usePlc();

  const [newSvcTitle, setNewSvcTitle] = useState('');
  const [backupPass, setBackupPass] = useState('');
  const [backupMsg, setBackupMsg] = useState('');

  if (!permissions.canManageSettings) {
    return <p className="text-xs text-[#4F6156] bg-white p-8 border border-[#174A32]/15">System settings are restricted to Owner / Super Admin.</p>;
  }

  return (
    <div className="space-y-6">
      <CloudSyncBar />
      {/* Chamber Contact Information */}
      <div className="bg-white border border-[#174A32]/15 p-5 space-y-4 text-xs">
        <h3 className="font-display text-2xl text-[#101411]">Verified Chamber Contact Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="font-semibold">Official Phone</span>
            <input value={state.settings.officialPhone} onChange={(e) => updateSettings({ officialPhone: e.target.value })} placeholder="Enter verified phone" className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          </label>
          <label className="block">
            <span className="font-semibold">Official WhatsApp</span>
            <input value={state.settings.officialWhatsapp} onChange={(e) => updateSettings({ officialWhatsapp: e.target.value })} placeholder="Enter verified WhatsApp (+92...)" className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          </label>
          <label className="block">
            <span className="font-semibold">Official Email</span>
            <input value={state.settings.officialEmail} onChange={(e) => updateSettings({ officialEmail: e.target.value })} placeholder="Enter verified email" className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          </label>
          <label className="block">
            <span className="font-semibold">Chamber Address</span>
            <input value={state.settings.officeAddress} onChange={(e) => updateSettings({ officeAddress: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          </label>
        </div>
      </div>

      {/* Configurable Practice Areas */}
      <div className="bg-white border border-[#174A32]/15 p-5 space-y-4 text-xs">
        <h3 className="font-display text-2xl text-[#101411]">Manage Legal Services Directory</h3>
        <div className="flex gap-2">
          <input value={newSvcTitle} onChange={(e) => setNewSvcTitle(e.target.value)} placeholder="Add new practice area..." className="flex-1 px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
          <button
            type="button"
            onClick={() => {
              if (!newSvcTitle.trim()) return;
              addService({ title: newSvcTitle.trim(), summary: 'Chamber-confirmed legal practice area.', assignedAdvocate: '', status: 'confirmed' });
              setNewSvcTitle('');
            }}
            className="px-4 py-2 bg-[#064D2C] text-white font-bold cursor-pointer"
          >
            Add
          </button>
        </div>
        <div className="divide-y divide-[#174A32]/10 max-h-96 overflow-y-auto">
          {state.services.map((s) => (
            <div key={s.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={s.title}
                  onChange={(e) => updateService(s.id, { title: e.target.value })}
                  className="px-2.5 py-1.5 font-semibold text-[#101411] border border-[#174A32]/20 bg-[#FAF9F4]"
                />
                <input
                  value={s.summary}
                  onChange={(e) => updateService(s.id, { summary: e.target.value })}
                  className="px-2.5 py-1.5 text-[11px] text-[#4F6156] border border-[#174A32]/20 bg-[#FAF9F4]"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => updateService(s.id, { status: s.status === 'confirmed' ? 'proposed' : 'confirmed' })}
                  className="px-2.5 py-1.5 border border-[#174A32]/25 font-semibold cursor-pointer whitespace-nowrap"
                >
                  {s.status === 'confirmed' ? 'Confirmed' : 'Proposed'}
                </button>
                <button type="button" onClick={() => removeService(s.id)} className="text-red-700 p-1.5 border border-red-200 hover:bg-red-50 cursor-pointer" aria-label="Delete service"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Integration Status & Encrypted Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="bg-white border border-[#174A32]/15 p-5 space-y-3">
          <h3 className="font-display text-xl text-[#101411] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#08783C]" />
            AES-GCM Encrypted Backup &amp; Restore
          </h3>
          <input
            type="password"
            value={backupPass}
            onChange={(e) => setBackupPass(e.target.value)}
            placeholder="Passphrase (6+ characters)"
            className="w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  await exportEncryptedBackup(backupPass);
                  setBackupMsg('Encrypted backup downloaded.');
                } catch (err) {
                  setBackupMsg(err instanceof Error ? err.message : 'Export failed.');
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064D2C] text-white font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Backup
            </button>
            <label className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#174A32]/25 font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Restore Backup
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const txt = await file.text();
                  const res = await restoreEncryptedBackup(txt, backupPass);
                  setBackupMsg(res.ok ? 'Backup restored successfully.' : res.error || 'Restore failed.');
                }}
              />
            </label>
          </div>
          {backupMsg && <p className="font-semibold text-[#08783C]">{backupMsg}</p>}
        </div>

        <div className="bg-white border border-[#174A32]/15 p-5 space-y-3">
          <h3 className="font-display text-xl text-[#101411]">Database Sync &amp; Chamber Exports</h3>
          <p className="text-[#4F6156]">
            Timezone: <strong>{state.settings.timezone}</strong> · Public Photos &amp; Blogs: <strong>Firebase Cloud Sync</strong> · Daily Diaries &amp; Chamber Records: <strong>Firebase Cloud Sync (Admin Only)</strong>
          </p>
          <p className="text-[#4F6156]">
            AI Drafting API: <strong>{aiConfigured ? 'Configured on Server' : 'GEMINI_API_KEY not set'}</strong> · SMTP / WhatsApp API: <strong>Not connected</strong>
          </p>
          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadCompleteChamberDossierPdf(state)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#064D2C] text-white font-bold hover:bg-[#08783C] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download Complete Chamber PDF
            </button>
            <button type="button" onClick={loadDemoRecords} className="px-4 py-2 bg-[#C5A56A] text-[#101411] font-bold cursor-pointer">
              Load Anonymized Sample Records
            </button>
            <button type="button" onClick={clearPracticeRecords} className="px-4 py-2 border border-red-300 text-red-700 font-semibold cursor-pointer">
              Clear Practice Records
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const BLOG_CATEGORIES = [
  'Legal Update',
  'Court Procedure',
  'Civil & Property Law',
  'Family Law',
  'Criminal Defence',
  'Corporate & Tax',
  'Chamber News',
  'Urdu Column',
];

export const BlogsAdminModule: React.FC = () => {
  const { state, saveBlog, deleteBlog, togglePublishBlog, navigate } = usePlc();
  const [sectionTab, setSectionTab] = useState<'articles' | 'comments'>('articles');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [titleUr, setTitleUr] = useState('');
  const [category, setCategory] = useState('Legal Update');
  const [authorName, setAuthorName] = useState(
    state.executives[0]?.fullName ?? 'PeerZada Syed Shafayat Asghar Gillani'
  );
  const [publishedDate, setPublishedDate] = useState(getTodayPKT());
  const [excerpt, setExcerpt] = useState('');
  const [excerptUr, setExcerptUr] = useState('');
  const [content, setContent] = useState('');
  const [contentUr, setContentUr] = useState('');
  const [coverImageDataUrl, setCoverImageDataUrl] = useState<string | undefined>(undefined);
  const [published, setPublished] = useState(true);
  const [featured, setFeatured] = useState(false);

  // Management filters & UX state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'draft' | 'featured'>('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewPost, setPreviewPost] = useState<Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt'> | null>(null);
  const [previewLang, setPreviewLang] = useState<'en' | 'ur'>('en');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setTitleUr('');
    setCategory('Legal Update');
    setAuthorName(state.executives[0]?.fullName ?? 'PeerZada Syed Shafayat Asghar Gillani');
    setPublishedDate(getTodayPKT());
    setExcerpt('');
    setExcerptUr('');
    setContent('');
    setContentUr('');
    setCoverImageDataUrl(undefined);
    setPublished(true);
    setFeatured(false);
    setErrorMsg('');
  };

  const handleEdit = (post: BlogPost) => {
    setEditingId(post.id);
    setTitle(post.title);
    setTitleUr(post.titleUr);
    setCategory(post.category);
    setAuthorName(post.authorName);
    setPublishedDate(post.publishedDate);
    setExcerpt(post.excerpt);
    setExcerptUr(post.excerptUr);
    setContent(post.content);
    setContentUr(post.contentUr);
    setCoverImageDataUrl(post.coverImageDataUrl);
    setPublished(post.published);
    setFeatured(post.featured);
    setStatusMsg('');
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDuplicate = (post: BlogPost) => {
    saveBlog({
      title: `${post.title} (Copy)`,
      titleUr: post.titleUr ? `${post.titleUr} (کاپی)` : '',
      category: post.category,
      authorName: post.authorName,
      publishedDate: getTodayPKT(),
      excerpt: post.excerpt,
      excerptUr: post.excerptUr,
      content: post.content,
      contentUr: post.contentUr,
      coverImageDataUrl: post.coverImageDataUrl,
      published: false,
      featured: false,
    });
    setStatusMsg(`Duplicated "${post.title}" as a new private draft.`);
  };

  const handleToggleFeatured = (post: BlogPost) => {
    saveBlog({
      id: post.id,
      title: post.title,
      titleUr: post.titleUr,
      category: post.category,
      authorName: post.authorName,
      publishedDate: post.publishedDate,
      excerpt: post.excerpt,
      excerptUr: post.excerptUr,
      content: post.content,
      contentUr: post.contentUr,
      coverImageDataUrl: post.coverImageDataUrl,
      published: post.published,
      featured: !post.featured,
    });
    setStatusMsg(!post.featured ? `"${post.title}" marked as Featured.` : `"${post.title}" removed from Featured.`);
  };

  const handleCoverUpload = async (file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageToCloudDataUrl(file, 900);
      setCoverImageDataUrl(dataUrl);
      setStatusMsg('Cover image compressed and attached. Save or publish to push live.');
      setErrorMsg('');
    } catch {
      setErrorMsg('Could not read the selected image file. Please try JPEG, PNG, or WebP.');
    }
  };

  const persistArticle = (forcePublished?: boolean) => {
    setErrorMsg('');
    if (!title.trim() && !titleUr.trim()) {
      setErrorMsg('Please enter at least an English or Urdu title.');
      return;
    }
    if (!content.trim() && !contentUr.trim()) {
      setErrorMsg('Please enter article content in English or Urdu.');
      return;
    }
    const finalPublished = forcePublished !== undefined ? forcePublished : published;
    saveBlog({
      id: editingId ?? undefined,
      title: title.trim() || titleUr.trim(),
      titleUr: titleUr.trim(),
      category,
      authorName: authorName.trim() || 'Pakistan Lawyers Company',
      publishedDate: publishedDate || getTodayPKT(),
      excerpt: excerpt.trim(),
      excerptUr: excerptUr.trim(),
      content: content.trim(),
      contentUr: contentUr.trim(),
      coverImageDataUrl,
      published: finalPublished,
      featured,
    });
    setStatusMsg(
      editingId
        ? finalPublished
          ? 'Article updated and live on the public /blogs page.'
          : 'Article updated and saved as a private draft.'
        : finalPublished
          ? 'Article published! It is now live on the public /blogs page.'
          : 'Draft saved privately inside the portal.'
    );
    resetForm();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    persistArticle();
  };

  const openDraftPreview = () => {
    setPreviewLang(!title.trim() && titleUr.trim() ? 'ur' : 'en');
    setPreviewPost({
      title: title.trim() || 'Untitled Article',
      titleUr: titleUr.trim(),
      category,
      authorName: authorName.trim() || 'Pakistan Lawyers Company',
      publishedDate: publishedDate || getTodayPKT(),
      excerpt: excerpt.trim(),
      excerptUr: excerptUr.trim(),
      content: content.trim(),
      contentUr: contentUr.trim(),
      coverImageDataUrl,
      published,
      featured,
    });
  };

  const totalCount = state.blogs.length;
  const liveCount = state.blogs.filter((p) => p.published).length;
  const draftCount = totalCount - liveCount;
  const featuredCount = state.blogs.filter((p) => p.featured).length;

  const enWords = content.trim() ? content.trim().split(/\s+/).length : 0;
  const urWords = contentUr.trim() ? contentUr.trim().split(/\s+/).length : 0;
  const readMins = Math.max(1, Math.ceil(Math.max(enWords, urWords) / 180));

  const sortedPosts = [...state.blogs].sort(
    (a, b) =>
      Number(b.featured) - Number(a.featured) ||
      b.publishedDate.localeCompare(a.publishedDate) ||
      b.updatedAt.localeCompare(a.updatedAt)
  );

  const filteredPosts = sortedPosts.filter((post) => {
    if (statusFilter === 'live' && !post.published) return false;
    if (statusFilter === 'draft' && post.published) return false;
    if (statusFilter === 'featured' && !post.featured) return false;
    if (categoryFilter !== 'All' && post.category !== categoryFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      post.title.toLowerCase().includes(q) ||
      post.titleUr.toLowerCase().includes(q) ||
      post.authorName.toLowerCase().includes(q) ||
      post.category.toLowerCase().includes(q) ||
      post.excerpt.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <CloudSyncBar />
      {/* Header Banner */}
      <div className="bg-[#064D2C] text-white p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Newspaper className="w-6 h-6 text-[#00E52B] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-2xl sm:text-3xl leading-tight">
                Blogs, Articles &amp; Chamber News CMS
              </h2>
              <p className="text-xs text-[#EDF4EF]/85 mt-1">
                Create, preview, edit, duplicate, publish, or delete bilingual English &amp; Urdu legal posts and moderate reader Q&amp;A comments.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/blogs')}
            className="px-4 py-2.5 bg-[#C5A56A] text-[#101411] text-xs font-extrabold hover:bg-[#d8b97e] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            View Live /blogs Page
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-3 border-t border-white/15">
          <button
            type="button"
            onClick={() => setSectionTab('articles')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold cursor-pointer transition-colors ${
              sectionTab === 'articles'
                ? 'bg-white text-[#064D2C]'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Newspaper className="w-4 h-4" />
            Articles &amp; News ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('comments')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold cursor-pointer transition-colors ${
              sectionTab === 'comments'
                ? 'bg-white text-[#064D2C]'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Comments &amp; Q&amp;A ({state.blogComments.length})
            {state.blogComments.filter((c) => c.status === 'pending').length > 0 && (
              <span className="px-1.5 py-0.5 bg-amber-400 text-[#101411] text-[10px] font-extrabold tabular-nums">
                {state.blogComments.filter((c) => c.status === 'pending').length} Pending
              </span>
            )}
          </button>
        </div>
      </div>

      {sectionTab === 'comments' ? (
        <BlogCommentsAdmin />
      ) : (
        <>

      {/* Live Stats Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
        {[
          { label: 'Total Articles', val: totalCount, filter: 'all' as const, accent: 'text-[#064D2C]' },
          { label: 'Live on /blogs', val: liveCount, filter: 'live' as const, accent: 'text-[#08783C]' },
          { label: 'Private Drafts', val: draftCount, filter: 'draft' as const, accent: 'text-amber-700' },
          { label: 'Featured Posts', val: featuredCount, filter: 'featured' as const, accent: 'text-[#A88952]' },
        ].map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={() => setStatusFilter(stat.filter)}
            className={`bg-white border p-4 text-left transition-colors cursor-pointer ${
              statusFilter === stat.filter ? 'border-[#064D2C] bg-[#EDF4EF]/50' : 'border-[#174A32]/15 hover:border-[#064D2C]/50'
            }`}
          >
            <p className="text-[11px] font-semibold text-[#4F6156]">{stat.label}</p>
            <p className={`font-display text-3xl mt-1 ${stat.accent}`}>{stat.val}</p>
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="p-3 bg-[#EDF4EF] border border-[#08783C]/35 text-xs font-bold text-[#064D2C] flex items-center justify-between gap-2">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg('')} className="text-[#064D2C]/70 hover:text-[#064D2C] cursor-pointer" aria-label="Dismiss notice">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-xs font-semibold text-red-800 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')} className="text-red-800/70 hover:text-red-900 cursor-pointer" aria-label="Dismiss error">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Create / Edit Article Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-[#174A32]/15 p-5 sm:p-6 space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#174A32]/12 pb-3">
          <div>
            <h3 className="font-display text-2xl text-[#101411]">
              {editingId ? 'Edit Article / Chamber News' : 'Create New Article / Chamber News'}
            </h3>
            <p className="text-[11px] text-[#4F6156] mt-0.5 tabular-nums">
              EN: {enWords} words · اردو: {urWords} words · Est. {readMins} min read
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openDraftPreview}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#174A32]/25 text-[#064D2C] font-bold hover:bg-[#EDF4EF] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-1.5 text-xs font-semibold text-[#4F6156] hover:text-[#101411] cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="font-bold text-[#101411]">English Title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Understanding Property Transfer Rules in Punjab"
              className="mt-1.5 w-full px-3 py-2.5 border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
            />
          </label>
          <label className="block">
            <span className="font-bold text-[#101411]">Urdu Title (اردو عنوان)</span>
            <input
              dir="rtl"
              value={titleUr}
              onChange={(e) => setTitleUr(e.target.value)}
              placeholder="مثال: پنجاب میں جائیداد کی منتقلی کے قانونی اصول"
              className="mt-1.5 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none urdu-editor text-sm"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="font-bold text-[#101411]">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full px-3 py-2.5 border border-[#174A32]/25 bg-[#FAF9F4]"
            >
              {BLOG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-bold text-[#101411]">Author / Advocate</span>
            <input
              list="plc-authors"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="mt-1.5 w-full px-3 py-2.5 border border-[#174A32]/25 bg-[#FAF9F4]"
            />
            <datalist id="plc-authors">
              {state.executives.map((ex) => (
                <option key={ex.id} value={ex.fullName} />
              ))}
            </datalist>
          </label>
          <label className="block">
            <span className="font-bold text-[#101411]">Publish Date</span>
            <input
              type="date"
              value={publishedDate}
              onChange={(e) => setPublishedDate(e.target.value)}
              className="mt-1.5 w-full px-3 py-2.5 border border-[#174A32]/25 bg-[#FAF9F4]"
            />
          </label>
        </div>

        {/* Cover Image Upload */}
        <div className="border border-dashed border-[#174A32]/30 bg-[#FAF9F4] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-full sm:w-44 aspect-[16/10] bg-[#101411] overflow-hidden shrink-0 flex items-center justify-center">
            {coverImageDataUrl ? (
              <img src={coverImageDataUrl} alt="Article cover preview" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[11px] text-[#BFC8C4] font-semibold">No Cover Image</span>
            )}
          </div>
          <div className="space-y-2">
            <p className="font-bold text-[#101411]">Cover Image / Chamber Photo</p>
            <p className="text-[11px] text-[#4F6156]">
              Upload a JPEG, PNG, or WebP image (automatically resized and compressed for fast browser persistence).
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#064D2C] text-white font-bold cursor-pointer hover:bg-[#08783C]">
                <Upload className="w-3.5 h-3.5" />
                {coverImageDataUrl ? 'Replace Image' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                />
              </label>
              {coverImageDataUrl && (
                <button
                  type="button"
                  onClick={() => setCoverImageDataUrl(undefined)}
                  className="px-3 py-2 border border-red-300 text-red-700 font-semibold cursor-pointer hover:bg-red-50"
                >
                  Remove Image
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="font-bold text-[#101411]">Short Summary (English)</span>
            <textarea
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="1–2 sentence preview displayed on article cards (auto-generated from body if blank)."
              className="mt-1.5 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
            />
          </label>
          <label className="block">
            <span className="font-bold text-[#101411]">Short Summary (اردو خلاصہ)</span>
            <textarea
              rows={2}
              dir="rtl"
              value={excerptUr}
              onChange={(e) => setExcerptUr(e.target.value)}
              placeholder="مضمون کا مختصر خلاصہ لکھیں..."
              className="mt-1.5 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none urdu-editor text-sm"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="font-bold text-[#101411]">Full Article Body (English)</span>
            <textarea
              rows={8}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your full legal blog post or chamber news update here. Use blank lines between paragraphs."
              className="mt-1.5 w-full px-3 py-2.5 border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none leading-relaxed"
            />
          </label>
          <label className="block">
            <span className="font-bold text-[#101411]">Full Article Body (اردو مضمون)</span>
            <textarea
              rows={8}
              dir="rtl"
              value={contentUr}
              onChange={(e) => setContentUr(e.target.value)}
              placeholder="مکمل اردو مضمون یا چیمبر کی خبر یہاں تحریر کریں..."
              className="mt-1.5 w-full px-3 py-2.5 border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none urdu-editor text-sm"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#174A32]/12">
          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex items-center gap-2 font-bold text-[#101411] cursor-pointer">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="accent-[#064D2C] w-4 h-4"
              />
              Live on /blogs
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-[#4F6156] cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#C5A56A] w-4 h-4"
              />
              Pin as Featured (appears first)
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => persistArticle(false)}
              className="px-4 py-2.5 border border-[#174A32]/30 text-[#064D2C] font-bold hover:bg-[#EDF4EF] cursor-pointer"
            >
              {editingId ? 'Save as Draft' : 'Save Draft'}
            </button>
            <button
              type="button"
              onClick={() => persistArticle(true)}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#064D2C] text-white font-extrabold hover:bg-[#08783C] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Update & Publish Live' : 'Publish Live Now'}
            </button>
          </div>
        </div>
      </form>

      {/* Published & Draft Posts Library with Search + Filters + Inline Delete */}
      <div className="bg-white border border-[#174A32]/15">
        <div className="p-4 border-b border-[#174A32]/12 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl text-[#101411]">
              Articles Library ({filteredPosts.length} of {totalCount})
            </h3>
            <p className="text-[11px] text-[#4F6156]">
              {liveCount} Live · {draftCount} Drafts · {featuredCount} Featured
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs w-full lg:w-auto">
            <div className="relative w-full sm:w-auto flex-1 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-[#4F6156] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, author, category..."
                className="pl-8 pr-3 py-2 sm:py-1.5 border border-[#174A32]/25 bg-[#FAF9F4] w-full sm:w-52 outline-none focus:border-[#064D2C]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'live' | 'draft' | 'featured')}
              className="px-2.5 py-1.5 border border-[#174A32]/25 bg-[#FAF9F4]"
            >
              <option value="all">All Status</option>
              <option value="live">Live Only</option>
              <option value="draft">Drafts Only</option>
              <option value="featured">Featured Only</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 border border-[#174A32]/25 bg-[#FAF9F4]"
            >
              <option value="All">All Categories</option>
              {BLOG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {filteredPosts.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#4F6156] px-4">
            {totalCount === 0
              ? 'No articles uploaded yet. Use the form above to publish your first legal blog or chamber news update.'
              : 'No articles match your current search or filter criteria.'}
          </div>
        ) : (
          <div className="divide-y divide-[#174A32]/10">
            {filteredPosts.map((post) => {
              const words = Math.max(
                post.content.trim() ? post.content.trim().split(/\s+/).length : 0,
                post.contentUr.trim() ? post.contentUr.trim().split(/\s+/).length : 0
              );
              const estMin = Math.max(1, Math.ceil(words / 180));
              const isConfirmingDelete = confirmDeleteId === post.id;

              return (
                <div key={post.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF9F4]/60 transition-colors">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-24 h-16 bg-[#101411] overflow-hidden shrink-0 hidden sm:flex items-center justify-center border border-[#174A32]/15">
                      {post.coverImageDataUrl ? (
                        <img src={post.coverImageDataUrl} alt={post.title} className="w-full h-full object-cover" />
                      ) : (
                        <Newspaper className="w-5 h-5 text-[#C5A56A]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-bold">
                        <span className={post.published ? 'text-[#08783C]' : 'text-amber-700'}>
                          {post.published ? 'LIVE' : 'DRAFT'}
                        </span>
                        {post.featured && (
                          <span className="text-[#A88952] inline-flex items-center gap-0.5">
                            <Star className="w-3 h-3 fill-[#C5A56A] text-[#C5A56A]" />
                            FEATURED
                          </span>
                        )}
                        <span className="text-[#064D2C]">{post.category}</span>
                        <span className="text-[#4F6156] tabular-nums">{post.publishedDate}</span>
                        <span className="text-[#4F6156]/80">· {estMin} min read</span>
                      </div>
                      <p className="font-display text-lg text-[#101411] truncate">{post.title}</p>
                      {post.titleUr && (
                        <p dir="rtl" className="font-urdu text-sm text-[#174A32] truncate text-right">
                          {post.titleUr}
                        </p>
                      )}
                      <p className="text-[11px] text-[#4F6156] mt-0.5 truncate">By {post.authorName}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-xs">
                    {isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            deleteBlog(post.id);
                            setConfirmDeleteId(null);
                            if (editingId === post.id) resetForm();
                            setStatusMsg(`Deleted "${post.title}".`);
                          }}
                          className="px-3 py-1.5 bg-red-700 text-white font-bold cursor-pointer hover:bg-red-800"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1.5 border border-[#174A32]/25 font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewLang(!post.content && post.contentUr ? 'ur' : 'en');
                            setPreviewPost(post);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#174A32]/20 font-semibold hover:bg-[#EDF4EF] cursor-pointer"
                          title="Preview post"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(post)}
                          className={`p-1.5 border cursor-pointer ${
                            post.featured
                              ? 'border-[#C5A56A] bg-[#fdf6e7] text-[#A88952]'
                              : 'border-[#174A32]/20 text-[#4F6156] hover:bg-[#EDF4EF]'
                          }`}
                          title={post.featured ? 'Remove featured pin' : 'Pin as featured'}
                          aria-label="Toggle featured"
                        >
                          <Star className={`w-3.5 h-3.5 ${post.featured ? 'fill-[#C5A56A]' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePublishBlog(post.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#174A32]/25 font-semibold hover:bg-[#EDF4EF] cursor-pointer"
                        >
                          {post.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          {post.published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(post)}
                          className="p-1.5 border border-[#174A32]/20 text-[#174A32] hover:bg-[#EDF4EF] cursor-pointer"
                          title="Duplicate as draft"
                          aria-label="Duplicate article"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(post)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#174A32]/25 font-semibold hover:bg-[#EDF4EF] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(post.id)}
                          className="p-1.5 text-red-700 border border-red-200 hover:bg-red-50 cursor-pointer"
                          aria-label="Delete article"
                          title="Delete article"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Bilingual Article Preview Modal */}
      {previewPost && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-[#FAF9F4] w-full max-w-3xl border border-[#C5A56A]/60 shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#101411] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-extrabold tracking-[0.1em] text-[#C5A56A]">
                  LIVE /BLOGS PREVIEW
                </span>
                <div className="inline-flex border border-white/25 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPreviewLang('en')}
                    className={`px-2.5 py-1 cursor-pointer ${previewLang === 'en' ? 'bg-[#C5A56A] text-[#101411]' : 'text-white'}`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang('ur')}
                    className={`px-2.5 py-1 cursor-pointer font-urdu ${previewLang === 'ur' ? 'bg-[#C5A56A] text-[#101411]' : 'text-white'}`}
                  >
                    اردو
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPost(null)}
                className="p-1 text-white/80 hover:text-white cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#A88952]">
                <span>{previewPost.category}</span>
                <span>·</span>
                <span className="tabular-nums text-[#4F6156]">{previewPost.publishedDate}</span>
                <span>·</span>
                <span className="text-[#064D2C]">{previewPost.authorName}</span>
                {!previewPost.published && <span className="text-amber-700">· DRAFT (Hidden from public)</span>}
              </div>

              <h3
                className={`font-display font-bold text-3xl text-[#101411] leading-tight ${
                  previewLang === 'ur' && previewPost.titleUr ? 'font-urdu text-right leading-[1.8]' : ''
                }`}
              >
                {previewLang === 'ur' && previewPost.titleUr ? previewPost.titleUr : previewPost.title}
              </h3>

              {previewPost.coverImageDataUrl && (
                <div className="aspect-[16/9] bg-[#101411] overflow-hidden border border-[#064D2C]/15">
                  <img
                    src={previewPost.coverImageDataUrl}
                    alt={previewPost.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div
                dir={previewLang === 'ur' ? 'rtl' : 'ltr'}
                className={`whitespace-pre-wrap text-[15px] leading-[1.85] text-[#18211C] ${
                  previewLang === 'ur' && previewPost.contentUr ? 'font-urdu text-right text-lg leading-[2.2]' : ''
                }`}
              >
                {(previewLang === 'ur' && previewPost.contentUr ? previewPost.contentUr : previewPost.content) ||
                  'No article content entered for this language yet.'}
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};

