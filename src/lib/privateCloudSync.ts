import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import type {
  BlogComment,
  BlogPost,
  CalendarEvent,
  CaseRecord,
  ClientRecord,
  ContactEnquiry,
  CourtDirectoryEntry,
  DailyDiaryNote,
  FollowUpTask,
  HearingRecord,
  JudgeDirectoryEntry,
  LegalDocumentRecord,
  LegalService,
  PlcState,
} from '../types/plc';
import { db, handleFirestoreError, OperationType } from './firebase';

export type PrivateBucket =
  | 'clients'
  | 'cases'
  | 'hearings'
  | 'calendarEvents'
  | 'diaryNotes'
  | 'courts'
  | 'judges'
  | 'followUps'
  | 'documents'
  | 'enquiries'
  | 'services'
  | 'blogDrafts'
  | 'blogComments';

const ALL_BUCKETS: PrivateBucket[] = [
  'clients',
  'cases',
  'hearings',
  'calendarEvents',
  'diaryNotes',
  'courts',
  'judges',
  'followUps',
  'documents',
  'enquiries',
  'services',
  'blogDrafts',
  'blogComments',
];

const MAX_PAYLOAD_CHARS = 650_000;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `item_${Date.now()}`;
}

export interface PrivatePracticeSnapshot {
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
  services: LegalService[];
  blogDrafts: BlogPost[];
  blogComments: BlogComment[];
  totalLoaded: number;
}

export async function savePrivateItemToCloud(
  bucket: PrivateBucket,
  rawId: string,
  record: unknown,
  uid: string
): Promise<void> {
  const id = sanitizeId(rawId);
  const path = `privatePractice/${bucket}/items/${id}`;
  const payloadJson = JSON.stringify(record);
  if (payloadJson.length > MAX_PAYLOAD_CHARS) {
    throw new Error(`Record ${id} in ${bucket} exceeds the cloud size limit.`);
  }
  try {
    await setDoc(doc(db, 'privatePractice', bucket, 'items', id), {
      id,
      payloadJson,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePrivateItemFromCloud(
  bucket: PrivateBucket,
  rawId: string
): Promise<void> {
  const id = sanitizeId(rawId);
  const path = `privatePractice/${bucket}/items/${id}`;
  try {
    await deleteDoc(doc(db, 'privatePractice', bucket, 'items', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function fetchBucket<T>(bucket: PrivateBucket): Promise<T[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'privatePractice', bucket, 'items'), limit(500))
    );
    const out: T[] = [];
    snap.forEach((d) => {
      const data = d.data();
      if (typeof data.payloadJson === 'string') {
        try {
          out.push(JSON.parse(data.payloadJson) as T);
        } catch {
          // ignore malformed record
        }
      }
    });
    return out;
  } catch (err) {
    console.warn(`Private cloud fetch skipped for ${bucket}:`, err);
    return [];
  }
}

export async function fetchPrivatePracticeSnapshot(): Promise<PrivatePracticeSnapshot> {
  const [
    clients,
    cases,
    hearings,
    calendarEvents,
    diaryList,
    courts,
    judges,
    followUps,
    documents,
    enquiries,
    services,
    blogDrafts,
    blogComments,
  ] = await Promise.all(ALL_BUCKETS.map((b) => fetchBucket<unknown>(b)));

  const diaryNotes: Record<string, DailyDiaryNote> = {};
  (diaryList as DailyDiaryNote[]).forEach((entry) => {
    if (entry && typeof entry.date === 'string' && entry.date) {
      diaryNotes[entry.date] = entry;
    }
  });

  const totalLoaded =
    clients.length +
    cases.length +
    hearings.length +
    calendarEvents.length +
    Object.keys(diaryNotes).length +
    courts.length +
    judges.length +
    followUps.length +
    documents.length +
    enquiries.length +
    services.length +
    blogDrafts.length +
    blogComments.length;

  return {
    clients: clients as ClientRecord[],
    cases: cases as CaseRecord[],
    hearings: hearings as HearingRecord[],
    calendarEvents: calendarEvents as CalendarEvent[],
    diaryNotes,
    courts: courts as CourtDirectoryEntry[],
    judges: judges as JudgeDirectoryEntry[],
    followUps: followUps as FollowUpTask[],
    documents: documents as LegalDocumentRecord[],
    enquiries: enquiries as ContactEnquiry[],
    services: services as LegalService[],
    blogDrafts: blogDrafts as BlogPost[],
    blogComments: blogComments as BlogComment[],
    totalLoaded,
  };
}

export async function syncAllPrivatePracticeToCloud(
  state: PlcState,
  uid: string
): Promise<{ totalSynced: number; diariesCount: number; clientsCount: number; casesCount: number }> {
  let totalSynced = 0;

  for (const item of state.clients) {
    await savePrivateItemToCloud('clients', item.id, item, uid);
    totalSynced += 1;
  }
  for (const item of state.cases) {
    await savePrivateItemToCloud('cases', item.id, item, uid);
    totalSynced += 1;
  }
  for (const item of state.hearings) {
    await savePrivateItemToCloud('hearings', item.id, item, uid);
    totalSynced += 1;
  }
  for (const item of state.calendarEvents) {
    await savePrivateItemToCloud('calendarEvents', item.id, item, uid);
    totalSynced += 1;
  }
  const diaryEntries = Object.values(state.diaryNotes);
  for (const entry of diaryEntries) {
    await savePrivateItemToCloud('diaryNotes', entry.date, entry, uid);
    totalSynced += 1;
  }
  for (const item of state.courts) {
    await savePrivateItemToCloud('courts', item.id, item, uid);
    totalSynced += 1;
  }
  for (const item of state.judges) {
    await savePrivateItemToCloud('judges', item.id, item, uid);
    totalSynced += 1;
  }
  for (const item of state.followUps) {
    await savePrivateItemToCloud('followUps', item.id, item, uid);
    totalSynced += 1;
  }
  for (const item of state.documents) {
    await savePrivateItemToCloud('documents', item.id, item, uid);
    totalSynced += 1;
  }
  for (const item of state.enquiries) {
    await savePrivateItemToCloud('enquiries', item.id, item, uid);
    totalSynced += 1;
  }
  for (const item of state.services) {
    await savePrivateItemToCloud('services', item.id, item, uid);
    totalSynced += 1;
  }
  for (const item of state.blogs) {
    if (!item.published) {
      await savePrivateItemToCloud('blogDrafts', item.id, item, uid);
      totalSynced += 1;
    }
  }
  for (const item of state.blogComments) {
    await savePrivateItemToCloud('blogComments', item.id, item, uid);
    totalSynced += 1;
  }

  return {
    totalSynced,
    diariesCount: diaryEntries.length,
    clientsCount: state.clients.length,
    casesCount: state.cases.length,
  };
}
