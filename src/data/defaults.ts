import {
  type ChamberSettings,
  type ExecutiveMember,
  type LegalService,
  type PlcState,
} from '../types/plc';

export const HERO_LIBRARY_IMAGE = '/src/assets/images/hero_chamber_library_1798189771150.jpg';
export const HERO_COURTHOUSE_IMAGE = '/src/assets/images/hero_courthouse_architecture_1798189771190.jpg';
export const LEGAL_DESK_IMAGE = '/src/assets/images/legal_services_desk_1798189770923.jpg';
export const CONSULTATION_ROOM_IMAGE = '/src/assets/images/about_gavel_columns_1798189772297.jpg';

export const FOUNDER_FULL_NAME = 'PeerZada Syed Shafayat Asghar Gillani';
export const FOUNDER_TITLE = 'Advocate High Court';
export const FOUNDER_ROLE_LINE = "Founder of Pakistan Lawyer's Company";
export const FOUNDER_DESIGNATION = `${FOUNDER_TITLE} — ${FOUNDER_ROLE_LINE}`;

export const DEFAULT_EXECUTIVES: ExecutiveMember[] = [
  {
    id: 'exec-sayed-shafayat',
    fullName: FOUNDER_FULL_NAME,
    designation: FOUNDER_DESIGNATION,
    shortBio:
      "PeerZada Syed Shafayat Asghar Gillani, Advocate High Court and Founder of Pakistan Lawyer's Company (PLC), Sialkot. Additional verified biography, qualifications, and bar enrolment details can be added directly by the chamber administrator.",
    isFounder: true,
    verifiedDetails: [
      'Chamber Location: Sialkot, Punjab, Pakistan',
      'Advocate High Court',
      "Founder of Pakistan Lawyer's Company",
    ],
    displayOrder: 1,
    visible: true,
  },
  {
    id: 'exec-iftikhar-khan',
    fullName: 'Muhammad Iftikhar Khan',
    designation: 'Advocate High Court',
    shortBio:
      'Executive Member of Pakistan Lawyers Company. Verified biographical profile and areas of practice may be published by authorised chamber administrators.',
    verifiedDetails: ['Designation as supplied: Advocate High Court'],
    displayOrder: 2,
    visible: true,
  },
  {
    id: 'exec-yasir-bashir',
    fullName: 'Malik Yasir Bashir',
    designation: 'Advocate',
    shortBio:
      'Executive Member of Pakistan Lawyers Company. Verified biographical profile and areas of practice may be published by authorised chamber administrators.',
    verifiedDetails: ['Designation as supplied: Advocate'],
    displayOrder: 3,
    visible: true,
  },
  {
    id: 'exec-waqar-nazir',
    fullName: 'Mian Waqar Nazir',
    designation: 'Advocate High Court',
    shortBio:
      'Executive Member of Pakistan Lawyers Company. Verified biographical profile and areas of practice may be published by authorised chamber administrators.',
    verifiedDetails: ['Designation as supplied: Advocate High Court'],
    displayOrder: 4,
    visible: true,
  },
  {
    id: 'exec-israr-hussain',
    fullName: 'Syed Israr Hussain Shah',
    designation: 'Advocate',
    shortBio:
      'Executive Member of Pakistan Lawyers Company. Verified biographical profile and areas of practice may be published by authorised chamber administrators.',
    verifiedDetails: ['Designation as supplied: Advocate'],
    displayOrder: 5,
    visible: true,
  },
];

export const DEFAULT_SERVICES: LegalService[] = [
  {
    id: 'svc-civil',
    title: 'Civil Matters',
    summary: 'Proposed category awaiting chamber confirmation before publication as a confirmed PLC practice area.',
    assignedAdvocate: '',
    status: 'proposed',
  },
  {
    id: 'svc-criminal',
    title: 'Criminal Matters',
    summary: 'Proposed category awaiting chamber confirmation before publication as a confirmed PLC practice area.',
    assignedAdvocate: '',
    status: 'proposed',
  },
  {
    id: 'svc-family',
    title: 'Family Matters',
    summary: 'Proposed category awaiting chamber confirmation before publication as a confirmed PLC practice area.',
    assignedAdvocate: '',
    status: 'proposed',
  },
  {
    id: 'svc-property',
    title: 'Property & Land Disputes',
    summary: 'Proposed category awaiting chamber confirmation before publication as a confirmed PLC practice area.',
    assignedAdvocate: '',
    status: 'proposed',
  },
  {
    id: 'svc-commercial',
    title: 'Business & Commercial Matters',
    summary: 'Proposed category awaiting chamber confirmation before publication as a confirmed PLC practice area.',
    assignedAdvocate: '',
    status: 'proposed',
  },
  {
    id: 'svc-constitutional',
    title: 'Constitutional Matters',
    summary: 'Proposed category awaiting chamber confirmation before publication as a confirmed PLC practice area.',
    assignedAdvocate: '',
    status: 'proposed',
  },
  {
    id: 'svc-banking',
    title: 'Banking Matters',
    summary: 'Proposed category awaiting chamber confirmation before publication as a confirmed PLC practice area.',
    assignedAdvocate: '',
    status: 'proposed',
  },
  {
    id: 'svc-labour',
    title: 'Employment & Labour Matters',
    summary: 'Proposed category awaiting chamber confirmation before publication as a confirmed PLC practice area.',
    assignedAdvocate: '',
    status: 'proposed',
  },
  {
    id: 'svc-docs',
    title: 'Legal Documentation',
    summary: 'Proposed category awaiting chamber confirmation before publication as a confirmed PLC practice area.',
    assignedAdvocate: '',
    status: 'proposed',
  },
  {
    id: 'svc-corporate',
    title: 'Corporate & Company Matters',
    summary: 'Proposed category awaiting chamber confirmation before publication as a confirmed PLC practice area.',
    assignedAdvocate: '',
    status: 'proposed',
  },
];

export const OFFICIAL_WHATSAPP_DISPLAY = '+92 302 6609073';
export const OFFICIAL_WHATSAPP_DIGITS = '923026609073';

export const DEFAULT_SETTINGS: ChamberSettings = {
  chamberName: 'Pakistan Lawyers Company',
  shortName: 'PLC',
  cityLine: 'Sialkot, Punjab, Pakistan',
  officeAddress: '[Official chamber address pending verification — edit in Portal Settings]',
  officialPhone: '+92 302 6609073',
  officialWhatsapp: '+92 302 6609073',
  officialEmail: '',
  establishedYearNote:
    'The PLC emblem carries 2016 branding. Official founding history statement should be confirmed by chamber leadership prior to publication.',
  timezone: 'Asia/Karachi',
  sessionTimeoutMinutes: 30,
  clientStatuses: [
    'New Client',
    'Consultation Scheduled',
    'Active Matter',
    'Documentation Pending',
    'Hearing Scheduled',
    'Follow-up Required',
    'Matter Completed',
    'Archived',
  ],
  caseStatuses: [
    'New',
    'Under Review',
    'Drafting in Progress',
    'Filed',
    'Pending Hearing',
    'Awaiting Order',
    'Follow-up Required',
    'Completed',
    'Closed',
    'Archived',
  ],
  documentTypes: [
    'Legal Application',
    'Court Application',
    'Petition',
    'Legal Notice',
    'Reply',
    'Written Statement',
    'Affidavit',
    'Representation',
    'Legal Submission',
  ],
  consentConfirmedForClientPhoto: false,
};

export function createInitialPlcState(): PlcState {
  return {
    users: [],
    executives: DEFAULT_EXECUTIVES,
    services: DEFAULT_SERVICES,
    blogs: [],
    blogComments: [],
    clients: [],
    cases: [],
    hearings: [],
    calendarEvents: [],
    diaryNotes: {},
    courts: [],
    judges: [],
    followUps: [],
    documents: [],
    enquiries: [],
    auditLogs: [
      {
        id: 'log-init',
        timestamp: new Date().toISOString(),
        actor: 'System',
        role: 'system',
        action: 'Workspace Initialised',
        details: 'PLC local practice workspace initialised with zero fabricated client records (Asia/Karachi).',
        severity: 'info',
      },
    ],
    media: {},
    settings: DEFAULT_SETTINGS,
    isDemoDataLoaded: false,
  };
}

export function getTodayPKT(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function formatPKTDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-PK', {
      timeZone: 'Asia/Karachi',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function createAnonymizedDemoRecords(): Partial<PlcState> {
  const today = getTodayPKT();
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);
  const nextWeekDate = new Date();
  nextWeekDate.setDate(nextWeekDate.getDate() + 6);
  const nextWeek = nextWeekDate.toISOString().slice(0, 10);
  const now = new Date().toISOString();

  return {
    courts: [
      {
        id: 'demo-court-1',
        courtName: '[Sample] District & Sessions Court — Sialkot',
        courtNumber: 'Court Room [TBD]',
        bench: 'General Bench',
        location: 'Sialkot, Punjab',
        notes: 'Anonymized demonstration entry. Replace with verified court records.',
      },
    ],
    judges: [
      {
        id: 'demo-judge-1',
        judgeName: '[Sample] Presiding Judge Name (To Be Entered by Staff)',
        designation: 'Presiding Judge [Demo]',
        courtName: '[Sample] District & Sessions Court — Sialkot',
        courtNumber: 'Court Room [TBD]',
        bench: 'General Bench',
        verifiedDate: today,
        notes: 'Enter actual confirmed judge name before use.',
      },
    ],
    clients: [
      {
        id: 'demo-client-1',
        fullName: 'Client A (Anonymized Demo)',
        phone: '[Demo — No Number]',
        whatsapp: '',
        address: '[Demo Address — Sialkot]',
        city: 'Sialkot',
        caseTitle: 'Client A vs. Respondent X [Demo]',
        caseNumber: 'DEMO-PLC-001',
        natureOfMatter: 'Civil Matter (Demo)',
        assignedAdvocate: 'PeerZada Syed Shafayat Asghar Gillani',
        meetingDate: today,
        meetingTime: '11:30',
        hearingDate: nextWeek,
        courtName: '[Sample] District & Sessions Court — Sialkot',
        judgeName: '[To Be Confirmed]',
        discussionNotes: 'Anonymized demonstration note: initial document checklist requested.',
        followUpRequirements: 'Review original documents prior to next consultation.',
        status: 'Active Matter',
        registrationDate: today,
        lastUpdated: now,
        archived: false,
        attachments: [],
      },
      {
        id: 'demo-client-2',
        fullName: 'Client B (Anonymized Demo)',
        phone: '[Demo — No Number]',
        whatsapp: '',
        address: '[Demo Address — Sialkot]',
        city: 'Sialkot',
        caseTitle: 'Client B Representation [Demo]',
        caseNumber: 'DEMO-PLC-002',
        natureOfMatter: 'Documentation (Demo)',
        assignedAdvocate: 'Muhammad Iftikhar Khan',
        meetingDate: tomorrow,
        meetingTime: '14:00',
        hearingDate: '',
        courtName: '',
        judgeName: '',
        discussionNotes: 'Anonymized consultation record for diary workflow testing.',
        followUpRequirements: 'Prepare preliminary draft for advocate review.',
        status: 'Consultation Scheduled',
        registrationDate: today,
        lastUpdated: now,
        archived: false,
        attachments: [],
      },
    ],
    cases: [
      {
        id: 'demo-case-1',
        clientId: 'demo-client-1',
        clientName: 'Client A (Anonymized Demo)',
        caseNumber: 'DEMO-PLC-001',
        caseTitle: 'Client A vs. Respondent X [Demo]',
        opposingParty: 'Respondent X (Demo)',
        natureOfMatter: 'Civil Matter (Demo)',
        courtName: '[Sample] District & Sessions Court — Sialkot',
        judgeName: '[To Be Confirmed]',
        assignedAdvocate: 'PeerZada Syed Shafayat Asghar Gillani',
        filingDate: today,
        currentHearingDate: nextWeek,
        nextHearingDate: nextWeek,
        deadlines: tomorrow,
        status: 'Drafting in Progress',
        summary: 'Anonymized sample case for testing timeline, hearing tracker, and AI legal drafting linkage.',
        privateNotes: 'Confidential demo note visible only to authorised Advocates & Owner.',
        documents: [],
        timeline: [
          {
            id: 'demo-tl-1',
            date: today,
            stage: 'Client Registration',
            note: 'Anonymized record opened for workflow preview.',
            actor: 'PeerZada Syed Shafayat Asghar Gillani',
          },
          {
            id: 'demo-tl-2',
            date: today,
            stage: 'Initial Consultation',
            note: 'Consultation logged; drafting pending review.',
            actor: 'PeerZada Syed Shafayat Asghar Gillani',
          },
        ],
        lastUpdated: now,
        archived: false,
      },
    ],
    hearings: [
      {
        id: 'demo-hearing-1',
        caseId: 'demo-case-1',
        caseNumber: 'DEMO-PLC-001',
        caseTitle: 'Client A vs. Respondent X [Demo]',
        clientName: 'Client A (Anonymized Demo)',
        courtName: '[Sample] District & Sessions Court — Sialkot',
        courtNumber: 'Court Room [TBD]',
        bench: 'General Bench',
        judgeName: '[To Be Confirmed]',
        hearingDate: nextWeek,
        hearingTime: '09:30',
        nextHearingDate: '',
        notes: 'Demo hearing entry for calendar preview.',
        outcome: 'Pending',
        assignedAdvocate: 'PeerZada Syed Shafayat Asghar Gillani',
        status: 'Scheduled',
      },
    ],
    calendarEvents: [
      {
        id: 'demo-ev-1',
        title: 'Initial Case Consultation — Client A [Demo]',
        clientId: 'demo-client-1',
        clientName: 'Client A (Anonymized Demo)',
        clientPhone: '[Demo]',
        whatsapp: '',
        caseId: 'demo-case-1',
        caseNumber: 'DEMO-PLC-001',
        natureOfMatter: 'Civil Matter (Demo)',
        eventType: 'Client Meeting',
        date: today,
        startTime: '11:30',
        endTime: '12:15',
        courtName: '',
        judgeName: '',
        courtLocation: 'PLC Chamber, Sialkot',
        assignedAdvocate: 'PeerZada Syed Shafayat Asghar Gillani',
        discussionNotes: 'Review supplied papers and record follow-up checklist.',
        followUpRequirements: 'Prepare document list.',
        status: 'Scheduled',
        reminderOffset: '1-hour',
        createdAt: now,
      },
      {
        id: 'demo-ev-2',
        title: 'Scheduled Court Hearing — DEMO-PLC-001',
        clientId: 'demo-client-1',
        clientName: 'Client A (Anonymized Demo)',
        clientPhone: '[Demo]',
        whatsapp: '',
        caseId: 'demo-case-1',
        caseNumber: 'DEMO-PLC-001',
        natureOfMatter: 'Civil Matter (Demo)',
        eventType: 'Court Hearing',
        date: nextWeek,
        startTime: '09:30',
        endTime: '10:30',
        courtName: '[Sample] District & Sessions Court — Sialkot',
        judgeName: '[To Be Confirmed]',
        courtLocation: 'Sialkot',
        assignedAdvocate: 'PeerZada Syed Shafayat Asghar Gillani',
        discussionNotes: 'Confirm presiding judge and court room before appearance.',
        followUpRequirements: 'Verify cause list.',
        status: 'Scheduled',
        reminderOffset: '1-day',
        createdAt: now,
      },
    ],
    followUps: [
      {
        id: 'demo-fu-1',
        title: 'Confirm supporting documents with Client A [Demo]',
        clientName: 'Client A (Anonymized Demo)',
        caseNumber: 'DEMO-PLC-001',
        dueDate: tomorrow,
        dueTime: '15:00',
        assignedTo: 'PeerZada Syed Shafayat Asghar Gillani',
        priority: 'Standard',
        completed: false,
        notes: 'Anonymized sample follow-up task.',
        createdAt: now,
      },
    ],
    diaryNotes: {
      [today]: {
        date: today,
        summary: 'Sample daily diary entry — replace or clear via Settings.',
        callsLogged: '1 consultation scheduling call (anonymized demo).',
        followUpsRemaining: 'Confirm supporting papers for DEMO-PLC-001.',
        updatedBy: 'System Demo',
        updatedAt: now,
      },
    },
    isDemoDataLoaded: true,
  };
}
