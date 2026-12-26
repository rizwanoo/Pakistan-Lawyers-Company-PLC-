import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import type { BlogPost, BrandMedia, ExecutiveMember, PlcState } from '../types/plc';
import { db, handleFirestoreError, OperationType, testConnection } from './firebase';
import { ensureCloudSafeDataUrl } from './imageCompression';

export const BRAND_MEDIA_KEYS: Array<keyof BrandMedia> = [
  'logoDataUrl',
  'ownerGownPhotoUrl',
  'ownerHeroPhotoUrl',
  'ownerChamberPhotoUrl',
  'ownerPodiumPhotoUrl',
  'clientInteractionPhotoUrl',
];

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `doc_${Date.now()}`;
}

export interface PublicCloudSnapshot {
  media: Partial<BrandMedia>;
  executives: ExecutiveMember[];
  blogs: BlogPost[];
  consentConfirmedForClientPhoto?: boolean;
}

export async function fetchPublicCloudSnapshot(): Promise<PublicCloudSnapshot> {
  await testConnection();

  const media: Partial<BrandMedia> = {};
  const executives: ExecutiveMember[] = [];
  const blogs: BlogPost[] = [];
  let consentConfirmedForClientPhoto: boolean | undefined = undefined;

  try {
    const mediaSnap = await getDocs(query(collection(db, 'publicMedia'), limit(20)));
    mediaSnap.forEach((d) => {
      const data = d.data();
      const key = data.slotKey as keyof BrandMedia;
      if (BRAND_MEDIA_KEYS.includes(key) && typeof data.dataUrl === 'string' && data.dataUrl) {
        media[key] = data.dataUrl;
      }
    });
  } catch (err) {
    console.warn('Cloud media fetch skipped:', err);
  }

  try {
    const execSnap = await getDocs(
      query(collection(db, 'publicExecutives'), where('visible', '==', true), limit(40))
    );
    execSnap.forEach((d) => {
      const data = d.data();
      executives.push({
        id: String(data.id || d.id),
        fullName: String(data.fullName || ''),
        designation: String(data.designation || 'Advocate'),
        shortBio: String(data.shortBio || ''),
        verifiedDetails: Array.isArray(data.verifiedDetails)
          ? data.verifiedDetails.filter((v: unknown): v is string => typeof v === 'string').slice(0, 12)
          : [],
        displayOrder: Number(data.displayOrder ?? 1),
        visible: Boolean(data.visible),
        isFounder: Boolean(data.isFounder),
        photoDataUrl: typeof data.photoDataUrl === 'string' && data.photoDataUrl ? data.photoDataUrl : undefined,
      });
    });
    executives.sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (err) {
    console.warn('Cloud executives fetch skipped:', err);
  }

  try {
    const blogSnap = await getDocs(
      query(collection(db, 'publicBlogs'), where('published', '==', true), limit(60))
    );
    blogSnap.forEach((d) => {
      const data = d.data();
      const publishDate = String(data.publishDate || new Date().toISOString().slice(0, 10));
      blogs.push({
        id: String(data.id || d.id),
        title: String(data.titleEn || ''),
        titleUr: String(data.titleUr || ''),
        category: String(data.category || 'Legal Update'),
        authorName: String(data.author || 'PLC Chambers'),
        publishedDate: publishDate,
        excerpt: String(data.excerptEn || ''),
        excerptUr: String(data.excerptUr || ''),
        content: String(data.bodyEn || ''),
        contentUr: String(data.bodyUr || ''),
        coverImageDataUrl:
          typeof data.coverImageUrl === 'string' && data.coverImageUrl
            ? data.coverImageUrl
            : undefined,
        featured: Boolean(data.featured),
        published: Boolean(data.published),
        createdAt: publishDate,
        updatedAt: publishDate,
      });
    });
    blogs.sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
  } catch (err) {
    console.warn('Cloud blogs fetch skipped:', err);
  }

  try {
    const settingsSnap = await getDoc(doc(db, 'publicSettings', 'chamber'));
    if (settingsSnap.exists()) {
      const data = settingsSnap.data();
      if (typeof data.consentConfirmedForClientPhoto === 'boolean') {
        consentConfirmedForClientPhoto = data.consentConfirmedForClientPhoto;
      }
    }
  } catch (err) {
    console.warn('Cloud settings fetch skipped:', err);
  }

  return { media, executives, blogs, consentConfirmedForClientPhoto };
}

export async function savePublicMediaToCloud(
  slotKey: keyof BrandMedia,
  rawDataUrl: string,
  uid: string
): Promise<void> {
  const path = `publicMedia/${slotKey}`;
  try {
    const dataUrl = await ensureCloudSafeDataUrl(rawDataUrl, slotKey === 'logoDataUrl' ? 600 : 960);
    await setDoc(doc(db, 'publicMedia', slotKey), {
      slotKey,
      dataUrl,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePublicMediaFromCloud(slotKey: keyof BrandMedia): Promise<void> {
  const path = `publicMedia/${slotKey}`;
  try {
    await deleteDoc(doc(db, 'publicMedia', slotKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePublicExecutiveToCloud(exec: ExecutiveMember, uid: string): Promise<void> {
  const id = sanitizeDocId(exec.id);
  const path = `publicExecutives/${id}`;
  try {
    const photoDataUrl = exec.photoDataUrl ? await ensureCloudSafeDataUrl(exec.photoDataUrl, 860) : '';
    const details = (exec.verifiedDetails || []).slice(0, 12).map((s) => String(s).slice(0, 240));
    await setDoc(doc(db, 'publicExecutives', id), {
      id,
      fullName: exec.fullName.trim().slice(0, 160),
      designation: (exec.designation.trim() || 'Advocate').slice(0, 180),
      shortBio: (exec.shortBio || '').slice(0, 1200),
      verifiedDetails: details,
      displayOrder: Math.max(0, Math.min(999, Number(exec.displayOrder) || 1)),
      visible: Boolean(exec.visible),
      isFounder: Boolean(exec.isFounder),
      photoDataUrl,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePublicExecutiveFromCloud(execId: string): Promise<void> {
  const id = sanitizeDocId(execId);
  const path = `publicExecutives/${id}`;
  try {
    await deleteDoc(doc(db, 'publicExecutives', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePublicBlogToCloud(post: BlogPost, uid: string): Promise<void> {
  const id = sanitizeDocId(post.id);
  const path = `publicBlogs/${id}`;
  try {
    let coverImageUrl = '';
    if (post.coverImageDataUrl) {
      if (post.coverImageDataUrl.startsWith('data:')) {
        coverImageUrl = await ensureCloudSafeDataUrl(post.coverImageDataUrl, 900);
      } else if (/^https?:\/\/[^\s]+$/.test(post.coverImageDataUrl.trim())) {
        coverImageUrl = post.coverImageDataUrl.trim().slice(0, 500);
      }
    }
    const safePublishDate = (post.publishedDate || new Date().toISOString().slice(0, 10)).slice(0, 40);
    await setDoc(doc(db, 'publicBlogs', id), {
      id,
      titleEn: (post.title || '').slice(0, 240),
      titleUr: (post.titleUr || '').slice(0, 240),
      category: (post.category || 'Legal Update').slice(0, 120),
      author: (post.authorName || 'PLC Chambers').slice(0, 140),
      publishDate: safePublishDate,
      excerptEn: (post.excerpt || '').slice(0, 1000),
      excerptUr: (post.excerptUr || '').slice(0, 1000),
      bodyEn: (post.content || '').slice(0, 20000),
      bodyUr: (post.contentUr || '').slice(0, 20000),
      coverImageUrl,
      featured: Boolean(post.featured),
      published: Boolean(post.published),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePublicBlogFromCloud(blogId: string): Promise<void> {
  const id = sanitizeDocId(blogId);
  const path = `publicBlogs/${id}`;
  try {
    await deleteDoc(doc(db, 'publicBlogs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePublicSettingsToCloud(
  consentConfirmedForClientPhoto: boolean,
  uid: string
): Promise<void> {
  const path = 'publicSettings/chamber';
  try {
    await setDoc(doc(db, 'publicSettings', 'chamber'), {
      consentConfirmedForClientPhoto: Boolean(consentConfirmedForClientPhoto),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncAllLocalPublicAssetsToCloud(
  state: PlcState,
  uid: string
): Promise<{ mediaCount: number; execCount: number; blogCount: number }> {
  let mediaCount = 0;
  let execCount = 0;
  let blogCount = 0;

  for (const key of BRAND_MEDIA_KEYS) {
    const val = state.media[key];
    if (val) {
      await savePublicMediaToCloud(key, val, uid);
      mediaCount += 1;
    }
  }

  for (const exec of state.executives) {
    await savePublicExecutiveToCloud(exec, uid);
    execCount += 1;
  }

  for (const post of state.blogs) {
    if (post.published) {
      await savePublicBlogToCloud(post, uid);
      blogCount += 1;
    }
  }

  await savePublicSettingsToCloud(state.settings.consentConfirmedForClientPhoto, uid);

  return { mediaCount, execCount, blogCount };
}

export interface AuthorizedAdminEmailEntry {
  email: string;
  label: string;
}

const EMAIL_ID_REGEX = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;

export function normalizeAdminEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidAdminEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 200 && EMAIL_ID_REGEX.test(email);
}

export async function isEmailAuthorizedInCloud(rawEmail: string): Promise<boolean> {
  const email = normalizeAdminEmail(rawEmail);
  if (!isValidAdminEmail(email)) return false;
  try {
    const snap = await getDoc(doc(db, 'adminEmails', email));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function listAuthorizedAdminEmails(): Promise<AuthorizedAdminEmailEntry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'adminEmails'), limit(50)));
    const items: AuthorizedAdminEmailEntry[] = [];
    snap.forEach((d) => {
      const data = d.data();
      const email = normalizeAdminEmail(String(data.email || d.id));
      if (email) {
        items.push({
          email,
          label: String(data.label || 'Authorized Admin'),
        });
      }
    });
    items.sort((a, b) => a.email.localeCompare(b.email));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'adminEmails');
  }
}

export async function addAuthorizedAdminEmail(
  rawEmail: string,
  label: string,
  uid: string
): Promise<AuthorizedAdminEmailEntry> {
  const email = normalizeAdminEmail(rawEmail);
  if (!isValidAdminEmail(email)) {
    throw new Error('Please enter a valid Google email address (e.g., client@gmail.com).');
  }
  const cleanLabel = (label.trim() || 'Client Admin').slice(0, 120);
  const path = `adminEmails/${email}`;
  try {
    await setDoc(doc(db, 'adminEmails', email), {
      email,
      label: cleanLabel,
      addedBy: uid,
      createdAt: serverTimestamp(),
    });
    return { email, label: cleanLabel };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAuthorizedAdminEmail(rawEmail: string): Promise<void> {
  const email = normalizeAdminEmail(rawEmail);
  if (!isValidAdminEmail(email)) return;
  const path = `adminEmails/${email}`;
  try {
    await deleteDoc(doc(db, 'adminEmails', email));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

