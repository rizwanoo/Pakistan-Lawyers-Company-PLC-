import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  formatPKTDateTime,
  FOUNDER_DESIGNATION,
  FOUNDER_FULL_NAME,
  getTodayPKT,
} from '../data/defaults';
import type {
  CalendarEvent,
  DailyDiaryNote,
  HearingRecord,
  PlcState,
} from '../types/plc';

const EMERALD: [number, number, number] = [6, 77, 44];
const GOLD: [number, number, number] = [197, 165, 106];
const INK: [number, number, number] = [16, 20, 17];
const MUTED: [number, number, number] = [79, 97, 86];

function safePdfText(val: unknown): string {
  if (val === null || val === undefined) return '—';
  const str = String(val).replace(/\s+/g, ' ').trim();
  if (!str) return '—';
  // jsPDF built-in Helvetica supports Latin-1 cleanly; keep printable characters intact
  return str.replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '');
}

function drawChamberHeader(doc: jsPDF, title: string, subtitle: string): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  // Deep Emerald banner
  doc.setFillColor(...EMERALD);
  doc.rect(0, 0, pageWidth, 30, 'F');
  // Gold bottom border stripe
  doc.setFillColor(...GOLD);
  doc.rect(0, 30, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text("PAKISTAN LAWYER'S COMPANY (PLC)", 14, 12);

  doc.setTextColor(230, 197, 126);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`${FOUNDER_FULL_NAME}  |  ${FOUNDER_DESIGNATION}`, 14, 19);

  doc.setTextColor(230, 240, 234);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Sialkot, Punjab, Pakistan  ·  Generated: ${formatPKTDateTime(new Date().toISOString())}`, 14, 25.5);

  // Document Title block
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(safePdfText(title), 14, 42);

  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(safePdfText(subtitle), 14, 48);

  return 54;
}

function addPageFooters(doc: jsPDF): void {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(210, 220, 214);
    doc.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(
      "CONFIDENTIAL CHAMBER RECORD — Pakistan Lawyer's Company (PLC), Sialkot",
      14,
      pageHeight - 8
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 8, { align: 'right' });
  }
}

function getLastTableY(doc: jsPDF, fallback: number): number {
  const withAuto = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return (withAuto.lastAutoTable?.finalY ?? fallback) + 8;
}

function ensureSpace(doc: jsPDF, y: number, needed = 28): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed > pageHeight - 18) {
    doc.addPage();
    return 18;
  }
  return y;
}

function drawSectionHeading(doc: jsPDF, y: number, text: string): number {
  const startY = ensureSpace(doc, y, 24);
  doc.setFillColor(237, 244, 239);
  doc.rect(14, startY, doc.internal.pageSize.getWidth() - 28, 7.5, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(14, startY, 2.2, 7.5, 'F');
  doc.setTextColor(...EMERALD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(text, 19, startY + 5.2);
  return startY + 11;
}

export function downloadDailyDiaryPdf(
  date: string,
  note: DailyDiaryNote | undefined,
  eventsForDate: CalendarEvent[],
  hearingsForDate: HearingRecord[]
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = drawChamberHeader(
    doc,
    `Daily Chamber Diary — ${date}`,
    `Appointments: ${eventsForDate.length}  |  Court Hearings: ${hearingsForDate.length}`
  );

  y = drawSectionHeading(doc, y, 'Daily Diary Summary & Log Notes');
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Section', 'Recorded Entry']],
    body: [
      ['Chamber Summary', safePdfText(note?.summary || 'No diary summary entered for this date.')],
      ['Calls Logged', safePdfText(note?.callsLogged || 'None logged.')],
      ['Follow-ups Remaining', safePdfText(note?.followUpsRemaining || 'None remaining.')],
      ['Last Updated By', safePdfText(note?.updatedBy || '—')],
    ],
    headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.8, textColor: INK, cellPadding: 3 },
    columnStyles: { 0: { cellWidth: 46, fontStyle: 'bold' } },
    margin: { left: 14, right: 14 },
  });
  y = getLastTableY(doc, y + 30);

  y = drawSectionHeading(doc, y, `Scheduled Appointments & Events (${eventsForDate.length})`);
  if (eventsForDate.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text('No appointments or calendar events scheduled for this date.', 14, y + 2);
    y += 10;
  } else {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      head: [['Time', 'Type', 'Title / Client', 'Court / Advocate', 'Status']],
      body: eventsForDate.map((ev) => [
        safePdfText(`${ev.startTime} - ${ev.endTime}`),
        safePdfText(ev.eventType),
        safePdfText(`${ev.title}${ev.clientName ? ` (${ev.clientName})` : ''}`),
        safePdfText([ev.courtName, ev.assignedAdvocate].filter(Boolean).join(' · ')),
        safePdfText(ev.status),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8.2, textColor: INK },
      margin: { left: 14, right: 14 },
    });
    y = getLastTableY(doc, y + 25);
  }

  y = drawSectionHeading(doc, y, `Court Hearings Scheduled (${hearingsForDate.length})`);
  if (hearingsForDate.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text('No court hearings listed on this date.', 14, y + 2);
  } else {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      head: [['Time', 'Case', 'Client', 'Court / Judge', 'Status']],
      body: hearingsForDate.map((h) => [
        safePdfText(h.hearingTime),
        safePdfText(`${h.caseNumber || '—'} · ${h.caseTitle}`),
        safePdfText(h.clientName),
        safePdfText([h.courtName, h.judgeName].filter(Boolean).join(' · ')),
        safePdfText(h.status),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8.2, textColor: INK },
      margin: { left: 14, right: 14 },
    });
  }

  addPageFooters(doc);
  doc.save(`PLC-Daily-Diary-${date}.pdf`);
}

export function downloadAllDiariesPdf(state: PlcState): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const diaryEntries = Object.values(state.diaryNotes).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  let y = drawChamberHeader(
    doc,
    'Complete Daily Diary Archive',
    `Total Recorded Diary Dates: ${diaryEntries.length}  |  Calendar Events: ${state.calendarEvents.length}`
  );

  y = drawSectionHeading(doc, y, `Daily Diary Entries (${diaryEntries.length})`);
  if (diaryEntries.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...MUTED);
    doc.text('No daily diary entries have been saved yet.', 14, y + 2);
    y += 12;
  } else {
    autoTable(doc, {
      startY: y,
      theme: 'grid',
      head: [['Date', 'Chamber Summary', 'Calls Logged', 'Follow-ups', 'Updated By']],
      body: diaryEntries.map((entry) => [
        safePdfText(entry.date),
        safePdfText(entry.summary),
        safePdfText(entry.callsLogged),
        safePdfText(entry.followUpsRemaining),
        safePdfText(entry.updatedBy),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8.2 },
      bodyStyles: { fontSize: 7.8, textColor: INK, cellPadding: 2.5 },
      columnStyles: { 0: { cellWidth: 23, fontStyle: 'bold' } },
      margin: { left: 14, right: 14 },
    });
    y = getLastTableY(doc, y + 30);
  }

  const events = [...state.calendarEvents].sort((a, b) => b.date.localeCompare(a.date));
  y = drawSectionHeading(doc, y, `Appointments & Court Events (${events.length})`);
  if (events.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text('No calendar events recorded yet.', 14, y + 2);
  } else {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      head: [['Date / Time', 'Type', 'Title', 'Client', 'Court / Advocate', 'Status']],
      body: events.map((ev) => [
        safePdfText(`${ev.date} ${ev.startTime}`),
        safePdfText(ev.eventType),
        safePdfText(ev.title),
        safePdfText(ev.clientName),
        safePdfText([ev.courtName, ev.assignedAdvocate].filter(Boolean).join(' · ')),
        safePdfText(ev.status),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.6, textColor: INK },
      margin: { left: 14, right: 14 },
    });
  }

  addPageFooters(doc);
  doc.save(`PLC-All-Daily-Diaries-${getTodayPKT()}.pdf`);
}

export function downloadCompleteChamberDossierPdf(state: PlcState): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const diaryEntries = Object.values(state.diaryNotes).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  const activeCases = state.cases.filter(
    (c) => !['Completed', 'Closed', 'Archived'].includes(c.status)
  ).length;

  let y = drawChamberHeader(
    doc,
    'Complete Chamber Information & Practice Dossier',
    'Clients, Cases, Hearings, Daily Diaries, Calendar Events, Follow-ups, Documents & Enquiries'
  );

  // Executive KPI Summary Table
  y = drawSectionHeading(doc, y, 'Chamber Snapshot Summary');
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Metric', 'Count', 'Metric', 'Count']],
    body: [
      ['Total Clients', String(state.clients.length), 'Total / Active Cases', `${state.cases.length} / ${activeCases}`],
      ['Court Hearings', String(state.hearings.length), 'Daily Diary Dates', String(diaryEntries.length)],
      ['Calendar Events', String(state.calendarEvents.length), 'Follow-up Tasks', String(state.followUps.length)],
      ['Saved Legal Drafts', String(state.documents.length), 'Public Enquiries', String(state.enquiries.length)],
      ['Courts Directory', String(state.courts.length), 'Judges Directory', String(state.judges.length)],
    ],
    headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: INK },
    margin: { left: 14, right: 14 },
  });
  y = getLastTableY(doc, y + 30);

  // Clients
  y = drawSectionHeading(doc, y, `Clients Registry (${state.clients.length})`);
  if (state.clients.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      head: [['Name', 'Phone / WhatsApp', 'City', 'Case No / Title', 'Status']],
      body: state.clients.map((c) => [
        safePdfText(c.fullName),
        safePdfText([c.phone, c.whatsapp].filter(Boolean).join(' / ')),
        safePdfText(c.city),
        safePdfText(`${c.caseNumber || '—'} · ${c.caseTitle || '—'}`),
        safePdfText(c.status),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5, textColor: INK },
      margin: { left: 14, right: 14 },
    });
    y = getLastTableY(doc, y + 25);
  } else {
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text('No client records stored yet.', 14, y + 2);
    y += 10;
  }

  // Cases
  y = drawSectionHeading(doc, y, `Case Files (${state.cases.length})`);
  if (state.cases.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      head: [['Case No', 'Title / Client', 'Court / Judge', 'Next Hearing', 'Status']],
      body: state.cases.map((c) => [
        safePdfText(c.caseNumber),
        safePdfText(`${c.caseTitle} (${c.clientName})`),
        safePdfText([c.courtName, c.judgeName].filter(Boolean).join(' · ')),
        safePdfText(c.nextHearingDate),
        safePdfText(c.status),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5, textColor: INK },
      margin: { left: 14, right: 14 },
    });
    y = getLastTableY(doc, y + 25);
  } else {
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text('No cases stored yet.', 14, y + 2);
    y += 10;
  }

  // Hearings
  y = drawSectionHeading(doc, y, `Court Hearings (${state.hearings.length})`);
  if (state.hearings.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      head: [['Date / Time', 'Case / Client', 'Court / Judge', 'Outcome', 'Status']],
      body: state.hearings.map((h) => [
        safePdfText(`${h.hearingDate} ${h.hearingTime}`),
        safePdfText(`${h.caseNumber || '—'} · ${h.clientName}`),
        safePdfText([h.courtName, h.judgeName].filter(Boolean).join(' · ')),
        safePdfText(h.outcome),
        safePdfText(h.status),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5, textColor: INK },
      margin: { left: 14, right: 14 },
    });
    y = getLastTableY(doc, y + 25);
  } else {
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text('No hearings recorded yet.', 14, y + 2);
    y += 10;
  }

  // Daily Diaries
  y = drawSectionHeading(doc, y, `Daily Chamber Diaries (${diaryEntries.length})`);
  if (diaryEntries.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'grid',
      head: [['Date', 'Summary', 'Calls Logged', 'Follow-ups']],
      body: diaryEntries.map((d) => [
        safePdfText(d.date),
        safePdfText(d.summary),
        safePdfText(d.callsLogged),
        safePdfText(d.followUpsRemaining),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5, textColor: INK },
      columnStyles: { 0: { cellWidth: 23, fontStyle: 'bold' } },
      margin: { left: 14, right: 14 },
    });
    y = getLastTableY(doc, y + 25);
  } else {
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text('No daily diary entries recorded yet.', 14, y + 2);
    y += 10;
  }

  // Calendar Events
  y = drawSectionHeading(doc, y, `Calendar & Appointments (${state.calendarEvents.length})`);
  if (state.calendarEvents.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      head: [['Date / Time', 'Type', 'Title', 'Client', 'Status']],
      body: state.calendarEvents.map((ev) => [
        safePdfText(`${ev.date} ${ev.startTime}`),
        safePdfText(ev.eventType),
        safePdfText(ev.title),
        safePdfText(ev.clientName),
        safePdfText(ev.status),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5, textColor: INK },
      margin: { left: 14, right: 14 },
    });
    y = getLastTableY(doc, y + 25);
  } else {
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text('No calendar events recorded yet.', 14, y + 2);
    y += 10;
  }

  // Follow-ups
  y = drawSectionHeading(doc, y, `Follow-up Tasks (${state.followUps.length})`);
  if (state.followUps.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      head: [['Due Date', 'Task', 'Client', 'Priority', 'Done']],
      body: state.followUps.map((f) => [
        safePdfText(f.dueDate),
        safePdfText(f.title),
        safePdfText(f.clientName),
        safePdfText(f.priority),
        f.completed ? 'Yes' : 'Pending',
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5, textColor: INK },
      margin: { left: 14, right: 14 },
    });
    y = getLastTableY(doc, y + 25);
  } else {
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text('No follow-up tasks recorded yet.', 14, y + 2);
    y += 10;
  }

  // Documents Index
  y = drawSectionHeading(doc, y, `Legal Documents Index (${state.documents.length})`);
  if (state.documents.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      head: [['Title', 'Client / Case', 'Type / Lang', 'Version', 'Status']],
      body: state.documents.map((d) => [
        safePdfText(d.title),
        safePdfText(`${d.clientName || '—'} · ${d.caseNumber || '—'}`),
        safePdfText(`${d.documentType} (${d.language.toUpperCase()})`),
        `v${d.versionNumber}`,
        safePdfText(d.status),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5, textColor: INK },
      margin: { left: 14, right: 14 },
    });
    y = getLastTableY(doc, y + 25);
  } else {
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text('No legal documents stored yet.', 14, y + 2);
    y += 10;
  }

  // Enquiries
  if (state.enquiries.length > 0) {
    y = drawSectionHeading(doc, y, `Consultation Enquiries (${state.enquiries.length})`);
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      head: [['Date', 'Name & City', 'Phone', 'Matter', 'Status']],
      body: state.enquiries.map((e) => [
        safePdfText(formatPKTDateTime(e.submittedAt)),
        safePdfText(`${e.fullName} (${e.city})`),
        safePdfText(e.phone),
        safePdfText(e.matterType),
        safePdfText(e.status),
      ]),
      headStyles: { fillColor: EMERALD, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5, textColor: INK },
      margin: { left: 14, right: 14 },
    });
  }

  addPageFooters(doc);
  doc.save(`PLC-Complete-Chamber-Records-${getTodayPKT()}.pdf`);
}
