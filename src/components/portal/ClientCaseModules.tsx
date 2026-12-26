import React, { useMemo, useState } from 'react';
import { Archive, Lock, Plus, Search, Trash2, X } from 'lucide-react';
import { usePlc } from '../../context/PlcContext';
import { getTodayPKT } from '../../data/defaults';
import type { CaseRecord, ClientRecord } from '../../types/plc';

export const ClientsModule: React.FC = () => {
  const { state, permissions, saveClient, toggleArchiveClient, deleteClient } = usePlc();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showArchived, setShowArchived] = useState(false);
  const [selected, setSelected] = useState<ClientRecord | null>(null);
  const [editing, setEditing] = useState(false);

  // Form state
  const emptyForm = (): Omit<ClientRecord, 'id' | 'lastUpdated'> & { id?: string } => ({
    fullName: '',
    phone: '',
    whatsapp: '',
    address: '',
    city: 'Sialkot',
    caseTitle: '',
    caseNumber: '',
    natureOfMatter: '',
    assignedAdvocate: state.executives[0]?.fullName ?? 'PeerZada Syed Shafayat Asghar Gillani',
    meetingDate: getTodayPKT(),
    meetingTime: '11:00',
    hearingDate: '',
    courtName: '',
    judgeName: '',
    discussionNotes: '',
    followUpRequirements: '',
    status: state.settings.clientStatuses[0] ?? 'New Client',
    registrationDate: getTodayPKT(),
    archived: false,
    attachments: [],
  });

  const [form, setForm] = useState(emptyForm);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.clients.filter((c) => {
      if (!showArchived && c.archived) return false;
      if (showArchived && !c.archived) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (!q) return true;
      return [
        c.fullName,
        c.phone,
        c.whatsapp,
        c.caseNumber,
        c.caseTitle,
        c.natureOfMatter,
        c.assignedAdvocate,
        c.hearingDate,
        c.courtName,
        c.judgeName,
        c.status,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [search, showArchived, state.clients, statusFilter]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    const saved = saveClient(form);
    setSelected(saved);
    setEditing(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#174A32]/15 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
          <div className="relative w-full sm:w-auto flex-1 sm:flex-none min-w-0">
            <Search className="w-3.5 h-3.5 text-[#4F6156] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, case, court, judge..."
              className="pl-8 pr-3 py-2 text-xs border border-[#174A32]/20 bg-[#FAF9F4] w-full sm:w-72 outline-none focus:border-[#064D2C]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-[#174A32]/20 bg-[#FAF9F4] flex-1 sm:flex-none"
          >
            <option value="All">All Statuses</option>
            {state.settings.clientStatuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border cursor-pointer flex-1 sm:flex-none ${
              showArchived
                ? 'bg-[#101411] text-white border-[#101411]'
                : 'border-[#174A32]/20 text-[#4F6156]'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            {showArchived ? 'Viewing Archived' : 'Show Archived'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setForm(emptyForm());
            setEditing(true);
            setSelected(null);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 bg-[#064D2C] text-white text-xs font-bold hover:bg-[#08783C] cursor-pointer whitespace-nowrap w-full sm:w-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Add New Client
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
        <div className={`${selected ? 'xl:col-span-7' : 'xl:col-span-12'} bg-white border border-[#174A32]/15`}>
          {filtered.length === 0 ? (
            <div className="py-14 sm:py-16 text-center px-5 sm:px-6">
              <p className="font-display text-xl sm:text-2xl text-[#101411]">No client records found</p>
              <p className="text-xs text-[#4F6156] mt-2 max-w-md mx-auto">
                No fabricated client profiles are pre-loaded. Add your first real client record or load anonymized demo entries under Settings.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-[#174A32]/12">
                {filtered.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelected(c)}
                    className={`w-full text-left p-4 space-y-1.5 text-xs transition-colors cursor-pointer ${
                      selected?.id === c.id ? 'bg-[#EDF4EF]/75' : 'hover:bg-[#FAF9F4]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-sm text-[#101411]">{c.fullName}</span>
                      <span className="font-semibold text-[11px] text-[#064D2C] shrink-0">{c.status}</span>
                    </div>
                    <p className="text-[#4F6156] tabular-nums">{c.phone || '—'} · {c.city}</p>
                    {c.caseTitle && (
                      <p className="font-medium text-[#202923]">{c.caseTitle} {c.caseNumber ? `(${c.caseNumber})` : ''}</p>
                    )}
                    <p className="text-[11px] text-[#4F6156]">
                      {c.assignedAdvocate || '—'}{c.hearingDate ? ` · Hearing: ${c.hearingDate}` : ''}
                    </p>
                  </button>
                ))}
              </div>
              {/* Tablet / Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead className="bg-[#EDF4EF] text-[#174A32] border-b border-[#174A32]/15">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Client</th>
                      <th className="py-3 px-4 font-semibold">Case & Matter</th>
                      <th className="py-3 px-4 font-semibold">Court / Hearing</th>
                      <th className="py-3 px-4 font-semibold">Advocate</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#174A32]/10">
                    {filtered.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setSelected(c)}
                        className={`cursor-pointer transition-colors ${
                          selected?.id === c.id ? 'bg-[#EDF4EF]/70' : 'hover:bg-[#FAF9F4]'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#101411]">{c.fullName}</div>
                          <div className="text-[#4F6156] tabular-nums">{c.phone || '—'} · {c.city}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#101411]">{c.caseTitle || '—'}</div>
                          <div className="text-[#4F6156]">{c.caseNumber || 'No Case No.'}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div>{c.courtName || '—'}</div>
                          <div className="text-[#4F6156] tabular-nums">{c.hearingDate || 'No date set'}</div>
                        </td>
                        <td className="py-3 px-4">{c.assignedAdvocate || '—'}</td>
                        <td className="py-3 px-4 font-semibold text-[#064D2C]">{c.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Client Profile Drawer */}
        {selected && (
          <div className="xl:col-span-5 bg-white border border-[#174A32]/15 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#174A32]/12">
              <div>
                <p className="text-[11px] font-semibold text-[#A88952]">{selected.status}</p>
                <h3 className="font-display text-2xl text-[#101411]">{selected.fullName}</h3>
                <p className="text-xs text-[#4F6156] tabular-nums">
                  {selected.phone} {selected.whatsapp ? `· WA: ${selected.whatsapp}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 text-[#4F6156] hover:text-[#101411] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
              <div><span className="text-[#4F6156]">Case No:</span> <strong>{selected.caseNumber || '—'}</strong></div>
              <div><span className="text-[#4F6156]">City:</span> <strong>{selected.city || '—'}</strong></div>
              <div><span className="text-[#4F6156]">Matter:</span> <strong>{selected.natureOfMatter || '—'}</strong></div>
              <div><span className="text-[#4F6156]">Advocate:</span> <strong>{selected.assignedAdvocate || '—'}</strong></div>
              <div><span className="text-[#4F6156]">Court:</span> <strong>{selected.courtName || '—'}</strong></div>
              <div><span className="text-[#4F6156]">Judge:</span> <strong>{selected.judgeName || '—'}</strong></div>
              <div><span className="text-[#4F6156]">Meeting:</span> <strong className="tabular-nums">{selected.meetingDate || '—'} {selected.meetingTime}</strong></div>
              <div><span className="text-[#4F6156]">Hearing:</span> <strong className="tabular-nums">{selected.hearingDate || '—'}</strong></div>
            </div>

            <div className="text-xs">
              <span className="text-[#4F6156] font-semibold">Address:</span>
              <p className="mt-0.5 text-[#202923]">{selected.address || '—'}</p>
            </div>

            <div className="p-3 bg-[#FAF9F4] border border-[#174A32]/12 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#174A32] mb-1">
                <Lock className="w-3.5 h-3.5" />
                Discussion Notes
              </div>
              {permissions.canViewConfidentialNotes ? (
                <p className="text-[#202923]/85 whitespace-pre-wrap">
                  {selected.discussionNotes || 'No discussion notes recorded.'}
                </p>
              ) : (
                <p className="text-[#A88952] italic">
                  Restricted: Clerks do not have permission to view confidential legal discussion notes.
                </p>
              )}
            </div>

            <div className="text-xs">
              <span className="font-semibold text-[#174A32]">Follow-up Requirements:</span>
              <p className="mt-0.5 text-[#202923]/85">{selected.followUpRequirements || 'None logged.'}</p>
            </div>

            <div className="text-xs pt-2 border-t border-[#174A32]/12">
              <p className="font-semibold text-[#174A32] mb-1">Associated Cases</p>
              {state.cases.filter((cs) => cs.clientId === selected.id).length === 0 ? (
                <p className="text-[#4F6156]">No linked case files yet.</p>
              ) : (
                state.cases
                  .filter((cs) => cs.clientId === selected.id)
                  .map((cs) => (
                    <div key={cs.id} className="py-1 flex justify-between border-b border-[#174A32]/10">
                      <span className="font-medium">{cs.caseNumber} — {cs.caseTitle}</span>
                      <span className="text-[#08783C]">{cs.status}</span>
                    </div>
                  ))
              )}
            </div>

            <div className="pt-3 flex flex-wrap items-center gap-2 border-t border-[#174A32]/12">
              <button
                type="button"
                onClick={() => {
                  setForm(selected);
                  setEditing(true);
                }}
                className="px-4 py-2 bg-[#064D2C] text-white text-xs font-bold cursor-pointer hover:bg-[#08783C]"
              >
                Edit Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleArchiveClient(selected.id);
                  setSelected({ ...selected, archived: !selected.archived });
                }}
                className="px-4 py-2 border border-[#174A32]/25 text-xs font-semibold text-[#174A32] cursor-pointer hover:bg-[#EDF4EF]"
              >
                {selected.archived ? 'Restore' : 'Archive'}
              </button>
              {confirmDeleteId === selected.id ? (
                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    type="button"
                    onClick={() => {
                      deleteClient(selected.id);
                      setSelected(null);
                      setConfirmDeleteId(null);
                    }}
                    className="px-3 py-2 bg-red-700 text-white text-xs font-bold cursor-pointer hover:bg-red-800"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2.5 py-2 text-xs text-[#4F6156] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selected.id)}
                  className="ml-auto inline-flex items-center gap-1 px-3 py-2 border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-3xl border border-[#174A32]/20 p-4 sm:p-6 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#174A32]/15">
              <h3 className="font-display text-2xl text-[#101411]">
                {form.id ? 'Edit Client Record' : 'Register New Client'}
              </h3>
              <button type="button" onClick={() => setEditing(false)} className="text-xs font-semibold text-[#4F6156] cursor-pointer">
                Close
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <label className="block">
                <span className="font-semibold">Full Name *</span>
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Phone Number</span>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">WhatsApp Number</span>
                <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block sm:col-span-2">
                <span className="font-semibold">Full Address</span>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">City</span>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block sm:col-span-2">
                <span className="font-semibold">Case Title</span>
                <input value={form.caseTitle} onChange={(e) => setForm({ ...form, caseTitle: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Case Number</span>
                <input value={form.caseNumber} onChange={(e) => setForm({ ...form, caseNumber: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Nature of Matter</span>
                <input value={form.natureOfMatter} onChange={(e) => setForm({ ...form, natureOfMatter: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Assigned Advocate</span>
                <select value={form.assignedAdvocate} onChange={(e) => setForm({ ...form, assignedAdvocate: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]">
                  {state.executives.map((ex) => (
                    <option key={ex.id} value={ex.fullName}>{ex.fullName}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-semibold">Status</span>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]">
                  {state.settings.clientStatuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-semibold">Court Name</span>
                <input value={form.courtName} onChange={(e) => setForm({ ...form, courtName: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Judge Name</span>
                <input value={form.judgeName} onChange={(e) => setForm({ ...form, judgeName: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Next Hearing Date</span>
                <input type="date" value={form.hearingDate} onChange={(e) => setForm({ ...form, hearingDate: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              {permissions.canViewConfidentialNotes && (
                <label className="block sm:col-span-2 lg:col-span-3">
                  <span className="font-semibold">Discussion Notes (Confidential)</span>
                  <textarea rows={3} value={form.discussionNotes} onChange={(e) => setForm({ ...form, discussionNotes: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
                </label>
              )}
              <label className="block sm:col-span-2 lg:col-span-3">
                <span className="font-semibold">Follow-up Requirements</span>
                <input value={form.followUpRequirements} onChange={(e) => setForm({ ...form, followUpRequirements: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <div className="sm:col-span-2 lg:col-span-3 pt-3 flex justify-end gap-3 border-t border-[#174A32]/12">
                <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 text-[#4F6156] cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-[#064D2C] text-white font-bold cursor-pointer">Save Client</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const CasesModule: React.FC = () => {
  const { state, permissions, saveCase, deleteCase, addCaseTimelineEntry, deleteCaseTimelineEntry } = usePlc();
  const [confirmDeleteCaseId, setConfirmDeleteCaseId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [tlStage, setTlStage] = useState('Court Hearing');
  const [tlNote, setTlNote] = useState('');

  const emptyCase = (): Omit<CaseRecord, 'id' | 'lastUpdated'> & { id?: string } => ({
    clientId: state.clients[0]?.id ?? '',
    clientName: state.clients[0]?.fullName ?? '',
    caseNumber: '',
    caseTitle: '',
    opposingParty: '',
    natureOfMatter: '',
    courtName: '',
    judgeName: '',
    assignedAdvocate: state.executives[0]?.fullName ?? 'PeerZada Syed Shafayat Asghar Gillani',
    filingDate: getTodayPKT(),
    currentHearingDate: '',
    nextHearingDate: '',
    deadlines: '',
    status: state.settings.caseStatuses[0] ?? 'New',
    summary: '',
    privateNotes: '',
    documents: [],
    timeline: [
      {
        id: `tl-${Date.now()}`,
        date: getTodayPKT(),
        stage: 'Case Opened',
        note: 'File created inside PLC Practice Management System.',
        actor: state.executives[0]?.fullName ?? 'Authorised Staff',
      },
    ],
    archived: false,
  });

  const [form, setForm] = useState(emptyCase);
  const selected = state.cases.find((c) => c.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.cases.filter((c) => {
      if (!q) return true;
      return [c.caseNumber, c.caseTitle, c.clientName, c.courtName, c.judgeName, c.assignedAdvocate, c.status]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [search, state.cases]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.caseTitle.trim()) return;
    const saved = saveCase(form);
    setSelectedId(saved.id);
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#174A32]/15 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="relative w-full sm:w-auto">
          <Search className="w-3.5 h-3.5 text-[#4F6156] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search case number, title, client..."
            className="pl-8 pr-3 py-2 text-xs border border-[#174A32]/20 bg-[#FAF9F4] w-full sm:w-72 outline-none focus:border-[#064D2C]"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(emptyCase());
            setShowForm(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 bg-[#064D2C] text-white text-xs font-bold hover:bg-[#08783C] cursor-pointer w-full sm:w-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Create New Case
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
        <div className={`${selected ? 'xl:col-span-6' : 'xl:col-span-12'} bg-white border border-[#174A32]/15`}>
          {filtered.length === 0 ? (
            <div className="py-14 sm:py-16 text-center px-5 sm:px-6">
              <p className="font-display text-xl sm:text-2xl text-[#101411]">No cases registered yet</p>
              <p className="text-xs text-[#4F6156] mt-2">
                Create a case file linked to a client to track hearings, deadlines, and chronological timelines.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Case Card List */}
              <div className="md:hidden divide-y divide-[#174A32]/12">
                {filtered.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full text-left p-4 space-y-1.5 text-xs cursor-pointer ${
                      selectedId === c.id ? 'bg-[#EDF4EF]/75' : 'hover:bg-[#FAF9F4]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-sm text-[#101411]">{c.caseTitle}</span>
                      <span className="font-semibold text-[11px] text-[#064D2C] shrink-0">{c.status}</span>
                    </div>
                    <p className="text-[#4F6156]">{c.caseNumber || 'No Case No.'} · {c.clientName || '—'}</p>
                    <p className="text-[11px] text-[#4F6156] tabular-nums">Next Hearing: {c.nextHearingDate || '—'}</p>
                  </button>
                ))}
              </div>
              {/* Tablet / Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[600px]">
                  <thead className="bg-[#EDF4EF] text-[#174A32] border-b border-[#174A32]/15">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Case</th>
                      <th className="py-3 px-4 font-semibold">Client</th>
                      <th className="py-3 px-4 font-semibold">Next Hearing</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#174A32]/10">
                    {filtered.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedId(c.id)}
                        className={`cursor-pointer ${selectedId === c.id ? 'bg-[#EDF4EF]/70' : 'hover:bg-[#FAF9F4]'}`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#101411]">{c.caseTitle}</div>
                          <div className="text-[#4F6156]">{c.caseNumber || 'No Case No.'}</div>
                        </td>
                        <td className="py-3 px-4">{c.clientName || '—'}</td>
                        <td className="py-3 px-4 tabular-nums">{c.nextHearingDate || '—'}</td>
                        <td className="py-3 px-4 font-semibold text-[#064D2C]">{c.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {selected && (
          <div className="xl:col-span-6 bg-white border border-[#174A32]/15 p-5 space-y-5">
            <div className="flex items-start justify-between pb-3 border-b border-[#174A32]/12">
              <div>
                <p className="text-[11px] font-semibold text-[#A88952]">{selected.caseNumber || 'Unnumbered'} · {selected.status}</p>
                <h3 className="font-display text-2xl text-[#101411]">{selected.caseTitle}</h3>
                <p className="text-xs text-[#4F6156]">
                  {selected.clientName} vs. {selected.opposingParty || '[Opposing Party]'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setForm(selected);
                    setShowForm(true);
                  }}
                  className="px-3 py-1.5 border border-[#174A32]/25 text-xs font-semibold text-[#064D2C] hover:bg-[#EDF4EF] cursor-pointer"
                >
                  Edit Case
                </button>
                {confirmDeleteCaseId === selected.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        deleteCase(selected.id);
                        setSelectedId(null);
                        setConfirmDeleteCaseId(null);
                      }}
                      className="px-3 py-1.5 bg-red-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCaseId(null)}
                      className="text-xs text-[#4F6156] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteCaseId(selected.id)}
                    className="p-1.5 border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                    aria-label="Delete case"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
              <div><span className="text-[#4F6156]">Court:</span> <strong>{selected.courtName || '—'}</strong></div>
              <div><span className="text-[#4F6156]">Judge:</span> <strong>{selected.judgeName || '—'}</strong></div>
              <div><span className="text-[#4F6156]">Advocate:</span> <strong>{selected.assignedAdvocate || '—'}</strong></div>
              <div><span className="text-[#4F6156]">Next Hearing:</span> <strong className="tabular-nums">{selected.nextHearingDate || '—'}</strong></div>
              <div><span className="text-[#4F6156]">Filing Date:</span> <strong className="tabular-nums">{selected.filingDate || '—'}</strong></div>
              <div><span className="text-[#4F6156]">Deadline:</span> <strong className="tabular-nums">{selected.deadlines || '—'}</strong></div>
            </div>

            {permissions.canViewConfidentialNotes && (
              <div className="p-3 bg-[#FAF9F4] border border-[#174A32]/12 text-xs">
                <p className="font-semibold text-[#174A32] mb-1">Private Advocate Notes</p>
                <p className="text-[#202923]/85">{selected.privateNotes || 'No private notes recorded.'}</p>
              </div>
            )}

            <div>
              <h4 className="text-xs font-bold tracking-[0.06em] text-[#064D2C] mb-3">
                Chronological Case Timeline
              </h4>
              <ol className="space-y-3 border-l border-[#174A32]/20 pl-4 ml-1">
                {selected.timeline.map((item) => (
                  <li key={item.id} className="text-xs flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[#101411]">
                        {item.stage} <span className="text-[#4F6156] font-normal tabular-nums">· {item.date}</span>
                      </div>
                      <p className="text-[#202923]/80 mt-0.5">{item.note}</p>
                      <p className="text-[10.5px] text-[#4F6156]">Recorded by {item.actor}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteCaseTimelineEntry(selected.id, item.id)}
                      className="p-1 text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                      aria-label="Remove timeline entry"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </li>
                ))}
              </ol>

              <div className="mt-4 pt-4 border-t border-[#174A32]/12 flex flex-col sm:flex-row gap-2">
                <select
                  value={tlStage}
                  onChange={(e) => setTlStage(e.target.value)}
                  className="px-2.5 py-2 text-xs border border-[#174A32]/20 bg-[#FAF9F4]"
                >
                  <option>Initial Consultation</option>
                  <option>Documents Received</option>
                  <option>Application Drafting</option>
                  <option>Filing</option>
                  <option>Court Hearing</option>
                  <option>Order Passed</option>
                  <option>Next Hearing Fixed</option>
                  <option>Follow-up Action</option>
                  <option>Matter Completion</option>
                </select>
                <input
                  value={tlNote}
                  onChange={(e) => setTlNote(e.target.value)}
                  placeholder="Timeline note..."
                  className="flex-1 px-3 py-2 text-xs border border-[#174A32]/20 bg-[#FAF9F4]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!tlNote.trim()) return;
                    addCaseTimelineEntry(selected.id, tlStage, tlNote.trim());
                    setTlNote('');
                  }}
                  className="px-4 py-2 bg-[#064D2C] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Add Step
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl border border-[#174A32]/20 p-4 sm:p-6 max-h-[92dvh] overflow-y-auto">
            <h3 className="font-display text-2xl text-[#101411] pb-3 border-b border-[#174A32]/15">
              {form.id ? 'Edit Case File' : 'Create New Case File'}
            </h3>
            <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="block">
                <span className="font-semibold">Link Client</span>
                <select
                  value={form.clientId}
                  onChange={(e) => {
                    const c = state.clients.find((cl) => cl.id === e.target.value);
                    setForm({ ...form, clientId: e.target.value, clientName: c?.fullName ?? form.clientName });
                  }}
                  className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]"
                >
                  <option value="">Manual entry</option>
                  {state.clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.fullName}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-semibold">Client Name</span>
                <input value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Case Number</span>
                <input value={form.caseNumber} onChange={(e) => setForm({ ...form, caseNumber: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Status</span>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]">
                  {state.settings.caseStatuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="font-semibold">Case Title *</span>
                <input required value={form.caseTitle} onChange={(e) => setForm({ ...form, caseTitle: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Opposing Party</span>
                <input value={form.opposingParty} onChange={(e) => setForm({ ...form, opposingParty: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Assigned Advocate</span>
                <select value={form.assignedAdvocate} onChange={(e) => setForm({ ...form, assignedAdvocate: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]">
                  {state.executives.map((ex) => (
                    <option key={ex.id}>{ex.fullName}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-semibold">Court Name</span>
                <input value={form.courtName} onChange={(e) => setForm({ ...form, courtName: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Judge Name</span>
                <input value={form.judgeName} onChange={(e) => setForm({ ...form, judgeName: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Next Hearing Date</span>
                <input type="date" value={form.nextHearingDate} onChange={(e) => setForm({ ...form, nextHearingDate: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block">
                <span className="font-semibold">Key Deadline</span>
                <input type="date" value={form.deadlines} onChange={(e) => setForm({ ...form, deadlines: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              <label className="block sm:col-span-2">
                <span className="font-semibold">Case Summary</span>
                <textarea rows={2} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
              </label>
              {permissions.canViewConfidentialNotes && (
                <label className="block sm:col-span-2">
                  <span className="font-semibold">Private Discussion Notes</span>
                  <textarea rows={2} value={form.privateNotes} onChange={(e) => setForm({ ...form, privateNotes: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4]" />
                </label>
              )}
              <div className="sm:col-span-2 pt-3 flex justify-end gap-3 border-t border-[#174A32]/12">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-[#4F6156] cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-[#064D2C] text-white font-bold cursor-pointer">Save Case</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
