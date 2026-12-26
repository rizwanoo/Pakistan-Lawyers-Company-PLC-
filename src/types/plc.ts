export type UserRole = 'owner' | 'advocate' | 'executive' | 'clerk';

export type PublicRoute = '/' | '/about' | '/services' | '/executive-members' | '/blogs' | '/contact';
export type PortalRoute =
  | '/plc-portal/login'
  | '/plc-portal/dashboard'
  | '/plc-portal/ai-drafting';

export type PortalTab =
  | 'overview'
  | 'clients'
  | 'cases'
  | 'diary'
  | 'calendar'
  | 'hearings'
  | 'courts'
  | 'followups'
  | 'ai-drafting'
  | 'documents'
  | 'blogs'
  | 'enquiries'
  | 'executives'
  | 'reports'
  | 'users'
  | 'audit'
  | 'settings';

export interface ChamberUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  designation: string;
  passwordHash: string; // scrypt salt:hash — never plaintext
  active: boolean;
  mfaEnabled: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface ExecutiveMember {
  id: string;
  fullName: string;
  designation: string;
  shortBio: string;
  isFounder?: boolean;
  photoDataUrl?: string; // Authentic uploaded photograph
  secondaryPhotos?: { label: string; dataUrl: string }[]; // Additional verified owner portraits
  verifiedDetails: string[];
  displayOrder: number;
  visible: boolean;
}

export interface LegalService {
  id: string;
  title: string;
  summary: string;
  assignedAdvocate: string;
  status: 'confirmed' | 'proposed';
  notes?: string;
}

export interface ClientRecord {
  id: string;
  fullName: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  caseTitle: string;
  caseNumber: string;
  natureOfMatter: string;
  assignedAdvocate: string;
  meetingDate: string;
  meetingTime: string;
  hearingDate: string;
  courtName: string;
  judgeName: string;
  discussionNotes: string; // Restricted from clerks
  followUpRequirements: string;
  status: string;
  registrationDate: string;
  lastUpdated: string;
  archived: boolean;
  attachments: { id: string; name: string; type: string; addedAt: string; confidential?: boolean }[];
}

export interface CaseTimelineItem {
  id: string;
  date: string;
  stage: string;
  note: string;
  actor: string;
}

export interface HearingRecord {
  id: string;
  caseId: string;
  caseNumber: string;
  caseTitle: string;
  clientName: string;
  courtName: string;
  courtNumber: string;
  bench: string;
  judgeName: string;
  hearingDate: string;
  hearingTime: string;
  nextHearingDate: string;
  notes: string;
  outcome: string;
  assignedAdvocate: string;
  status: 'Scheduled' | 'Completed' | 'Adjourned' | 'Order Awaited';
}

export interface CaseRecord {
  id: string;
  clientId: string;
  clientName: string;
  caseNumber: string;
  caseTitle: string;
  opposingParty: string;
  natureOfMatter: string;
  courtName: string;
  judgeName: string;
  assignedAdvocate: string;
  filingDate: string;
  currentHearingDate: string;
  nextHearingDate: string;
  deadlines: string;
  status: string;
  summary: string;
  privateNotes: string; // Restricted from clerks
  documents: { id: string; title: string; type: string; addedAt: string; confidential?: boolean }[];
  timeline: CaseTimelineItem[];
  lastUpdated: string;
  archived: boolean;
}

export type CalendarEventType =
  | 'Client Meeting'
  | 'Phone Call'
  | 'Consultation'
  | 'Court Appearance'
  | 'Court Hearing'
  | 'Follow-up Meeting'
  | 'Document Submission'
  | 'Legal Deadline'
  | 'Chamber Task';

export interface CalendarEvent {
  id: string;
  title: string;
  clientId?: string;
  clientName: string;
  clientPhone: string;
  whatsapp: string;
  caseId?: string;
  caseNumber: string;
  natureOfMatter: string;
  eventType: CalendarEventType;
  date: string; // YYYY-MM-DD (PKT)
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  courtName: string;
  judgeName: string;
  courtLocation: string;
  assignedAdvocate: string;
  discussionNotes: string;
  followUpRequirements: string;
  status: 'Scheduled' | 'Completed' | 'Pending Follow-up' | 'Cancelled' | 'Overdue';
  reminderOffset: 'none' | '1-day' | '3-hours' | '1-hour' | 'custom';
  customReminderTime?: string;
  reminderDone?: boolean;
  createdAt: string;
}

export interface DailyDiaryNote {
  date: string; // YYYY-MM-DD
  summary: string;
  callsLogged: string;
  followUpsRemaining: string;
  updatedBy: string;
  updatedAt: string;
}

export interface CourtDirectoryEntry {
  id: string;
  courtName: string;
  courtNumber: string;
  bench: string;
  location: string;
  notes: string;
}

export interface JudgeDirectoryEntry {
  id: string;
  judgeName: string;
  designation: string;
  courtName: string;
  courtNumber: string;
  bench: string;
  verifiedDate: string;
  notes: string;
}

export interface FollowUpTask {
  id: string;
  title: string;
  clientName: string;
  caseNumber: string;
  dueDate: string;
  dueTime: string;
  assignedTo: string;
  priority: 'Standard' | 'Urgent';
  completed: boolean;
  notes: string;
  createdAt: string;
}

export interface DocumentVersion {
  version: number;
  content: string;
  savedAt: string;
  savedBy: string;
  note: string;
}

export interface LegalDocumentRecord {
  id: string;
  title: string;
  clientId?: string;
  clientName: string;
  caseId?: string;
  caseNumber: string;
  language: 'en' | 'ur';
  documentType: string;
  content: string;
  status: 'Draft' | 'Reviewed' | 'Approved';
  versionNumber: number;
  versions: DocumentVersion[];
  createdBy: string;
  createdAt: string;
  lastModified: string;
  aiGenerated: boolean;
  redactedUsed?: boolean;
}

export interface ContactEnquiry {
  id: string;
  fullName: string;
  phone: string;
  whatsapp: string;
  email: string;
  city: string;
  matterType: string;
  preference: string;
  message: string;
  submittedAt: string;
  status: 'New' | 'Reviewed' | 'Scheduled';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole | 'public' | 'system';
  action: string;
  details: string;
  severity: 'info' | 'warning' | 'security';
}

export interface BrandMedia {
  logoDataUrl?: string; // Uploaded original PLC logo
  clientInteractionPhotoUrl?: string; // Uploaded blue-suit lawyer + uniformed client photograph
  ownerHeroPhotoUrl?: string; // Primary portrait of PeerZada Syed Shafayat Asghar Gillani
  ownerGownPhotoUrl?: string; // Lahore High Court gown portrait
  ownerChamberPhotoUrl?: string; // Tan suit full-length portrait
  ownerPodiumPhotoUrl?: string; // Speaking at podium photograph
}

export interface ChamberSettings {
  chamberName: string;
  shortName: string;
  cityLine: string;
  officeAddress: string;
  officialPhone: string;
  officialWhatsapp: string;
  officialEmail: string;
  establishedYearNote: string;
  timezone: string;
  sessionTimeoutMinutes: number;
  clientStatuses: string[];
  caseStatuses: string[];
  documentTypes: string[];
  consentConfirmedForClientPhoto: boolean;
}

export interface BlogPost {
  id: string;
  title: string;
  titleUr: string;
  category: string;
  excerpt: string;
  excerptUr: string;
  content: string;
  contentUr: string;
  coverImageDataUrl?: string;
  authorName: string;
  publishedDate: string;
  published: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BlogComment {
  id: string;
  blogId: string;
  blogTitle: string;
  authorName: string;
  question: string;
  status: 'pending' | 'approved' | 'hidden';
  advocateReply?: string;
  repliedBy?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface PlcState {
  users: ChamberUser[];
  executives: ExecutiveMember[];
  services: LegalService[];
  blogs: BlogPost[];
  blogComments: BlogComment[];
  clients: ClientRecord[];
  cases: CaseRecord[];
  hearings: HearingRecord[];
  calendarEvents: CalendarEvent[];
  diaryNotes: Record<string, DailyDiaryNote>;
  courts: CourtDirectoryEntry[];
  judges: JudgeDirectoryEntry[];
  followUps: FollowUpTask[];
  documents: LegalDocumentRecord[];
  enquiries: ContactEnquiry[];
  auditLogs: AuditLogEntry[];
  media: BrandMedia;
  settings: ChamberSettings;
  isDemoDataLoaded: boolean;
}
