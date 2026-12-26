import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { usePlc } from '../../context/PlcContext';
import { getTodayPKT } from '../../data/defaults';
import { downloadAllDiariesPdf, downloadDailyDiaryPdf } from '../../lib/exportReportsPdf';
import type { CalendarEvent, CalendarEventType } from '../../types/plc';
import { CloudSyncBar } from './CloudSyncBar';

const EVENT_TYPES: CalendarEventType[] = [
  'Client Meeting',
  'Phone Call',
  'Consultation',
  'Court Appearance',
  'Court Hearing',
  'Follow-up Meeting',
  'Document Submission',
  'Legal Deadline',
  'Chamber Task',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface Props {
  initialMode?: 'calendar' | 'diary';
}

export const CalendarDiaryModule: React.FC<Props> = ({ initialMode = 'calendar' }) => {
  const { state, saveCalendarEvent, deleteCalendarEvent, saveDiaryNote } = usePlc();
  const today = getTodayPKT();

  const [view, setView] = useState<'daily' | 'weekly' | 'monthly' | 'agenda'>(
    initialMode === 'diary' ? 'daily' : 'monthly'
  );
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [search, setSearch] = useState('');
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  // Event Form
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<CalendarEventType>('Client Meeting');
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [caseId, setCaseId] = useState('');
  const [caseNumber, setCaseNumber] = useState('');
  const [natureOfMatter, setNatureOfMatter] = useState('');
  const [evDate, setEvDate] = useState(today);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('10:45');
  const [courtName, setCourtName] = useState('');
  const [judgeName, setJudgeName] = useState('');
  const [courtLocation, setCourtLocation] = useState('Sialkot');
  const [assignedAdvocate, setAssignedAdvocate] = useState('PeerZada Syed Shafayat Asghar Gillani');
  const [discussionNotes, setDiscussionNotes] = useState('');
  const [followUpRequirements, setFollowUpRequirements] = useState('');
  const [status, setStatus] = useState<CalendarEvent['status']>('Scheduled');
  const [reminderOffset, setReminderOffset] = useState<CalendarEvent['reminderOffset']>('1-day');
  const [customReminderTime, setCustomReminderTime] = useState('');

  // Diary note state for selected date
  const existingDiary = state.diaryNotes[selectedDate];
  const [diarySummary, setDiarySummary] = useState(existingDiary?.summary ?? '');
  const [diaryCalls, setDiaryCalls] = useState(existingDiary?.callsLogged ?? '');
  const [diaryFollowUps, setDiaryFollowUps] = useState(existingDiary?.followUpsRemaining ?? '');
  const [diarySavedMsg, setDiarySavedMsg] = useState('');

  const selectDateAndLoadDiary = (dateStr: string) => {
    setSelectedDate(dateStr);
    const note = state.diaryNotes[dateStr];
    setDiarySummary(note?.summary ?? '');
    setDiaryCalls(note?.callsLogged ?? '');
    setDiaryFollowUps(note?.followUpsRemaining ?? '');
    setDiarySavedMsg('');
  };

  const openNewEvent = (presetType: CalendarEventType = 'Client Meeting', presetDate = selectedDate) => {
    setEditingId(undefined);
    setTitle('');
    setEventType(presetType);
    setClientId('');
    setClientName('');
    setClientPhone('');
    setWhatsapp('');
    setCaseId('');
    setCaseNumber('');
    setNatureOfMatter('');
    setEvDate(presetDate);
    setStartTime('10:00');
    setEndTime('10:45');
    setCourtName('');
    setJudgeName('');
    setCourtLocation('Sialkot');
    setAssignedAdvocate(state.executives[0]?.fullName ?? 'PeerZada Syed Shafayat Asghar Gillani');
    setDiscussionNotes('');
    setFollowUpRequirements('');
    setStatus('Scheduled');
    setReminderOffset('1-day');
    setCustomReminderTime('');
    setShowEventModal(true);
  };

  const openEditEvent = (ev: CalendarEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setEventType(ev.eventType);
    setClientId(ev.clientId ?? '');
    setClientName(ev.clientName);
    setClientPhone(ev.clientPhone);
    setWhatsapp(ev.whatsapp);
    setCaseId(ev.caseId ?? '');
    setCaseNumber(ev.caseNumber);
    setNatureOfMatter(ev.natureOfMatter);
    setEvDate(ev.date);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime);
    setCourtName(ev.courtName);
    setJudgeName(ev.judgeName);
    setCourtLocation(ev.courtLocation);
    setAssignedAdvocate(ev.assignedAdvocate);
    setDiscussionNotes(ev.discussionNotes);
    setFollowUpRequirements(ev.followUpRequirements);
    setStatus(ev.status);
    setReminderOffset(ev.reminderOffset);
    setCustomReminderTime(ev.customReminderTime ?? '');
    setShowEventModal(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !evDate) return;
    saveCalendarEvent({
      id: editingId,
      title: title.trim(),
      eventType,
      clientId: clientId || undefined,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      whatsapp: whatsapp.trim(),
      caseId: caseId || undefined,
      caseNumber: caseNumber.trim(),
      natureOfMatter: natureOfMatter.trim(),
      date: evDate,
      startTime,
      endTime,
      courtName: courtName.trim(),
      judgeName: judgeName.trim(),
      courtLocation: courtLocation.trim(),
      assignedAdvocate: assignedAdvocate.trim(),
      discussionNotes: discussionNotes.trim(),
      followUpRequirements: followUpRequirements.trim(),
      status,
      reminderOffset,
      customReminderTime: reminderOffset === 'custom' ? customReminderTime : undefined,
    });
    selectDateAndLoadDiary(evDate);
    setShowEventModal(false);
  };

  const handleSaveDiary = () => {
    saveDiaryNote({
      date: selectedDate,
      summary: diarySummary,
      callsLogged: diaryCalls,
      followUpsRemaining: diaryFollowUps,
    });
    setDiarySavedMsg('Daily diary saved.');
  };

  // Shift selected month / day
  const selectedObj = new Date(`${selectedDate}T00:00:00`);
  const year = selectedObj.getFullYear();
  const month = selectedObj.getMonth();

  const shiftMonth = (delta: number) => {
    const next = new Date(year, month + delta, 1);
    selectDateAndLoadDiary(next.toISOString().slice(0, 10));
  };

  const shiftDays = (delta: number) => {
    const next = new Date(selectedObj);
    next.setDate(next.getDate() + delta);
    selectDateAndLoadDiary(next.toISOString().slice(0, 10));
  };

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.calendarEvents
      .filter((ev) => {
        if (!q) return true;
        return [
          ev.title,
          ev.clientName,
          ev.caseNumber,
          ev.courtName,
          ev.judgeName,
          ev.assignedAdvocate,
          ev.eventType,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [search, state.calendarEvents]);

  const monthDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      cells.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [month, year]);

  const weekDates = useMemo(() => {
    const start = new Date(selectedObj);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d.toISOString().slice(0, 10);
    });
  }, [selectedDate]);

  const dayEvents = filteredEvents.filter((ev) => ev.date === selectedDate);
  const dayHearings = state.hearings.filter((h) => h.hearingDate === selectedDate);
  const monthLabel = selectedObj.toLocaleDateString('en-PK', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <CloudSyncBar />
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 bg-white border border-[#174A32]/15 p-3.5 sm:p-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
          <div className="inline-flex bg-[#EEF1EF] p-1 overflow-x-auto max-w-full">
            {(['daily', 'weekly', 'monthly', 'agenda'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setView(m)}
                className={`px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold capitalize cursor-pointer whitespace-nowrap flex-1 sm:flex-none ${
                  view === m ? 'bg-white text-[#064D2C] shadow-sm' : 'text-[#4F6156]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => (view === 'monthly' ? shiftMonth(-1) : shiftDays(view === 'weekly' ? -7 : -1))}
              className="p-2 border border-[#174A32]/20 hover:bg-[#EDF4EF] cursor-pointer"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => selectDateAndLoadDiary(today)}
              className="px-3 py-1.5 text-xs font-semibold border border-[#174A32]/20 hover:bg-[#EDF4EF] cursor-pointer"
            >
              Today (PKT)
            </button>
            <button
              type="button"
              onClick={() => (view === 'monthly' ? shiftMonth(1) : shiftDays(view === 'weekly' ? 7 : 1))}
              className="p-2 border border-[#174A32]/20 hover:bg-[#EDF4EF] cursor-pointer"
              aria-label="Next period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="ml-1 sm:ml-2 text-xs sm:text-sm font-bold text-[#101411] whitespace-nowrap">
              {view === 'daily' ? selectedDate : monthLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative w-full sm:w-auto">
            <Search className="w-3.5 h-3.5 text-[#4F6156] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, court, judge..."
              className="pl-8 pr-3 py-2 text-xs border border-[#174A32]/20 bg-[#FAF9F4] w-full sm:w-52 outline-none focus:border-[#064D2C]"
            />
          </div>
          <button
            type="button"
            onClick={() => downloadAllDiariesPdf(state)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 bg-[#C5A56A] text-[#101411] text-xs font-bold hover:bg-[#d6b77b] cursor-pointer whitespace-nowrap w-full sm:w-auto"
          >
            <Download className="w-3.5 h-3.5" />
            All Diaries PDF
          </button>
          <button
            type="button"
            onClick={() => openNewEvent('Client Meeting')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 bg-[#064D2C] text-white text-xs font-bold hover:bg-[#08783C] cursor-pointer whitespace-nowrap w-full sm:w-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Entry
          </button>
        </div>
      </div>

      {/* Main Views */}
      {view === 'monthly' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8 bg-white border border-[#174A32]/15">
            <div className="grid grid-cols-7 border-b border-[#174A32]/15 bg-[#EDF4EF]">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-2.5 text-center text-[11px] font-bold text-[#174A32]">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-[#174A32]/10">
              {monthDays.map((dateStr, idx) => {
                if (!dateStr) return <div key={`empty-${idx}`} className="min-h-[54px] sm:min-h-[82px] lg:min-h-[92px] bg-[#FAF9F4]/60" />;
                const events = filteredEvents.filter((e) => e.date === dateStr);
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === today;
                const dayNum = Number(dateStr.slice(8, 10));
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => selectDateAndLoadDiary(dateStr)}
                    className={`min-h-[54px] sm:min-h-[82px] lg:min-h-[92px] p-1 sm:p-2 text-left flex flex-col gap-1 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#EDF4EF] ring-1 ring-inset ring-[#064D2C]' : 'hover:bg-[#FAF9F4]'
                    }`}
                  >
                    <span
                      className={`text-[11px] sm:text-xs font-semibold tabular-nums ${
                        isToday
                          ? 'text-white bg-[#064D2C] px-1.5 py-0.5 self-start'
                          : 'text-[#202923]'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {/* Compact dots on phones */}
                    {events.length > 0 && (
                      <div className="flex sm:hidden flex-wrap gap-1 mt-0.5">
                        {events.slice(0, 3).map((ev) => (
                          <span
                            key={ev.id}
                            className={`w-1.5 h-1.5 rounded-full ${
                              ev.eventType === 'Court Hearing' || ev.eventType === 'Court Appearance'
                                ? 'bg-[#C5A56A]'
                                : 'bg-[#064D2C]'
                            }`}
                          />
                        ))}
                        {events.length > 3 && (
                          <span className="text-[8px] font-bold text-[#4F6156] leading-none">+</span>
                        )}
                      </div>
                    )}
                    {/* Full labels on tablet/desktop */}
                    <div className="hidden sm:flex flex-col gap-1 w-full">
                      {events.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`text-[10px] leading-tight truncate px-1.5 py-0.5 font-medium ${
                            ev.eventType === 'Court Hearing' || ev.eventType === 'Court Appearance'
                              ? 'bg-[#C5A56A]/25 text-[#5E4618]'
                              : 'bg-[#064D2C]/10 text-[#064D2C]'
                          }`}
                        >
                          {ev.startTime} {ev.title}
                        </div>
                      ))}
                      {events.length > 2 && (
                        <span className="text-[10px] text-[#4F6156] tabular-nums">
                          +{events.length - 2} more
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Side Daily Diary Preview for Selected Date */}
          <div className="xl:col-span-4 bg-white border border-[#174A32]/15 p-5 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#174A32]/12">
              <div>
                <p className="text-[11px] font-semibold text-[#A88952] tracking-[0.06em]">
                  Daily Diary Entry
                </p>
                <h3 className="font-display text-xl text-[#101411] tabular-nums">{selectedDate}</h3>
              </div>
              <button
                type="button"
                onClick={() => setView('daily')}
                className="text-xs font-semibold text-[#064D2C] hover:underline cursor-pointer"
              >
                Open Full Diary
              </button>
            </div>

            <div className="mt-4 space-y-2.5 flex-1">
              {dayEvents.length === 0 ? (
                <p className="text-xs text-[#4F6156] py-6 text-center">
                  No meetings, calls, or hearings scheduled on this date.
                </p>
              ) : (
                dayEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => openEditEvent(ev)}
                    className="w-full text-left p-3 bg-[#FAF9F4] border border-[#174A32]/12 hover:border-[#064D2C] cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#08783C] font-semibold">
                      <span>{ev.eventType}</span>
                      <span className="tabular-nums">{ev.startTime}–{ev.endTime}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#101411] mt-0.5">{ev.title}</p>
                    <p className="text-[11px] text-[#4F6156] mt-0.5">
                      {ev.clientName || 'No client linked'}
                      {ev.courtName ? ` · ${ev.courtName}` : ''}
                      {ev.judgeName ? ` · Judge: ${ev.judgeName}` : ''}
                    </p>
                  </button>
                ))
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-[#174A32]/12 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => openNewEvent('Client Meeting', selectedDate)}
                className="py-2 text-[11px] font-bold bg-[#064D2C] text-white cursor-pointer hover:bg-[#08783C]"
              >
                + Client Meeting
              </button>
              <button
                type="button"
                onClick={() => openNewEvent('Court Hearing', selectedDate)}
                className="py-2 text-[11px] font-bold bg-[#C5A56A] text-[#101411] cursor-pointer hover:bg-[#d8b97e]"
              >
                + Court Hearing
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'weekly' && (
        <div className="bg-white border border-[#174A32]/15 overflow-x-auto">
          <div className="min-w-[780px] grid grid-cols-7 divide-x divide-[#174A32]/12">
            {weekDates.map((d) => {
              const items = filteredEvents.filter((e) => e.date === d);
              const isToday = d === today;
              return (
                <div key={d} className="min-h-[300px] p-3 flex flex-col">
                  <button
                    type="button"
                    onClick={() => selectDateAndLoadDiary(d)}
                    className={`pb-2 mb-3 border-b border-[#174A32]/12 text-left cursor-pointer ${
                      isToday ? 'text-[#064D2C]' : 'text-[#202923]'
                    }`}
                  >
                    <div className="text-[10px] font-semibold text-[#4F6156]">
                      {new Date(`${d}T00:00:00`).toLocaleDateString('en-PK', { weekday: 'short' })}
                    </div>
                    <div className="text-sm font-bold tabular-nums">{d.slice(5)}</div>
                  </button>
                  <div className="space-y-2 flex-1">
                    {items.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => openEditEvent(ev)}
                        className="w-full text-left p-2 bg-[#EDF4EF] hover:bg-[#ddebe1] text-[11px] cursor-pointer"
                      >
                        <div className="font-bold text-[#064D2C] tabular-nums">{ev.startTime}</div>
                        <div className="font-semibold text-[#101411] leading-snug">{ev.title}</div>
                        <div className="text-[#4F6156] truncate">{ev.eventType}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#174A32]/15 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#174A32]/12">
              <div>
                <p className="text-[11px] font-semibold text-[#A88952] tracking-[0.08em]">
                  Daily Client Diary · Asia/Karachi
                </p>
                <div className="flex items-center gap-3 mt-1">
                  <h2 className="font-display text-2xl text-[#101411] tabular-nums">{selectedDate}</h2>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => selectDateAndLoadDiary(e.target.value)}
                    className="text-xs border border-[#174A32]/20 px-2 py-1 bg-[#FAF9F4]"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openNewEvent('Client Meeting', selectedDate)}
                  className="px-3 py-2 text-xs font-bold bg-[#064D2C] text-white cursor-pointer"
                >
                  + Meeting
                </button>
                <button
                  type="button"
                  onClick={() => openNewEvent('Court Hearing', selectedDate)}
                  className="px-3 py-2 text-xs font-bold bg-[#C5A56A] text-[#101411] cursor-pointer"
                >
                  + Hearing
                </button>
                <button
                  type="button"
                  onClick={() => openNewEvent('Follow-up Meeting', selectedDate)}
                  className="px-3 py-2 text-xs font-semibold border border-[#174A32]/25 text-[#174A32] cursor-pointer"
                >
                  + Follow-up
                </button>
                <button
                  type="button"
                  onClick={() => downloadDailyDiaryPdf(selectedDate, existingDiary, dayEvents, dayHearings)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border border-[#064D2C] bg-[#EDF4EF] text-[#064D2C] hover:bg-[#ddebe1] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Download Diary PDF
                </button>
              </div>
            </div>

            {dayEvents.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#4F6156]">
                No entries recorded for {selectedDate}. Select another date to view historical records or add a meeting/hearing above.
              </div>
            ) : (
              <div className="divide-y divide-[#174A32]/12 mt-2">
                {dayEvents.map((ev) => (
                  <div key={ev.id} className="py-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#08783C] font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{ev.startTime}–{ev.endTime}</span>
                        <span>· {ev.eventType}</span>
                        <span>· {ev.status}</span>
                        {ev.reminderOffset !== 'none' && (
                          <span className="inline-flex items-center gap-1 text-[#A88952]">
                            <Bell className="w-3 h-3" /> {ev.reminderOffset}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-[#101411]">{ev.title}</h3>
                      <p className="text-xs text-[#202923]/80">
                        Client: <strong>{ev.clientName || '—'}</strong>
                        {ev.clientPhone ? ` (${ev.clientPhone})` : ''} · Case:{' '}
                        <strong>{ev.caseNumber || '—'}</strong> · Advocate:{' '}
                        {ev.assignedAdvocate || '—'}
                      </p>
                      {(ev.courtName || ev.judgeName) && (
                        <p className="text-xs text-[#4F6156]">
                          Court: {ev.courtName || '—'} · Judge: {ev.judgeName || '—'}
                        </p>
                      )}
                      {ev.discussionNotes && (
                        <p className="text-xs text-[#4F6156] pt-1">Notes: {ev.discussionNotes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditEvent(ev)}
                        className="px-2.5 py-1.5 text-xs font-semibold border border-[#174A32]/20 hover:bg-[#EDF4EF] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCalendarEvent(ev.id)}
                        className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                        aria-label="Delete event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-[#174A32]/15 p-6 space-y-4">
            <h3 className="font-display text-xl text-[#101411]">Daily Diary Summary Log</h3>
            <p className="text-xs text-[#4F6156]">
              Maintain a permanent historical record for {selectedDate} (visits, phone calls, follow-ups remaining).
            </p>
            <label className="block">
              <span className="text-xs font-semibold text-[#202923]">Chamber Activity & Visits</span>
              <textarea
                rows={4}
                value={diarySummary}
                onChange={(e) => setDiarySummary(e.target.value)}
                placeholder="Record clients who visited, appearances completed, and general notes..."
                className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/20 bg-[#FAF9F4] outline-none focus:border-[#064D2C]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#202923]">Calls Logged</span>
              <textarea
                rows={2}
                value={diaryCalls}
                onChange={(e) => setDiaryCalls(e.target.value)}
                placeholder="Calls made / received..."
                className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/20 bg-[#FAF9F4] outline-none focus:border-[#064D2C]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#202923]">Follow-ups Remaining</span>
              <textarea
                rows={2}
                value={diaryFollowUps}
                onChange={(e) => setDiaryFollowUps(e.target.value)}
                placeholder="Items pending for subsequent dates..."
                className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/20 bg-[#FAF9F4] outline-none focus:border-[#064D2C]"
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveDiary}
                  className="px-5 py-2.5 bg-[#064D2C] text-white text-xs font-bold hover:bg-[#08783C] cursor-pointer"
                >
                  Update Daily Notes
                </button>
                <button
                  type="button"
                  onClick={() => downloadDailyDiaryPdf(selectedDate, existingDiary, dayEvents, dayHearings)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#C5A56A] text-[#101411] text-xs font-bold hover:bg-[#d6b77b] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Save PDF
                </button>
              </div>
              {diarySavedMsg && <span className="text-xs font-semibold text-[#08783C]">{diarySavedMsg}</span>}
            </div>
            {existingDiary && (
              <p className="text-[11px] text-[#4F6156]">
                Last updated by {existingDiary.updatedBy} ({existingDiary.updatedAt.slice(0, 16).replace('T', ' ')})
              </p>
            )}
          </div>
        </div>
      )}

      {view === 'agenda' && (
        <div className="bg-white border border-[#174A32]/15 overflow-x-auto">
          {filteredEvents.length === 0 ? (
            <div className="py-14 text-center text-sm text-[#4F6156]">
              <CalendarIcon className="w-8 h-8 mx-auto text-[#BFC8C4] mb-3" />
              No calendar events match your search.
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="bg-[#EDF4EF] text-[#174A32] border-b border-[#174A32]/15">
                <tr>
                  <th className="py-3 px-4 font-semibold">Date & Time</th>
                  <th className="py-3 px-4 font-semibold">Type & Title</th>
                  <th className="py-3 px-4 font-semibold">Client / Case</th>
                  <th className="py-3 px-4 font-semibold">Court & Judge</th>
                  <th className="py-3 px-4 font-semibold">Advocate</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#174A32]/10">
                {filteredEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#FAF9F4]">
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#101411]">{ev.date}</div>
                      <div className="text-[#4F6156]">{ev.startTime}–{ev.endTime}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#101411]">{ev.title}</div>
                      <div className="text-[#08783C]">{ev.eventType}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div>{ev.clientName || '—'}</div>
                      <div className="text-[#4F6156]">{ev.caseNumber || '—'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div>{ev.courtName || '—'}</div>
                      <div className="text-[#4F6156]">{ev.judgeName || '—'}</div>
                    </td>
                    <td className="py-3 px-4">{ev.assignedAdvocate || '—'}</td>
                    <td className="py-3 px-4 font-semibold">{ev.status}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditEvent(ev)}
                        className="text-[#064D2C] font-semibold hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Event Creation / Editing Modal */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl border border-[#174A32]/20 p-4 sm:p-6 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#174A32]/15">
              <h3 className="font-display text-2xl text-[#101411]">
                {editingId ? 'Edit Calendar Event' : 'Schedule Diary Event'}
              </h3>
              <button
                type="button"
                onClick={() => setShowEventModal(false)}
                className="text-xs font-semibold text-[#4F6156] hover:text-[#101411] cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold">Event Title *</span>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Client Consultation / Bail Hearing"
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold">Appointment Type</span>
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value as CalendarEventType)}
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold">Date *</span>
                  <input
                    type="date"
                    required
                    value={evDate}
                    onChange={(e) => setEvDate(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold">Start Time (PKT)</span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold">End Time (PKT)</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold">Link Client (Optional)</span>
                  <select
                    value={clientId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setClientId(val);
                      const c = state.clients.find((cl) => cl.id === val);
                      if (c) {
                        setClientName(c.fullName);
                        setClientPhone(c.phone);
                        setWhatsapp(c.whatsapp);
                        if (!caseNumber) setCaseNumber(c.caseNumber);
                      }
                    }}
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  >
                    <option value="">Manual entry</option>
                    {state.clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} {c.caseNumber ? `(${c.caseNumber})` : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold">Client Name</span>
                  <input
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold">Case Number</span>
                  <input
                    value={caseNumber}
                    onChange={(e) => setCaseNumber(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold">Court Name</span>
                  <input
                    list="plc-court-options"
                    value={courtName}
                    onChange={(e) => setCourtName(e.target.value)}
                    placeholder="Select or type court"
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  />
                  <datalist id="plc-court-options">
                    {state.courts.map((c) => (
                      <option key={c.id} value={c.courtName} />
                    ))}
                  </datalist>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold">Judge Name</span>
                  <input
                    list="plc-judge-options"
                    value={judgeName}
                    onChange={(e) => setJudgeName(e.target.value)}
                    placeholder="Enter confirmed judge"
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  />
                  <datalist id="plc-judge-options">
                    {state.judges.map((j) => (
                      <option key={j.id} value={j.judgeName} />
                    ))}
                  </datalist>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold">Assigned Advocate</span>
                  <input
                    list="plc-adv-options"
                    value={assignedAdvocate}
                    onChange={(e) => setAssignedAdvocate(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  />
                  <datalist id="plc-adv-options">
                    {state.executives.map((ex) => (
                      <option key={ex.id} value={ex.fullName} />
                    ))}
                  </datalist>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold">Status</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as CalendarEvent['status'])}
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  >
                    <option>Scheduled</option>
                    <option>Completed</option>
                    <option>Pending Follow-up</option>
                    <option>Overdue</option>
                    <option>Cancelled</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold">In-App Reminder</span>
                  <select
                    value={reminderOffset}
                    onChange={(e) => setReminderOffset(e.target.value as CalendarEvent['reminderOffset'])}
                    className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                  >
                    <option value="none">No reminder</option>
                    <option value="1-day">One day before</option>
                    <option value="3-hours">3 hours before</option>
                    <option value="1-hour">1 hour before</option>
                    <option value="custom">Custom time</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold">Discussion Notes</span>
                <textarea
                  rows={2}
                  value={discussionNotes}
                  onChange={(e) => setDiscussionNotes(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold">Follow-up Requirements</span>
                <input
                  value={followUpRequirements}
                  onChange={(e) => setFollowUpRequirements(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs border border-[#174A32]/25 bg-[#FAF9F4]"
                />
              </label>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#174A32]/12">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#4F6156] hover:text-[#101411] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#064D2C] text-white text-xs font-bold hover:bg-[#08783C] cursor-pointer"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
