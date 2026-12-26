import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  createAnonymizedDemoRecords,
  createInitialPlcState,
  FOUNDER_DESIGNATION,
  FOUNDER_FULL_NAME,
} from '../data/defaults';
import {
  addAuthorizedAdminEmail,
  BRAND_MEDIA_KEYS,
  deletePublicBlogFromCloud,
  deletePublicExecutiveFromCloud,
  deletePublicMediaFromCloud,
  fetchPublicCloudSnapshot,
  isEmailAuthorizedInCloud,
  listAuthorizedAdminEmails,
  removeAuthorizedAdminEmail,
  savePublicBlogToCloud,
  savePublicExecutiveToCloud,
  savePublicMediaToCloud,
  savePublicSettingsToCloud,
  syncAllLocalPublicAssetsToCloud,
  type AuthorizedAdminEmailEntry,
} from '../lib/cloudSync';
import {
  deletePrivateItemFromCloud,
  fetchPrivatePracticeSnapshot,
  savePrivateItemToCloud,
  syncAllPrivatePracticeToCloud,
  type PrivatePracticeSnapshot,
} from '../lib/privateCloudSync';
import { auth, CLOUD_OWNER_EMAIL, db, googleProvider } from '../lib/firebase';
import type {
  AuditLogEntry,
  BlogComment,
  BlogPost,
  BrandMedia,
  CalendarEvent,
  CaseRecord,
  ChamberSettings,
  ChamberUser,
  ClientRecord,
  ContactEnquiry,
  CourtDirectoryEntry,
  DailyDiaryNote,
  ExecutiveMember,
  FollowUpTask,
  HearingRecord,
  JudgeDirectoryEntry,
  LegalDocumentRecord,
  LegalService,
  PlcState,
  UserRole,
} from '../types/plc';

const STORAGE_KEY = 'plc_platform_state_v1';
const SESSION_KEY = 'plc_portal_session_v1';
const PBKDF2_ITERATIONS = 100_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.trim();
  const buf = new ArrayBuffer(Math.floor(clean.length / 2));
  const out = new Uint8Array(buf);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashWithWebCrypto(password: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure cryptography is unavailable in this browser.');
  }
  const salt = new Uint8Array(new ArrayBuffer(16));
  globalThis.crypto.getRandomValues(salt);
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await globalThis.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(derived))}`;
}

async function verifyWithWebCrypto(password: string, storedHash: string): Promise<boolean> {
  if (!globalThis.crypto?.subtle) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const expectedHex = parts[3];
  if (!Number.isFinite(iterations) || iterations < 10_000 || !saltHex || !expectedHex) {
    return false;
  }
  try {
    const salt = hexToBytes(saltHex);
    const keyMaterial = await globalThis.crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derived = await globalThis.crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      keyMaterial,
      expectedHex.length * 4
    );
    return timingSafeEqualHex(bytesToHex(new Uint8Array(derived)), expectedHex);
  } catch {
    return false;
  }
}

async function hashPasswordSecurely(password: string): Promise<string> {
  if (password.length < 6 || password.length > 128) {
    throw new Error('Password must be between 6 and 128 characters.');
  }
  try {
    const res = await fetch('/api/auth/hash-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { hash?: string };
      if (data.hash) return data.hash;
    }
    if (res.status === 400 && contentType.includes('application/json')) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || 'Password must be between 6 and 128 characters.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('between 6 and 128')) {
      throw err;
    }
    // Server temporarily unreachable or running as static build — fall back to Web Crypto PBKDF2
  }
  return hashWithWebCrypto(password);
}

async function verifyPasswordSecurely(password: string, storedHash: string): Promise<{ valid: boolean; error?: string }> {
  if (storedHash.startsWith('pbkdf2$')) {
    const valid = await verifyWithWebCrypto(password, storedHash);
    return { valid };
  }
  try {
    const res = await fetch('/api/auth/verify-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, storedHash }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { valid: false, error: 'Unable to reach the authentication server. Please refresh and try again.' };
    }
    const { valid } = (await res.json()) as { valid: boolean };
    return { valid };
  } catch {
    return { valid: false, error: 'Unable to reach the authentication server. Please refresh and try again.' };
  }
}

export interface ActiveSession {
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  designation: string;
  loginAt: string;
  expiresAt: number;
}

export interface RolePermissions {
  canManageUsers: boolean;
  canManageSettings: boolean;
  canManageExecutives: boolean;
  canManageServices: boolean;
  canViewConfidentialNotes: boolean;
  canViewReports: boolean;
  canViewAuditLogs: boolean;
  canUseAiDrafting: boolean;
  canApproveDocuments: boolean;
  canDeleteRecords: boolean;
}

export function getPermissionsForRole(role: UserRole): RolePermissions {
  switch (role) {
    case 'owner':
      return {
        canManageUsers: true,
        canManageSettings: true,
        canManageExecutives: true,
        canManageServices: true,
        canViewConfidentialNotes: true,
        canViewReports: true,
        canViewAuditLogs: true,
        canUseAiDrafting: true,
        canApproveDocuments: true,
        canDeleteRecords: true,
      };
    case 'advocate':
      return {
        canManageUsers: false,
        canManageSettings: false,
        canManageExecutives: false,
        canManageServices: false,
        canViewConfidentialNotes: true,
        canViewReports: true,
        canViewAuditLogs: false,
        canUseAiDrafting: true,
        canApproveDocuments: true,
        canDeleteRecords: false,
      };
    case 'executive':
      return {
        canManageUsers: false,
        canManageSettings: false,
        canManageExecutives: false,
        canManageServices: false,
        canViewConfidentialNotes: true,
        canViewReports: true,
        canViewAuditLogs: false,
        canUseAiDrafting: true,
        canApproveDocuments: true,
        canDeleteRecords: false,
      };
    case 'clerk':
      return {
        canManageUsers: false,
        canManageSettings: false,
        canManageExecutives: false,
        canManageServices: false,
        canViewConfidentialNotes: false,
        canViewReports: false,
        canViewAuditLogs: false,
        canUseAiDrafting: false,
        canApproveDocuments: false,
        canDeleteRecords: false,
      };
  }
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// AES-GCM Backup Encryption Helpers (Web Crypto)
async function deriveBackupKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: 100000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

interface PlcContextValue {
  state: PlcState;
  route: string;
  navigate: (to: string) => void;
  siteLang: 'en' | 'ur';
  setSiteLang: (lang: 'en' | 'ur') => void;
  session: ActiveSession | null;
  permissions: RolePermissions;
  aiConfigured: boolean | null;
  refreshHealth: () => Promise<void>;
  storageError: string | null;

  // Cloud Sync (Firebase Firestore — permanent public photos, executives & published blogs)
  cloudUser: User | null;
  cloudAuthReady: boolean;
  isCloudAdmin: boolean;
  cloudSyncing: boolean;
  cloudError: string | null;
  cloudErrorCode: string | null;
  cloudNotice: string | null;
  authorizedAdminEmails: AuthorizedAdminEmailEntry[];
  clearCloudMessages: () => void;
  signInCloudAdmin: () => Promise<void>;
  signOutCloudAdmin: () => Promise<void>;
  syncLocalAssetsToCloud: () => Promise<{
    mediaCount: number;
    execCount: number;
    blogCount: number;
    privateCount: number;
    diariesCount: number;
    clientsCount: number;
    casesCount: number;
  } | null>;
  refreshAuthorizedAdminEmails: () => Promise<void>;
  grantCloudAdminEmail: (email: string, label: string) => Promise<boolean>;
  revokeCloudAdminEmail: (email: string) => Promise<boolean>;

  // Auth
  loginWithSession: (session: ActiveSession) => void;
  logout: (reason?: string) => void;
  ensureOwnerPasswordConfigured: (fullName: string, email: string, password: string) => Promise<void>;
  verifyAndSignIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signInDemoRole: (role: UserRole) => void;
  addUser: (user: Omit<ChamberUser, 'id' | 'createdAt' | 'passwordHash'>, password: string) => Promise<void>;
  updateUser: (userId: string, patch: Partial<Pick<ChamberUser, 'fullName' | 'role' | 'designation' | 'active'>>) => void;
  deleteUser: (userId: string) => void;
  toggleUserActive: (userId: string) => void;

  // Audit
  logAction: (action: string, details: string, severity?: AuditLogEntry['severity']) => void;

  // Media & Public Content
  updateMedia: (patch: Partial<BrandMedia>) => void;
  addExecutive: (member: Omit<ExecutiveMember, 'id'>) => void;
  updateExecutive: (id: string, patch: Partial<ExecutiveMember>) => void;
  deleteExecutive: (id: string) => void;
  addService: (service: Omit<LegalService, 'id'>) => void;
  updateService: (id: string, patch: Partial<LegalService>) => void;
  removeService: (id: string) => void;
  saveBlog: (blog: Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => BlogPost;
  deleteBlog: (id: string) => void;
  togglePublishBlog: (id: string) => void;
  submitBlogComment: (entry: { blogId: string; blogTitle: string; authorName: string; question: string }) => BlogComment;
  updateBlogCommentStatus: (id: string, status: BlogComment['status']) => void;
  replyToBlogComment: (id: string, replyText: string) => void;
  deleteBlogComment: (id: string) => void;
  updateSettings: (patch: Partial<ChamberSettings>) => void;

  // Enquiries
  submitEnquiry: (entry: Omit<ContactEnquiry, 'id' | 'submittedAt' | 'status'>) => void;
  updateEnquiryStatus: (id: string, status: ContactEnquiry['status']) => void;
  deleteEnquiry: (id: string) => void;

  // Clients
  saveClient: (client: Omit<ClientRecord, 'id' | 'lastUpdated'> & { id?: string }) => ClientRecord;
  toggleArchiveClient: (id: string) => void;
  deleteClient: (id: string) => void;

  // Cases
  saveCase: (record: Omit<CaseRecord, 'id' | 'lastUpdated'> & { id?: string }) => CaseRecord;
  deleteCase: (id: string) => void;
  addCaseTimelineEntry: (caseId: string, stage: string, note: string) => void;
  deleteCaseTimelineEntry: (caseId: string, entryId: string) => void;

  // Hearings & Directory
  saveHearing: (hearing: Omit<HearingRecord, 'id'> & { id?: string }) => void;
  deleteHearing: (id: string) => void;
  saveCourt: (entry: Omit<CourtDirectoryEntry, 'id'> & { id?: string }) => void;
  removeCourt: (id: string) => void;
  saveJudge: (entry: Omit<JudgeDirectoryEntry, 'id'> & { id?: string }) => void;
  removeJudge: (id: string) => void;

  // Calendar & Diary
  saveCalendarEvent: (ev: Omit<CalendarEvent, 'id' | 'createdAt'> & { id?: string }) => void;
  deleteCalendarEvent: (id: string) => void;
  saveDiaryNote: (note: Omit<DailyDiaryNote, 'updatedAt' | 'updatedBy'>) => void;

  // Follow-ups
  saveFollowUp: (task: Omit<FollowUpTask, 'id' | 'createdAt'> & { id?: string }) => void;
  toggleFollowUpComplete: (id: string) => void;
  deleteFollowUp: (id: string) => void;

  // Documents
  saveLegalDocument: (
    docData: Omit<LegalDocumentRecord, 'id' | 'createdAt' | 'lastModified' | 'versions' | 'versionNumber'> & {
      id?: string;
      versionNote?: string;
      saveAsNewVersion?: boolean;
    }
  ) => LegalDocumentRecord;
  updateDocumentStatus: (id: string, status: LegalDocumentRecord['status']) => void;
  deleteLegalDocument: (id: string) => void;

  // Demo & Backup
  loadDemoRecords: () => void;
  clearPracticeRecords: () => void;
  exportEncryptedBackup: (passphrase: string) => Promise<void>;
  restoreEncryptedBackup: (fileText: string, passphrase: string) => Promise<{ ok: boolean; error?: string }>;
}

const PlcContext = createContext<PlcContextValue | null>(null);

function normalizeFounderExecutive(ex: ExecutiveMember): ExecutiveMember {
  const isLegacyFounder =
    ex.id === 'exec-sayed-shafayat' &&
    (ex.fullName.trim().toLowerCase() === 'advocate sayed shafayat' ||
      ex.designation.trim() === 'Founder / Owner — Pakistan Lawyers Company');
  if (!isLegacyFounder) return ex;
  return {
    ...ex,
    fullName: FOUNDER_FULL_NAME,
    designation: FOUNDER_DESIGNATION,
  };
}

function loadInitialState(): PlcState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialPlcState();
    const parsed = JSON.parse(raw) as Partial<PlcState>;
    const base = createInitialPlcState();
    const loadedExecs =
      Array.isArray(parsed.executives) && parsed.executives.length > 0
        ? parsed.executives.map(normalizeFounderExecutive)
        : base.executives;
    return {
      ...base,
      ...parsed,
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        officialWhatsapp: parsed.settings?.officialWhatsapp || base.settings.officialWhatsapp,
        officialPhone: parsed.settings?.officialPhone || base.settings.officialPhone,
      },
      media: { ...base.media, ...(parsed.media ?? {}) },
      blogs: Array.isArray(parsed.blogs) ? parsed.blogs : [],
      blogComments: Array.isArray(parsed.blogComments) ? parsed.blogComments : [],
      executives: loadedExecs,
      services: Array.isArray(parsed.services) ? parsed.services : base.services,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : base.auditLogs,
    };
  } catch {
    return createInitialPlcState();
  }
}

function loadInitialSession(): ActiveSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveSession;
    if (!parsed || typeof parsed.expiresAt !== 'number' || parsed.expiresAt < Date.now()) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export const PlcProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PlcState>(loadInitialState);
  const [session, setSession] = useState<ActiveSession | null>(loadInitialSession);
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [siteLang, setSiteLangState] = useState<'en' | 'ur'>(() => {
    try {
      return localStorage.getItem('plc_site_lang') === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudAuthReady, setCloudAuthReady] = useState(false);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudErrorCode, setCloudErrorCode] = useState<string | null>(null);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);
  const [authorizedAdminEmails, setAuthorizedAdminEmails] = useState<AuthorizedAdminEmailEntry[]>([]);

  const stateRef = useRef<PlcState>(state);
  const cloudUserRef = useRef<User | null>(cloudUser);
  const isCloudAdminRef = useRef<boolean>(isCloudAdmin);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    cloudUserRef.current = cloudUser;
  }, [cloudUser]);

  useEffect(() => {
    isCloudAdminRef.current = isCloudAdmin;
  }, [isCloudAdmin]);

  const formatCloudError = useCallback((err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed?.error) return parsed.error;
    } catch {
      // plain string error
    }
    return raw || 'Cloud sync failed. Please try again.';
  }, []);

  const clearCloudMessages = useCallback(() => {
    setCloudError(null);
    setCloudErrorCode(null);
    setCloudNotice(null);
  }, []);

  const checkIsCloudAdmin = useCallback(async (user: User): Promise<boolean> => {
    if (!user.emailVerified) return false;
    const email = user.email?.toLowerCase() || '';
    if (email === CLOUD_OWNER_EMAIL.toLowerCase()) return true;
    if (email && (await isEmailAuthorizedInCloud(email))) return true;
    try {
      const snap = await getDoc(doc(db, 'admins', user.uid));
      return snap.exists();
    } catch {
      return false;
    }
  }, []);

  const refreshAuthorizedAdminEmails = useCallback(async () => {
    if (!cloudUserRef.current || !isCloudAdminRef.current) return;
    try {
      const list = await listAuthorizedAdminEmails();
      setAuthorizedAdminEmails(list);
    } catch (err) {
      setCloudError(formatCloudError(err));
    }
  }, [formatCloudError]);

  const runCloudWrite = useCallback(
    (task: (uid: string) => Promise<void>, successMessage?: string) => {
      const user = cloudUserRef.current;
      if (!user || !isCloudAdminRef.current) return;
      setCloudSyncing(true);
      setCloudError(null);
      setCloudErrorCode(null);
      task(user.uid)
        .then(() => {
          if (successMessage) setCloudNotice(successMessage);
        })
        .catch((err) => {
          setCloudError(formatCloudError(err));
        })
        .finally(() => {
          setCloudSyncing(false);
        });
    },
    [formatCloudError]
  );

  const mergePrivateSnapshot = useCallback((snapshot: PrivatePracticeSnapshot) => {
    if (snapshot.totalLoaded === 0) return;
    const mergeById = <T extends { id: string }>(localArr: T[], cloudArr: T[]): T[] => {
      if (cloudArr.length === 0) return localArr;
      const cloudMap = new Map(cloudArr.map((item) => [item.id, item]));
      const updated = localArr.map((localItem) => {
        const cloudItem = cloudMap.get(localItem.id);
        if (!cloudItem) return localItem;
        cloudMap.delete(localItem.id);
        return { ...localItem, ...cloudItem };
      });
      return [...updated, ...Array.from(cloudMap.values())];
    };

    setState((prev) => {
      const mergedBlogs =
        snapshot.blogDrafts.length > 0
          ? mergeById(prev.blogs, snapshot.blogDrafts).sort(
              (a, b) =>
                Number(b.featured) - Number(a.featured) ||
                b.publishedDate.localeCompare(a.publishedDate)
            )
          : prev.blogs;

      return {
        ...prev,
        clients: mergeById(prev.clients, snapshot.clients),
        cases: mergeById(prev.cases, snapshot.cases),
        hearings: mergeById(prev.hearings, snapshot.hearings),
        calendarEvents: mergeById(prev.calendarEvents, snapshot.calendarEvents),
        diaryNotes:
          Object.keys(snapshot.diaryNotes).length > 0
            ? { ...prev.diaryNotes, ...snapshot.diaryNotes }
            : prev.diaryNotes,
        courts: mergeById(prev.courts, snapshot.courts),
        judges: mergeById(prev.judges, snapshot.judges),
        followUps: mergeById(prev.followUps, snapshot.followUps),
        documents: mergeById(prev.documents, snapshot.documents),
        enquiries: mergeById(prev.enquiries, snapshot.enquiries),
        services: mergeById(prev.services, snapshot.services),
        blogs: mergedBlogs,
        blogComments: mergeById(prev.blogComments, snapshot.blogComments),
      };
    });
  }, []);

  // Track Firebase Google Auth state for Cloud Admin sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCloudUser(user);
      if (!user) {
        setIsCloudAdmin(false);
        setAuthorizedAdminEmails([]);
        setCloudAuthReady(true);
        return;
      }
      const allowed = await checkIsCloudAdmin(user);
      setIsCloudAdmin(allowed);
      isCloudAdminRef.current = allowed;
      cloudUserRef.current = user;
      if (allowed) {
        listAuthorizedAdminEmails()
          .then(setAuthorizedAdminEmails)
          .catch(() => {
            // keep list empty on transient read failure
          });
        fetchPrivatePracticeSnapshot()
          .then(mergePrivateSnapshot)
          .catch(() => {
            // keep local state if private cloud fetch temporarily fails
          });
      } else {
        setAuthorizedAdminEmails([]);
      }
      setCloudAuthReady(true);
    });
    return () => unsub();
  }, [checkIsCloudAdmin, mergePrivateSnapshot]);

  // Load permanent public cloud media, executives, and published blogs once on mount
  useEffect(() => {
    let active = true;
    fetchPublicCloudSnapshot()
      .then((snapshot) => {
        if (!active) return;
        const hasMedia = Object.keys(snapshot.media).length > 0;
        const hasExecs = snapshot.executives.length > 0;
        const hasBlogs = snapshot.blogs.length > 0;
        const hasConsent = typeof snapshot.consentConfirmedForClientPhoto === 'boolean';
        if (!hasMedia && !hasExecs && !hasBlogs && !hasConsent) return;

        setState((prev) => {
          const mergedMedia = hasMedia ? { ...prev.media, ...snapshot.media } : prev.media;

          let mergedExecs = prev.executives;
          if (hasExecs) {
            const cloudById = new Map(snapshot.executives.map((ex) => [ex.id, ex]));
            const updatedLocal = prev.executives.map((localEx) => {
              const cloudEx = cloudById.get(localEx.id);
              if (!cloudEx) return localEx;
              cloudById.delete(localEx.id);
              return {
                ...localEx,
                ...cloudEx,
                secondaryPhotos: localEx.secondaryPhotos,
              };
            });
            const extraCloud = Array.from(cloudById.values());
            mergedExecs = [...updatedLocal, ...extraCloud]
              .map(normalizeFounderExecutive)
              .sort((a, b) => a.displayOrder - b.displayOrder);
          }

          let mergedBlogs = prev.blogs;
          if (hasBlogs) {
            const cloudBlogById = new Map(snapshot.blogs.map((b) => [b.id, b]));
            const updatedLocalBlogs = prev.blogs.map((localPost) => {
              const cloudPost = cloudBlogById.get(localPost.id);
              if (!cloudPost) return localPost;
              cloudBlogById.delete(localPost.id);
              return {
                ...localPost,
                ...cloudPost,
              };
            });
            const extraCloudBlogs = Array.from(cloudBlogById.values());
            mergedBlogs = [...updatedLocalBlogs, ...extraCloudBlogs].sort(
              (a, b) =>
                Number(b.featured) - Number(a.featured) ||
                b.publishedDate.localeCompare(a.publishedDate)
            );
          }

          const mergedSettings = hasConsent
            ? {
                ...prev.settings,
                consentConfirmedForClientPhoto: Boolean(snapshot.consentConfirmedForClientPhoto),
              }
            : prev.settings;

          return {
            ...prev,
            media: mergedMedia,
            executives: mergedExecs,
            blogs: mergedBlogs,
            settings: mergedSettings,
          };
        });
      })
      .catch((err) => {
        console.warn('Initial cloud snapshot load skipped:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  const signInCloudAdmin = useCallback(async () => {
    setCloudError(null);
    setCloudErrorCode(null);
    setCloudNotice(null);
    setCloudSyncing(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const allowed = await checkIsCloudAdmin(user);
      if (allowed) {
        setIsCloudAdmin(true);
        isCloudAdminRef.current = true;
        cloudUserRef.current = user;
        setCloudNotice(
          'Google Cloud Sync connected. Public photos/blogs AND private daily diaries/chamber records now save permanently.'
        );
        listAuthorizedAdminEmails()
          .then(setAuthorizedAdminEmails)
          .catch(() => {
            // ignore transient failure
          });
        fetchPrivatePracticeSnapshot()
          .then(mergePrivateSnapshot)
          .catch(() => {
            // ignore transient failure
          });
      } else {
        setIsCloudAdmin(false);
        setCloudError(
          `This Google account (${user.email || 'unknown'}) is not authorized yet. Sign in with ${CLOUD_OWNER_EMAIL} or ask the current admin to add this email under Client Handover.`
        );
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      setCloudErrorCode(code || null);
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setCloudError(
          `Domain not authorized in Firebase Console yet: ${host || 'current domain'}. Add it under Authentication → Settings → Authorized domains, then click Connect again.`
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setCloudError('Google sign-in popup was closed before completing.');
      } else {
        setCloudError(formatCloudError(err));
      }
    } finally {
      setCloudSyncing(false);
    }
  }, [checkIsCloudAdmin, formatCloudError, mergePrivateSnapshot]);

  const signOutCloudAdmin = useCallback(async () => {
    setCloudError(null);
    setCloudErrorCode(null);
    setCloudNotice(null);
    try {
      await signOut(auth);
      setIsCloudAdmin(false);
      setAuthorizedAdminEmails([]);
    } catch (err) {
      setCloudError(formatCloudError(err));
    }
  }, [formatCloudError]);

  const grantCloudAdminEmail = useCallback(
    async (email: string, label: string): Promise<boolean> => {
      const user = cloudUserRef.current;
      if (!user || !isCloudAdminRef.current) {
        setCloudError('Connect as an authorized Cloud Admin first.');
        return false;
      }
      setCloudSyncing(true);
      setCloudError(null);
      setCloudNotice(null);
      try {
        const entry = await addAuthorizedAdminEmail(email, label, user.uid);
        setAuthorizedAdminEmails((prev) => {
          const filtered = prev.filter((item) => item.email !== entry.email);
          return [...filtered, entry].sort((a, b) => a.email.localeCompare(b.email));
        });
        setCloudNotice(
          `Handover access granted to ${entry.email}. They can now click "Connect Google Cloud Sync" with their own Google account.`
        );
        return true;
      } catch (err) {
        setCloudError(formatCloudError(err));
        return false;
      } finally {
        setCloudSyncing(false);
      }
    },
    [formatCloudError]
  );

  const revokeCloudAdminEmail = useCallback(
    async (email: string): Promise<boolean> => {
      const user = cloudUserRef.current;
      if (!user || !isCloudAdminRef.current) return false;
      setCloudSyncing(true);
      setCloudError(null);
      setCloudNotice(null);
      try {
        await removeAuthorizedAdminEmail(email);
        setAuthorizedAdminEmails((prev) => prev.filter((item) => item.email !== email));
        setCloudNotice(`Removed cloud sync access for ${email}.`);
        return true;
      } catch (err) {
        setCloudError(formatCloudError(err));
        return false;
      } finally {
        setCloudSyncing(false);
      }
    },
    [formatCloudError]
  );

  const syncLocalAssetsToCloud = useCallback(async () => {
    const user = cloudUserRef.current;
    if (!user || !isCloudAdminRef.current) {
      setCloudError(`Connect Google Cloud Sync with ${CLOUD_OWNER_EMAIL} first.`);
      return null;
    }
    setCloudSyncing(true);
    setCloudError(null);
    setCloudNotice(null);
    try {
      const publicRes = await syncAllLocalPublicAssetsToCloud(stateRef.current, user.uid);
      const privateRes = await syncAllPrivatePracticeToCloud(stateRef.current, user.uid);
      setCloudNotice(
        `Synced permanently to Firebase Cloud: ${publicRes.mediaCount} photos, ${publicRes.execCount} profiles, ${publicRes.blogCount} published blogs, ${privateRes.diariesCount} daily diaries, ${privateRes.clientsCount} clients, ${privateRes.casesCount} cases (${privateRes.totalSynced} private records total).`
      );
      return {
        ...publicRes,
        privateCount: privateRes.totalSynced,
        diariesCount: privateRes.diariesCount,
        clientsCount: privateRes.clientsCount,
        casesCount: privateRes.casesCount,
      };
    } catch (err) {
      setCloudError(formatCloudError(err));
      return null;
    } finally {
      setCloudSyncing(false);
    }
  }, [formatCloudError]);

  const setSiteLang = useCallback((lang: 'en' | 'ur') => {
    setSiteLangState(lang);
    try {
      localStorage.setItem('plc_site_lang', lang);
    } catch {
      // ignore storage errors
    }
  }, []);

  const navigate = useCallback((to: string) => {
    const clean = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname !== clean) {
      window.history.pushState({}, '', clean);
    }
    setRoute(clean);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Hidden owner shortcut: Ctrl+Shift+L (or Cmd+Shift+L) opens private portal login
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        navigate('/plc-portal/login');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Persist state to localStorage safely
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageError(null);
    } catch {
      setStorageError(
        'Local browser storage is nearly full (often caused by large uploaded images). Remove an extra image or export an encrypted backup.'
      );
    }
  }, [state]);

  // Persist session in sessionStorage (cleared when browser tab closes)
  useEffect(() => {
    if (session) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, [session]);

  // Auto session expiry check
  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => {
      if (Date.now() > session.expiresAt) {
        setSession(null);
        setState((prev) => ({
          ...prev,
          auditLogs: [
            {
              id: makeId('log'),
              timestamp: new Date().toISOString(),
              actor: session.fullName,
              role: session.role,
              action: 'Session Expired',
              details: 'Session automatically terminated after configured inactivity period.',
              severity: 'warning' as const,
            },
            ...prev.auditLogs,
          ].slice(0, 300),
        }));
      }
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [session]);

  // Server health check for AI availability
  const refreshHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setAiConfigured(Boolean(data.aiConfigured));
      } else {
        setAiConfigured(false);
      }
    } catch {
      setAiConfigured(false);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const appendLog = useCallback(
    (
      prev: PlcState,
      action: string,
      details: string,
      severity: AuditLogEntry['severity'] = 'info',
      actorOverride?: string,
      roleOverride?: AuditLogEntry['role']
    ): AuditLogEntry[] => {
      const entry: AuditLogEntry = {
        id: makeId('log'),
        timestamp: new Date().toISOString(),
        actor: actorOverride ?? session?.fullName ?? 'Public Visitor',
        role: roleOverride ?? session?.role ?? 'public',
        action,
        details,
        severity,
      };
      return [entry, ...prev.auditLogs].slice(0, 300);
    },
    [session]
  );

  const logAction = useCallback(
    (action: string, details: string, severity: AuditLogEntry['severity'] = 'info') => {
      setState((prev) => ({ ...prev, auditLogs: appendLog(prev, action, details, severity) }));
    },
    [appendLog]
  );

  const permissions = useMemo(
    () => getPermissionsForRole(session?.role ?? 'clerk'),
    [session?.role]
  );

  const loginWithSession = useCallback(
    (nextSession: ActiveSession) => {
      setSession(nextSession);
      setState((prev) => ({
        ...prev,
        auditLogs: appendLog(
          prev,
          'User Login',
          `Authenticated as ${nextSession.role.toUpperCase()} (${nextSession.email}).`,
          'security',
          nextSession.fullName,
          nextSession.role
        ),
      }));
    },
    [appendLog]
  );

  const logout = useCallback(
    (reason = 'Signed out manually.') => {
      if (session) {
        setState((prev) => ({
          ...prev,
          auditLogs: appendLog(prev, 'User Logout', reason, 'info', session.fullName, session.role),
        }));
      }
      setSession(null);
      navigate('/plc-portal/login');
    },
    [appendLog, navigate, session]
  );

  const ensureOwnerPasswordConfigured = useCallback(
    async (fullName: string, email: string, password: string) => {
      const hash = await hashPasswordSecurely(password);
      const now = new Date().toISOString();
      const newOwner: ChamberUser = {
        id: makeId('usr'),
        fullName: fullName.trim() || FOUNDER_FULL_NAME,
        email: email.trim().toLowerCase(),
        role: 'owner',
        designation: FOUNDER_DESIGNATION,
        passwordHash: hash,
        active: true,
        mfaEnabled: false,
        createdAt: now,
        lastLoginAt: now,
      };
      setState((prev) => ({
        ...prev,
        users: [...prev.users.filter((u) => u.email !== newOwner.email), newOwner],
        auditLogs: appendLog(prev, 'Owner Account Initialised', `Super Admin account configured for ${newOwner.email}.`, 'security', newOwner.fullName, 'owner'),
      }));
      loginWithSession({
        userId: newOwner.id,
        fullName: newOwner.fullName,
        email: newOwner.email,
        role: 'owner',
        designation: newOwner.designation,
        loginAt: now,
        expiresAt: Date.now() + state.settings.sessionTimeoutMinutes * 60_000,
      });
    },
    [appendLog, loginWithSession, state.settings.sessionTimeoutMinutes]
  );

  const verifyAndSignIn = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const normalized = email.trim().toLowerCase();
      const user = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user || !user.active) {
        setState((prev) => ({
          ...prev,
          auditLogs: appendLog(prev, 'Access Denied', `Failed login attempt for ${normalized || 'empty email'}.`, 'security', 'Unknown', 'public'),
        }));
        return { ok: false, error: 'Account not found or access has been revoked.' };
      }
      const verification = await verifyPasswordSecurely(password, user.passwordHash);
      if (verification.error) return { ok: false, error: verification.error };
      const { valid } = verification;
      if (!valid) {
        setState((prev) => ({
          ...prev,
          auditLogs: appendLog(prev, 'Access Denied', `Invalid password attempt for ${normalized}.`, 'security', user.fullName, user.role),
        }));
        return { ok: false, error: 'Invalid password. Please try again.' };
      }
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === user.id ? { ...u, lastLoginAt: now } : u)),
      }));
      loginWithSession({
        userId: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        designation: user.designation,
        loginAt: now,
        expiresAt: Date.now() + state.settings.sessionTimeoutMinutes * 60_000,
      });
      return { ok: true };
    },
    [appendLog, loginWithSession, state.settings.sessionTimeoutMinutes, state.users]
  );

  const signInDemoRole = useCallback(
    (role: UserRole) => {
      const profiles: Record<UserRole, { name: string; designation: string; email: string }> = {
        owner: {
          name: FOUNDER_FULL_NAME,
          designation: FOUNDER_DESIGNATION,
          email: 'owner@plc.local',
        },
        advocate: {
          name: 'Muhammad Iftikhar Khan',
          designation: 'Advocate High Court',
          email: 'advocate@plc.local',
        },
        executive: {
          name: 'Mian Waqar Nazir',
          designation: 'Executive Member — Advocate High Court',
          email: 'executive@plc.local',
        },
        clerk: {
          name: 'Chamber Clerk (Demo Session)',
          designation: 'Clerk / Assistant — Restricted Access',
          email: 'clerk@plc.local',
        },
      };
      const chosen = profiles[role];
      loginWithSession({
        userId: `session-${role}`,
        fullName: chosen.name,
        email: chosen.email,
        role,
        designation: chosen.designation,
        loginAt: new Date().toISOString(),
        expiresAt: Date.now() + state.settings.sessionTimeoutMinutes * 60_000,
      });
    },
    [loginWithSession, state.settings.sessionTimeoutMinutes]
  );

  const addUser = useCallback(
    async (userData: Omit<ChamberUser, 'id' | 'createdAt' | 'passwordHash'>, password: string) => {
      const hash = await hashPasswordSecurely(password);
      const newUser: ChamberUser = {
        ...userData,
        email: userData.email.trim().toLowerCase(),
        id: makeId('usr'),
        passwordHash: hash,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        auditLogs: appendLog(prev, 'User Created', `Added ${newUser.fullName} (${newUser.role}).`, 'security'),
      }));
    },
    [appendLog]
  );

  const updateUser = useCallback(
    (userId: string, patch: Partial<Pick<ChamberUser, 'fullName' | 'role' | 'designation' | 'active'>>) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
        auditLogs: appendLog(prev, 'User Updated', `Updated account ${userId}.`, 'security'),
      }));
    },
    [appendLog]
  );

  const deleteUser = useCallback(
    (userId: string) => {
      setState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        const remainingOwners = prev.users.filter((u) => u.role === 'owner' && u.id !== userId && u.active);
        if (target?.role === 'owner' && remainingOwners.length === 0) return prev;
        return {
          ...prev,
          users: prev.users.filter((u) => u.id !== userId),
          auditLogs: appendLog(prev, 'User Deleted', `Deleted user account ${target?.email || userId}.`, 'warning'),
        };
      });
    },
    [appendLog]
  );

  const toggleUserActive = useCallback(
    (userId: string) => {
      setState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        return {
          ...prev,
          users: prev.users.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)),
          auditLogs: appendLog(
            prev,
            'Access Updated',
            `${target?.active ? 'Revoked' : 'Restored'} access for ${target?.fullName || userId}.`,
            'security'
          ),
        };
      });
    },
    [appendLog]
  );

  const updateMedia = useCallback(
    (patch: Partial<BrandMedia>) => {
      setState((prev) => ({
        ...prev,
        media: { ...prev.media, ...patch },
        auditLogs: appendLog(prev, 'Brand Media Updated', `Updated ${Object.keys(patch).join(', ')}.`, 'info'),
      }));
      const entries = Object.entries(patch) as Array<[keyof BrandMedia, string | undefined]>;
      const validEntries = entries.filter(([key]) => BRAND_MEDIA_KEYS.includes(key));
      if (validEntries.length > 0) {
        runCloudWrite(async (uid) => {
          for (const [key, val] of validEntries) {
            if (val) {
              await savePublicMediaToCloud(key, val, uid);
            } else {
              await deletePublicMediaFromCloud(key);
            }
          }
        }, 'Photo permanently saved to cloud for every visitor.');
      }
    },
    [appendLog, runCloudWrite]
  );

  const addExecutive = useCallback(
    (member: Omit<ExecutiveMember, 'id'>) => {
      const next: ExecutiveMember = { ...member, id: makeId('exec') };
      setState((prev) => ({
        ...prev,
        executives: [...prev.executives, next],
        auditLogs: appendLog(prev, 'Executive Added', `Added ${next.fullName} (${next.designation}).`, 'info'),
      }));
      runCloudWrite(
        (uid) => savePublicExecutiveToCloud(next, uid),
        'Executive profile saved to cloud.'
      );
    },
    [appendLog, runCloudWrite]
  );

  const updateExecutive = useCallback(
    (id: string, patch: Partial<ExecutiveMember>) => {
      const existing = stateRef.current.executives.find((ex) => ex.id === id);
      const merged = existing ? { ...existing, ...patch } : null;
      setState((prev) => ({
        ...prev,
        executives: prev.executives.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)),
        auditLogs: appendLog(prev, 'Executive Profile Updated', `Updated profile ID ${id}.`, 'info'),
      }));
      if (merged) {
        runCloudWrite(
          (uid) => savePublicExecutiveToCloud(merged, uid),
          patch.photoDataUrl !== undefined ? 'Executive portrait saved permanently to cloud.' : undefined
        );
      }
    },
    [appendLog, runCloudWrite]
  );

  const deleteExecutive = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.executives.find((ex) => ex.id === id);
        return {
          ...prev,
          executives: prev.executives.filter((ex) => ex.id !== id),
          auditLogs: appendLog(prev, 'Executive Removed', `Removed ${target?.fullName || id}.`, 'warning'),
        };
      });
      runCloudWrite(() => deletePublicExecutiveFromCloud(id));
    },
    [appendLog, runCloudWrite]
  );

  const addService = useCallback(
    (service: Omit<LegalService, 'id'>) => {
      const next: LegalService = { ...service, id: makeId('svc') };
      setState((prev) => ({
        ...prev,
        services: [...prev.services, next],
        auditLogs: appendLog(prev, 'Service Added', `Added practice area: ${next.title} (${next.status}).`),
      }));
      runCloudWrite((uid) => savePrivateItemToCloud('services', next.id, next, uid));
    },
    [appendLog, runCloudWrite]
  );

  const updateService = useCallback(
    (id: string, patch: Partial<LegalService>) => {
      const existing = stateRef.current.services.find((s) => s.id === id);
      const merged = existing ? { ...existing, ...patch } : null;
      setState((prev) => ({
        ...prev,
        services: prev.services.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        auditLogs: appendLog(prev, 'Service Updated', `Updated practice area ${id}.`),
      }));
      if (merged) {
        runCloudWrite((uid) => savePrivateItemToCloud('services', merged.id, merged, uid));
      }
    },
    [appendLog, runCloudWrite]
  );

  const removeService = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        services: prev.services.filter((s) => s.id !== id),
        auditLogs: appendLog(prev, 'Service Removed', `Removed practice area ${id}.`, 'warning'),
      }));
      runCloudWrite(() => deletePrivateItemFromCloud('services', id));
    },
    [appendLog, runCloudWrite]
  );

  const saveBlog = useCallback(
    (data: Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): BlogPost => {
      const now = new Date().toISOString();
      const existing = data.id ? stateRef.current.blogs.find((b) => b.id === data.id) : undefined;
      const record: BlogPost = {
        ...data,
        id: existing?.id ?? makeId('blog'),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        blogs: existing
          ? prev.blogs.map((b) => (b.id === record.id ? record : b))
          : [record, ...prev.blogs],
        auditLogs: appendLog(
          prev,
          existing ? 'Blog Article Updated' : 'Blog Article Created',
          `"${record.title}" (${record.published ? 'Published' : 'Draft'}).`
        ),
      }));
      if (record.published) {
        runCloudWrite(async (uid) => {
          await savePublicBlogToCloud(record, uid);
          if (existing && !existing.published) {
            await deletePrivateItemFromCloud('blogDrafts', record.id);
          }
        }, 'Published article and cover photo saved permanently to cloud.');
      } else {
        runCloudWrite(async (uid) => {
          await savePrivateItemToCloud('blogDrafts', record.id, record, uid);
          if (existing?.published) {
            await deletePublicBlogFromCloud(record.id);
          }
        }, 'Blog draft saved securely to private cloud.');
      }
      return record;
    },
    [appendLog, runCloudWrite]
  );

  const deleteBlog = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        blogs: prev.blogs.filter((b) => b.id !== id),
        blogComments: prev.blogComments.filter((c) => c.blogId !== id),
        auditLogs: appendLog(prev, 'Blog Article Deleted', `Deleted article ${id}.`, 'warning'),
      }));
      runCloudWrite(async () => {
        await deletePublicBlogFromCloud(id);
        await deletePrivateItemFromCloud('blogDrafts', id);
      });
    },
    [appendLog, runCloudWrite]
  );

  const togglePublishBlog = useCallback(
    (id: string) => {
      const target = stateRef.current.blogs.find((b) => b.id === id);
      const nextPub = !target?.published;
      const updatedAt = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        blogs: prev.blogs.map((b) =>
          b.id === id ? { ...b, published: nextPub, updatedAt } : b
        ),
        auditLogs: appendLog(
          prev,
          nextPub ? 'Blog Article Published' : 'Blog Article Unpublished',
          `"${target?.title || id}" is now ${nextPub ? 'live on /blogs' : 'hidden as draft'}.`
        ),
      }));
      if (target) {
        const updatedRecord = { ...target, published: nextPub, updatedAt };
        if (nextPub) {
          runCloudWrite(async (uid) => {
            await savePublicBlogToCloud(updatedRecord, uid);
            await deletePrivateItemFromCloud('blogDrafts', id);
          }, 'Article published permanently to cloud.');
        } else {
          runCloudWrite(async (uid) => {
            await deletePublicBlogFromCloud(id);
            await savePrivateItemToCloud('blogDrafts', id, updatedRecord, uid);
          }, 'Article moved to private cloud drafts.');
        }
      }
    },
    [appendLog, runCloudWrite]
  );

  const submitBlogComment = useCallback(
    (entry: { blogId: string; blogTitle: string; authorName: string; question: string }): BlogComment => {
      const sanitize = (str: string, max: number) =>
        str.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
      const comment: BlogComment = {
        id: makeId('cmt'),
        blogId: entry.blogId,
        blogTitle: sanitize(entry.blogTitle, 200),
        authorName: sanitize(entry.authorName, 60) || 'Visitor',
        question: entry.question.replace(/[<>]/g, '').trim().slice(0, 800),
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        blogComments: [comment, ...prev.blogComments],
        auditLogs: [
          {
            id: makeId('log'),
            timestamp: new Date().toISOString(),
            actor: comment.authorName,
            role: 'public' as const,
            action: 'Blog Comment Submitted',
            details: `Pending moderation on "${comment.blogTitle}".`,
            severity: 'info' as const,
          },
          ...prev.auditLogs,
        ].slice(0, 300),
      }));
      return comment;
    },
    []
  );

  const updateBlogCommentStatus = useCallback(
    (id: string, status: BlogComment['status']) => {
      const target = stateRef.current.blogComments.find((c) => c.id === id);
      const updated = target ? { ...target, status } : null;
      setState((prev) => ({
        ...prev,
        blogComments: prev.blogComments.map((c) => (c.id === id ? { ...c, status } : c)),
        auditLogs: appendLog(prev, 'Blog Comment Moderated', `Comment ${id} marked ${status}.`),
      }));
      if (updated) {
        runCloudWrite((uid) => savePrivateItemToCloud('blogComments', updated.id, updated, uid));
      }
    },
    [appendLog, runCloudWrite]
  );

  const replyToBlogComment = useCallback(
    (id: string, replyText: string) => {
      const clean = replyText.replace(/[<>]/g, '').trim().slice(0, 1200);
      const target = stateRef.current.blogComments.find((c) => c.id === id);
      const updated: BlogComment | null = target
        ? {
            ...target,
            advocateReply: clean || undefined,
            repliedBy: clean ? session?.fullName ?? 'PLC Advocate' : undefined,
            repliedAt: clean ? new Date().toISOString() : undefined,
            status: clean ? 'approved' : target.status,
          }
        : null;
      setState((prev) => ({
        ...prev,
        blogComments: prev.blogComments.map((c) =>
          c.id === id && updated ? updated : c
        ),
        auditLogs: appendLog(prev, 'Blog Comment Replied', `Advocate reply saved for comment ${id}.`),
      }));
      if (updated) {
        runCloudWrite((uid) => savePrivateItemToCloud('blogComments', updated.id, updated, uid));
      }
    },
    [appendLog, runCloudWrite, session?.fullName]
  );

  const deleteBlogComment = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        blogComments: prev.blogComments.filter((c) => c.id !== id),
        auditLogs: appendLog(prev, 'Blog Comment Deleted', `Deleted comment ${id}.`, 'warning'),
      }));
      runCloudWrite(() => deletePrivateItemFromCloud('blogComments', id));
    },
    [appendLog, runCloudWrite]
  );

  const updateSettings = useCallback(
    (patch: Partial<ChamberSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
        auditLogs: appendLog(prev, 'Settings Updated', `Updated chamber configuration: ${Object.keys(patch).join(', ')}.`, 'info'),
      }));
      if (typeof patch.consentConfirmedForClientPhoto === 'boolean') {
        runCloudWrite((uid) =>
          savePublicSettingsToCloud(Boolean(patch.consentConfirmedForClientPhoto), uid)
        );
      }
    },
    [appendLog, runCloudWrite]
  );

  const submitEnquiry = useCallback(
    (entry: Omit<ContactEnquiry, 'id' | 'submittedAt' | 'status'>) => {
      const full: ContactEnquiry = {
        ...entry,
        id: makeId('enq'),
        submittedAt: new Date().toISOString(),
        status: 'New',
      };
      setState((prev) => ({
        ...prev,
        enquiries: [full, ...prev.enquiries],
        auditLogs: appendLog(prev, 'Consultation Enquiry Received', `New consultation enquiry logged from ${full.fullName} (${full.city}).`, 'info', 'Public Website', 'public'),
      }));
      // Only write directly to private cloud if an authorized Cloud Admin is currently connected
      runCloudWrite((uid) => savePrivateItemToCloud('enquiries', full.id, full, uid));
    },
    [appendLog, runCloudWrite]
  );

  const updateEnquiryStatus = useCallback(
    (id: string, status: ContactEnquiry['status']) => {
      const target = stateRef.current.enquiries.find((e) => e.id === id);
      const updated = target ? { ...target, status } : null;
      setState((prev) => ({
        ...prev,
        enquiries: prev.enquiries.map((e) => (e.id === id ? { ...e, status } : e)),
        auditLogs: appendLog(prev, 'Enquiry Status Changed', `Enquiry ${id} marked ${status}.`),
      }));
      if (updated) {
        runCloudWrite((uid) => savePrivateItemToCloud('enquiries', updated.id, updated, uid));
      }
    },
    [appendLog, runCloudWrite]
  );

  const deleteEnquiry = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        enquiries: prev.enquiries.filter((e) => e.id !== id),
        auditLogs: appendLog(prev, 'Enquiry Deleted', `Deleted enquiry ${id}.`, 'warning'),
      }));
      runCloudWrite(() => deletePrivateItemFromCloud('enquiries', id));
    },
    [appendLog, runCloudWrite]
  );

  const saveClient = useCallback(
    (clientData: Omit<ClientRecord, 'id' | 'lastUpdated'> & { id?: string }): ClientRecord => {
      const now = new Date().toISOString();
      const record: ClientRecord = {
        ...clientData,
        id: clientData.id ?? makeId('cli'),
        lastUpdated: now,
      };
      setState((prev) => {
        const exists = prev.clients.some((c) => c.id === record.id);
        return {
          ...prev,
          clients: exists ? prev.clients.map((c) => (c.id === record.id ? record : c)) : [record, ...prev.clients],
          auditLogs: appendLog(
            prev,
            exists ? 'Client Record Updated' : 'Client Record Created',
            `${record.fullName} — Case ${record.caseNumber || 'Unassigned'}.`
          ),
        };
      });
      runCloudWrite(
        (uid) => savePrivateItemToCloud('clients', record.id, record, uid),
        'Client record saved securely to Firebase Cloud.'
      );
      return record;
    },
    [appendLog, runCloudWrite]
  );

  const toggleArchiveClient = useCallback(
    (id: string) => {
      const target = stateRef.current.clients.find((c) => c.id === id);
      const updated = target
        ? { ...target, archived: !target.archived, lastUpdated: new Date().toISOString() }
        : null;
      setState((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === id && updated ? updated : c)),
        auditLogs: appendLog(
          prev,
          target?.archived ? 'Client Restored' : 'Client Archived',
          `${target?.fullName || id} archive state updated.`
        ),
      }));
      if (updated) {
        runCloudWrite((uid) => savePrivateItemToCloud('clients', updated.id, updated, uid));
      }
    },
    [appendLog, runCloudWrite]
  );

  const deleteClient = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.clients.find((c) => c.id === id);
        return {
          ...prev,
          clients: prev.clients.filter((c) => c.id !== id),
          auditLogs: appendLog(prev, 'Client Deleted', `Deleted client ${target?.fullName || id}.`, 'warning'),
        };
      });
      runCloudWrite(() => deletePrivateItemFromCloud('clients', id));
    },
    [appendLog, runCloudWrite]
  );

  const saveCase = useCallback(
    (caseData: Omit<CaseRecord, 'id' | 'lastUpdated'> & { id?: string }): CaseRecord => {
      const now = new Date().toISOString();
      const record: CaseRecord = {
        ...caseData,
        id: caseData.id ?? makeId('case'),
        lastUpdated: now,
      };
      setState((prev) => {
        const exists = prev.cases.some((c) => c.id === record.id);
        const oldStatus = prev.cases.find((c) => c.id === record.id)?.status;
        const action = !exists
          ? 'Case Created'
          : oldStatus !== record.status
            ? 'Case Status Changed'
            : 'Case Updated';
        return {
          ...prev,
          cases: exists ? prev.cases.map((c) => (c.id === record.id ? record : c)) : [record, ...prev.cases],
          auditLogs: appendLog(
            prev,
            action,
            `${record.caseNumber || 'No Case No.'} — ${record.caseTitle} (${record.status}).`
          ),
        };
      });
      runCloudWrite(
        (uid) => savePrivateItemToCloud('cases', record.id, record, uid),
        'Case record saved securely to Firebase Cloud.'
      );
      return record;
    },
    [appendLog, runCloudWrite]
  );

  const deleteCase = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.cases.find((c) => c.id === id);
        return {
          ...prev,
          cases: prev.cases.filter((c) => c.id !== id),
          auditLogs: appendLog(prev, 'Case Deleted', `Deleted case ${target?.caseTitle || id}.`, 'warning'),
        };
      });
      runCloudWrite(() => deletePrivateItemFromCloud('cases', id));
    },
    [appendLog, runCloudWrite]
  );

  const addCaseTimelineEntry = useCallback(
    (caseId: string, stage: string, note: string) => {
      const existing = stateRef.current.cases.find((c) => c.id === caseId);
      const updated: CaseRecord | null = existing
        ? {
            ...existing,
            lastUpdated: new Date().toISOString(),
            timeline: [
              ...existing.timeline,
              {
                id: makeId('tl'),
                date: new Date().toISOString().slice(0, 10),
                stage,
                note,
                actor: session?.fullName ?? 'Authorised Staff',
              },
            ],
          }
        : null;
      setState((prev) => ({
        ...prev,
        cases: prev.cases.map((c) => (c.id === caseId && updated ? updated : c)),
        auditLogs: appendLog(prev, 'Case Timeline Updated', `${stage} added to case ${caseId}.`),
      }));
      if (updated) {
        runCloudWrite((uid) => savePrivateItemToCloud('cases', updated.id, updated, uid));
      }
    },
    [appendLog, runCloudWrite, session?.fullName]
  );

  const deleteCaseTimelineEntry = useCallback(
    (caseId: string, entryId: string) => {
      const existing = stateRef.current.cases.find((c) => c.id === caseId);
      const updated: CaseRecord | null = existing
        ? {
            ...existing,
            lastUpdated: new Date().toISOString(),
            timeline: existing.timeline.filter((item) => item.id !== entryId),
          }
        : null;
      setState((prev) => ({
        ...prev,
        cases: prev.cases.map((c) => (c.id === caseId && updated ? updated : c)),
        auditLogs: appendLog(prev, 'Case Timeline Entry Removed', `Removed timeline entry ${entryId} from case ${caseId}.`, 'warning'),
      }));
      if (updated) {
        runCloudWrite((uid) => savePrivateItemToCloud('cases', updated.id, updated, uid));
      }
    },
    [appendLog, runCloudWrite]
  );

  const saveHearing = useCallback(
    (hearingData: Omit<HearingRecord, 'id'> & { id?: string }) => {
      const record: HearingRecord = { ...hearingData, id: hearingData.id ?? makeId('hrg') };
      setState((prev) => {
        const exists = prev.hearings.some((h) => h.id === record.id);
        return {
          ...prev,
          hearings: exists ? prev.hearings.map((h) => (h.id === record.id ? record : h)) : [record, ...prev.hearings],
          auditLogs: appendLog(prev, exists ? 'Hearing Updated' : 'Hearing Scheduled', `${record.caseNumber} on ${record.hearingDate} (${record.courtName || 'Court TBD'}).`),
        };
      });
      runCloudWrite(
        (uid) => savePrivateItemToCloud('hearings', record.id, record, uid),
        'Hearing saved securely to Firebase Cloud.'
      );
    },
    [appendLog, runCloudWrite]
  );

  const deleteHearing = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        hearings: prev.hearings.filter((h) => h.id !== id),
        auditLogs: appendLog(prev, 'Hearing Deleted', `Deleted hearing record ${id}.`, 'warning'),
      }));
      runCloudWrite(() => deletePrivateItemFromCloud('hearings', id));
    },
    [appendLog, runCloudWrite]
  );

  const saveCourt = useCallback(
    (entry: Omit<CourtDirectoryEntry, 'id'> & { id?: string }) => {
      const record: CourtDirectoryEntry = { ...entry, id: entry.id ?? makeId('crt') };
      setState((prev) => {
        const exists = prev.courts.some((c) => c.id === record.id);
        return {
          ...prev,
          courts: exists ? prev.courts.map((c) => (c.id === record.id ? record : c)) : [record, ...prev.courts],
          auditLogs: appendLog(prev, 'Court Directory Updated', `${record.courtName} (${record.bench || 'General'}).`),
        };
      });
      runCloudWrite((uid) => savePrivateItemToCloud('courts', record.id, record, uid));
    },
    [appendLog, runCloudWrite]
  );

  const removeCourt = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        courts: prev.courts.filter((c) => c.id !== id),
        auditLogs: appendLog(prev, 'Court Entry Removed', `Removed court ${id}.`, 'warning'),
      }));
      runCloudWrite(() => deletePrivateItemFromCloud('courts', id));
    },
    [appendLog, runCloudWrite]
  );

  const saveJudge = useCallback(
    (entry: Omit<JudgeDirectoryEntry, 'id'> & { id?: string }) => {
      const record: JudgeDirectoryEntry = { ...entry, id: entry.id ?? makeId('jdg') };
      setState((prev) => {
        const exists = prev.judges.some((j) => j.id === record.id);
        return {
          ...prev,
          judges: exists ? prev.judges.map((j) => (j.id === record.id ? record : j)) : [record, ...prev.judges],
          auditLogs: appendLog(prev, 'Judge Directory Updated', `${record.judgeName} — ${record.courtName}.`),
        };
      });
      runCloudWrite((uid) => savePrivateItemToCloud('judges', record.id, record, uid));
    },
    [appendLog, runCloudWrite]
  );

  const removeJudge = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        judges: prev.judges.filter((j) => j.id !== id),
        auditLogs: appendLog(prev, 'Judge Entry Removed', `Removed judge entry ${id}.`, 'warning'),
      }));
      runCloudWrite(() => deletePrivateItemFromCloud('judges', id));
    },
    [appendLog, runCloudWrite]
  );

  const saveCalendarEvent = useCallback(
    (evData: Omit<CalendarEvent, 'id' | 'createdAt'> & { id?: string }) => {
      const now = new Date().toISOString();
      const existing = evData.id
        ? stateRef.current.calendarEvents.find((e) => e.id === evData.id)
        : undefined;
      const record: CalendarEvent = {
        ...evData,
        id: existing?.id ?? makeId('ev'),
        createdAt: existing?.createdAt ?? now,
      };
      setState((prev) => ({
        ...prev,
        calendarEvents: existing
          ? prev.calendarEvents.map((e) => (e.id === record.id ? record : e))
          : [record, ...prev.calendarEvents],
        auditLogs: appendLog(prev, existing ? 'Calendar Event Updated' : 'Appointment / Event Scheduled', `${record.eventType}: ${record.title} on ${record.date} ${record.startTime}.`),
      }));
      runCloudWrite(
        (uid) => savePrivateItemToCloud('calendarEvents', record.id, record, uid),
        'Calendar event saved securely to Firebase Cloud.'
      );
    },
    [appendLog, runCloudWrite]
  );

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
        auditLogs: appendLog(prev, 'Calendar Event Removed', `Removed event ${id}.`, 'warning'),
      }));
      runCloudWrite(() => deletePrivateItemFromCloud('calendarEvents', id));
    },
    [appendLog, runCloudWrite]
  );

  const saveDiaryNote = useCallback(
    (note: Omit<DailyDiaryNote, 'updatedAt' | 'updatedBy'>) => {
      const fullNote: DailyDiaryNote = {
        ...note,
        updatedBy: session?.fullName ?? 'Authorised Staff',
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        diaryNotes: {
          ...prev.diaryNotes,
          [note.date]: fullNote,
        },
        auditLogs: appendLog(prev, 'Daily Diary Updated', `Updated daily diary record for ${note.date}.`),
      }));
      runCloudWrite(
        (uid) => savePrivateItemToCloud('diaryNotes', fullNote.date, fullNote, uid),
        `Daily diary for ${fullNote.date} saved permanently to Firebase Cloud.`
      );
    },
    [appendLog, runCloudWrite, session?.fullName]
  );

  const saveFollowUp = useCallback(
    (taskData: Omit<FollowUpTask, 'id' | 'createdAt'> & { id?: string }) => {
      const now = new Date().toISOString();
      const existing = taskData.id
        ? stateRef.current.followUps.find((t) => t.id === taskData.id)
        : undefined;
      const record: FollowUpTask = {
        ...taskData,
        id: existing?.id ?? makeId('fu'),
        createdAt: existing?.createdAt ?? now,
      };
      setState((prev) => ({
        ...prev,
        followUps: existing
          ? prev.followUps.map((t) => (t.id === record.id ? record : t))
          : [record, ...prev.followUps],
        auditLogs: appendLog(prev, existing ? 'Follow-up Updated' : 'Follow-up Created', `${record.title} (Due ${record.dueDate}).`),
      }));
      runCloudWrite((uid) => savePrivateItemToCloud('followUps', record.id, record, uid));
    },
    [appendLog, runCloudWrite]
  );

  const toggleFollowUpComplete = useCallback(
    (id: string) => {
      const target = stateRef.current.followUps.find((t) => t.id === id);
      const updated = target ? { ...target, completed: !target.completed } : null;
      setState((prev) => ({
        ...prev,
        followUps: prev.followUps.map((t) => (t.id === id && updated ? updated : t)),
        auditLogs: appendLog(prev, 'Reminder Completed', `${target?.title || id} marked ${target?.completed ? 'pending' : 'completed'}.`),
      }));
      if (updated) {
        runCloudWrite((uid) => savePrivateItemToCloud('followUps', updated.id, updated, uid));
      }
    },
    [appendLog, runCloudWrite]
  );

  const deleteFollowUp = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        followUps: prev.followUps.filter((t) => t.id !== id),
        auditLogs: appendLog(prev, 'Follow-up Deleted', `Deleted follow-up ${id}.`, 'warning'),
      }));
      runCloudWrite(() => deletePrivateItemFromCloud('followUps', id));
    },
    [appendLog, runCloudWrite]
  );

  const saveLegalDocument = useCallback(
    (
      docData: Omit<LegalDocumentRecord, 'id' | 'createdAt' | 'lastModified' | 'versions' | 'versionNumber'> & {
        id?: string;
        versionNote?: string;
        saveAsNewVersion?: boolean;
      }
    ): LegalDocumentRecord => {
      const now = new Date().toISOString();
      const actor = session?.fullName ?? docData.createdBy ?? 'Advocate';
      const existing = docData.id
        ? stateRef.current.documents.find((d) => d.id === docData.id)
        : undefined;

      const resultDoc: LegalDocumentRecord = !existing
        ? {
            id: makeId('doc'),
            title: docData.title,
            clientId: docData.clientId,
            clientName: docData.clientName,
            caseId: docData.caseId,
            caseNumber: docData.caseNumber,
            language: docData.language,
            documentType: docData.documentType,
            content: docData.content,
            status: docData.status,
            versionNumber: 1,
            versions: [
              {
                version: 1,
                content: docData.content,
                savedAt: now,
                savedBy: actor,
                note: docData.versionNote || 'Initial draft saved',
              },
            ],
            createdBy: actor,
            createdAt: now,
            lastModified: now,
            aiGenerated: docData.aiGenerated,
            redactedUsed: docData.redactedUsed,
          }
        : (() => {
            const nextVer = docData.saveAsNewVersion ? existing.versionNumber + 1 : existing.versionNumber;
            const nextVersions = docData.saveAsNewVersion
              ? [
                  ...existing.versions,
                  {
                    version: nextVer,
                    content: docData.content,
                    savedAt: now,
                    savedBy: actor,
                    note: docData.versionNote || `Saved as v${nextVer}`,
                  },
                ]
              : existing.versions.map((v) =>
                  v.version === existing.versionNumber
                    ? { ...v, content: docData.content, savedAt: now, savedBy: actor }
                    : v
                );
            return {
              ...existing,
              title: docData.title,
              clientId: docData.clientId,
              clientName: docData.clientName,
              caseId: docData.caseId,
              caseNumber: docData.caseNumber,
              language: docData.language,
              documentType: docData.documentType,
              content: docData.content,
              status: docData.status,
              versionNumber: nextVer,
              versions: nextVersions,
              lastModified: now,
            };
          })();

      setState((prev) => ({
        ...prev,
        documents: existing
          ? prev.documents.map((d) => (d.id === resultDoc.id ? resultDoc : d))
          : [resultDoc, ...prev.documents],
        auditLogs: appendLog(
          prev,
          !existing ? 'Draft Created' : docData.saveAsNewVersion ? 'Draft Version Saved' : 'Draft Updated',
          !existing
            ? `Saved legal document "${resultDoc.title}" (${resultDoc.language.toUpperCase()} v1).`
            : `"${resultDoc.title}" saved as v${resultDoc.versionNumber}.`
        ),
      }));

      runCloudWrite(
        (uid) => savePrivateItemToCloud('documents', resultDoc.id, resultDoc, uid),
        `Legal document "${resultDoc.title}" saved securely to Firebase Cloud.`
      );

      return resultDoc;
    },
    [appendLog, runCloudWrite, session?.fullName]
  );

  const updateDocumentStatus = useCallback(
    (id: string, status: LegalDocumentRecord['status']) => {
      const target = stateRef.current.documents.find((d) => d.id === id);
      const updated = target ? { ...target, status, lastModified: new Date().toISOString() } : null;
      setState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) => (d.id === id && updated ? updated : d)),
        auditLogs: appendLog(
          prev,
          status === 'Approved' ? 'Draft Approved' : 'Document Status Updated',
          `"${target?.title || id}" marked ${status}.`
        ),
      }));
      if (updated) {
        runCloudWrite((uid) => savePrivateItemToCloud('documents', updated.id, updated, uid));
      }
    },
    [appendLog, runCloudWrite]
  );

  const deleteLegalDocument = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.documents.find((d) => d.id === id);
        return {
          ...prev,
          documents: prev.documents.filter((d) => d.id !== id),
          auditLogs: appendLog(prev, 'Document Deleted', `Deleted document "${target?.title || id}".`, 'warning'),
        };
      });
      runCloudWrite(() => deletePrivateItemFromCloud('documents', id));
    },
    [appendLog, runCloudWrite]
  );

  const loadDemoRecords = useCallback(() => {
    const demo = createAnonymizedDemoRecords();
    setState((prev) => ({
      ...prev,
      ...demo,
      auditLogs: appendLog(prev, 'Anonymized Demo Data Loaded', 'Loaded clearly marked anonymized sample entries for local testing.', 'info'),
    }));
  }, [appendLog]);

  const clearPracticeRecords = useCallback(() => {
    setState((prev) => ({
      ...prev,
      clients: [],
      cases: [],
      hearings: [],
      calendarEvents: [],
      diaryNotes: {},
      courts: [],
      judges: [],
      followUps: [],
      documents: [],
      isDemoDataLoaded: false,
      auditLogs: appendLog(prev, 'Practice Records Cleared', 'All local practice records cleared from browser storage.', 'warning'),
    }));
  }, [appendLog]);

  const exportEncryptedBackup = useCallback(
    async (passphrase: string) => {
      if (passphrase.length < 6) {
        throw new Error('Choose a backup passphrase of at least 6 characters.');
      }
      const enc = new TextEncoder();
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveBackupKey(passphrase, salt);
      const cipher = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        enc.encode(JSON.stringify(state))
      );
      const envelope = {
        format: 'PLC-ENCRYPTED-BACKUP-V1',
        createdAt: new Date().toISOString(),
        salt: bytesToBase64(salt),
        iv: bytesToBase64(iv),
        ciphertext: bytesToBase64(new Uint8Array(cipher)),
      };
      const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `plc-backup-${new Date().toISOString().slice(0, 10)}.plcenc.json`;
      a.click();
      URL.revokeObjectURL(url);
      logAction('Encrypted Backup Exported', 'AES-GCM encrypted practice backup downloaded.', 'security');
    },
    [logAction, state]
  );

  const restoreEncryptedBackup = useCallback(
    async (fileText: string, passphrase: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const envelope = JSON.parse(fileText) as {
          format?: string;
          salt?: string;
          iv?: string;
          ciphertext?: string;
        };
        if (envelope.format !== 'PLC-ENCRYPTED-BACKUP-V1' || !envelope.salt || !envelope.iv || !envelope.ciphertext) {
          return { ok: false, error: 'Selected file is not a valid PLC encrypted backup.' };
        }
        const key = await deriveBackupKey(passphrase, base64ToBytes(envelope.salt));
        const plain = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: base64ToBytes(envelope.iv) as unknown as BufferSource },
          key,
          base64ToBytes(envelope.ciphertext) as unknown as BufferSource
        );
        const restored = JSON.parse(new TextDecoder().decode(plain)) as PlcState;
        setState((prev) => ({
          ...createInitialPlcState(),
          ...restored,
          auditLogs: appendLog(prev, 'Encrypted Backup Restored', 'Successfully decrypted and restored PLC workspace snapshot.', 'security'),
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Decryption failed. Verify your passphrase and backup file.' };
      }
    },
    [appendLog]
  );

  const value: PlcContextValue = {
    state,
    route,
    navigate,
    siteLang,
    setSiteLang,
    session,
    permissions,
    aiConfigured,
    refreshHealth,
    storageError,
    cloudUser,
    cloudAuthReady,
    isCloudAdmin,
    cloudSyncing,
    cloudError,
    cloudErrorCode,
    cloudNotice,
    authorizedAdminEmails,
    clearCloudMessages,
    signInCloudAdmin,
    signOutCloudAdmin,
    syncLocalAssetsToCloud,
    refreshAuthorizedAdminEmails,
    grantCloudAdminEmail,
    revokeCloudAdminEmail,
    loginWithSession,
    logout,
    ensureOwnerPasswordConfigured,
    verifyAndSignIn,
    signInDemoRole,
    addUser,
    updateUser,
    deleteUser,
    toggleUserActive,
    logAction,
    updateMedia,
    addExecutive,
    updateExecutive,
    deleteExecutive,
    addService,
    updateService,
    removeService,
    saveBlog,
    deleteBlog,
    togglePublishBlog,
    submitBlogComment,
    updateBlogCommentStatus,
    replyToBlogComment,
    deleteBlogComment,
    updateSettings,
    submitEnquiry,
    updateEnquiryStatus,
    deleteEnquiry,
    saveClient,
    toggleArchiveClient,
    deleteClient,
    saveCase,
    deleteCase,
    addCaseTimelineEntry,
    deleteCaseTimelineEntry,
    saveHearing,
    deleteHearing,
    saveCourt,
    removeCourt,
    saveJudge,
    removeJudge,
    saveCalendarEvent,
    deleteCalendarEvent,
    saveDiaryNote,
    saveFollowUp,
    toggleFollowUpComplete,
    deleteFollowUp,
    saveLegalDocument,
    updateDocumentStatus,
    deleteLegalDocument,
    loadDemoRecords,
    clearPracticeRecords,
    exportEncryptedBackup,
    restoreEncryptedBackup,
  };

  return <PlcContext.Provider value={value}>{children}</PlcContext.Provider>;
};

export function usePlc(): PlcContextValue {
  const ctx = useContext(PlcContext);
  if (!ctx) throw new Error('usePlc must be used within PlcProvider');
  return ctx;
}
