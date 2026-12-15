import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from '../lib/firebase';
import {
  Article,
  ArticleStatus,
  AuditLogEntry,
  BroadcastConfig,
  FeedbackStatus,
  FeedbackTip,
  Language,
  OwnerUser,
  StreamHealthResult,
} from '../types';
import { ALL_CATEGORIES } from '../lib/newsEngine';
import { DEFAULT_BROADCAST_CONFIG, SAMPLE_ARTICLES } from '../data/seedCatalog';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function mapArticleDoc(id: string, data: Record<string, unknown>): Article {
  return {
    id,
    title: String(data.title || ''),
    summary: String(data.summary || ''),
    content: String(data.content || ''),
    category: (data.category as Article['category']) || 'sri_lanka',
    language: (data.language as Language) || 'ta',
    mediaUrl: data.mediaUrl ? String(data.mediaUrl) : undefined,
    mediaType: (data.mediaType as Article['mediaType']) || 'none',
    videoUrl: data.videoUrl ? String(data.videoUrl) : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    status: (data.status as ArticleStatus) || 'draft',
    isBreaking: Boolean(data.isBreaking),
    isFeatured: Boolean(data.isFeatured),
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || 'AM PM NEWS MEDIA'),
    views: Number(data.views || 0),
    shares: Number(data.shares || 0),
    publishedAt: data.publishedAt ? tsToIso(data.publishedAt) : null,
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

export async function verifyOwnerWithBackend(): Promise<{ isOwner: boolean; uid: string; email: string }> {
  const user = auth.currentUser;
  if (!user) {
    return { isOwner: false, uid: '', email: '' };
  }
  const idToken = await user.getIdToken();
  const res = await fetch('/api/admin/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (!res.ok) {
    return { isOwner: false, uid: user.uid, email: user.email || '' };
  }
  const data = (await res.json()) as { isOwner: boolean; uid: string; email: string };
  return data;
}

export async function syncOwnerOnSignIn(preferredLanguage: Language): Promise<OwnerUser> {
  const user = auth.currentUser;
  if (!user) throw new Error('No authenticated user');

  const verified = await verifyOwnerWithBackend();
  const profile: OwnerUser = {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Owner',
    email: user.email || '',
    photoURL: user.photoURL || undefined,
    isOwner: verified.isOwner,
    preferredLanguage,
  };

  if (verified.isOwner) {
    try {
      await setDoc(doc(db, 'owner', user.uid), {
        uid: user.uid,
        displayName: profile.displayName.slice(0, 100),
        photoURL: (profile.photoURL || '').slice(0, 1000),
        preferredLanguage,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `owner/${user.uid}`);
    }
  }

  return profile;
}

export async function fetchPublishedArticles(): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapArticleDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOwnerArticles(): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapArticleDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveArticle(
  articleInput: Omit<Article, 'createdAt' | 'updatedAt' | 'views' | 'shares'>,
  isNew: boolean,
  owner: OwnerUser
): Promise<void> {
  if (!owner.isOwner) throw new Error('Unauthorized: Single owner access required.');
  const path = `articles/${articleInput.id}`;
  const docRef = doc(db, 'articles', articleInput.id);

  try {
    if (isNew) {
      await setDoc(docRef, {
        id: articleInput.id,
        title: articleInput.title.trim().slice(0, 200),
        summary: articleInput.summary.trim().slice(0, 500),
        content: articleInput.content.trim().slice(0, 40000),
        category: articleInput.category,
        language: articleInput.language,
        mediaUrl: (articleInput.mediaUrl || '').slice(0, 1000),
        mediaType: articleInput.mediaType,
        videoUrl: (articleInput.videoUrl || '').slice(0, 1000),
        tags: articleInput.tags.slice(0, 10).map((t) => t.slice(0, 40)),
        status: articleInput.status,
        isBreaking: articleInput.isBreaking,
        isFeatured: articleInput.isFeatured,
        authorId: owner.uid,
        authorName: (articleInput.authorName || owner.displayName).slice(0, 100),
        views: 0,
        shares: 0,
        publishedAt: articleInput.status === 'published' ? serverTimestamp() : null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(owner, 'article_created', 'article', articleInput.id, `${articleInput.status}: ${articleInput.title.slice(0, 80)}`);
    } else {
      await updateDoc(docRef, {
        title: articleInput.title.trim().slice(0, 200),
        summary: articleInput.summary.trim().slice(0, 500),
        content: articleInput.content.trim().slice(0, 40000),
        category: articleInput.category,
        language: articleInput.language,
        mediaUrl: (articleInput.mediaUrl || '').slice(0, 1000),
        mediaType: articleInput.mediaType,
        videoUrl: (articleInput.videoUrl || '').slice(0, 1000),
        tags: articleInput.tags.slice(0, 10).map((t) => t.slice(0, 40)),
        status: articleInput.status,
        isBreaking: articleInput.isBreaking,
        isFeatured: articleInput.isFeatured,
        authorName: (articleInput.authorName || owner.displayName).slice(0, 100),
        publishedAt: articleInput.status === 'published' ? serverTimestamp() : null,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(owner, 'article_updated', 'article', articleInput.id, `${articleInput.status}: ${articleInput.title.slice(0, 80)}`);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeArticle(articleId: string, title: string, owner: OwnerUser): Promise<void> {
  if (!owner.isOwner) throw new Error('Unauthorized');
  const path = `articles/${articleId}`;
  try {
    await deleteDoc(doc(db, 'articles', articleId));
    await writeAuditLog(owner, 'article_deleted', 'article', articleId, title.slice(0, 120));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function incrementArticleMetric(articleId: string, field: 'views' | 'shares'): Promise<void> {
  try {
    await updateDoc(doc(db, 'articles', articleId), { [field]: increment(1) });
  } catch {
    // Non-blocking counter for sample or offline reads
  }
}

export async function fetchBroadcastConfig(): Promise<BroadcastConfig> {
  const path = 'broadcastConfig/live';
  try {
    const snap = await getDoc(doc(db, 'broadcastConfig', 'live'));
    if (!snap.exists()) return DEFAULT_BROADCAST_CONFIG;
    const d = snap.data();
    return {
      tvEnabled: Boolean(d.tvEnabled),
      tvTitle: String(d.tvTitle || DEFAULT_BROADCAST_CONFIG.tvTitle),
      tvStreamUrl: String(d.tvStreamUrl || ''),
      tvBackupUrl: d.tvBackupUrl ? String(d.tvBackupUrl) : '',
      authorizedDomains: Array.isArray(d.authorizedDomains)
        ? d.authorizedDomains.map(String)
        : DEFAULT_BROADCAST_CONFIG.authorizedDomains,
      radioEnabled: Boolean(d.radioEnabled),
      radioTitle: String(d.radioTitle || DEFAULT_BROADCAST_CONFIG.radioTitle),
      radioStreamUrl: String(d.radioStreamUrl || DEFAULT_BROADCAST_CONFIG.radioStreamUrl),
      radioShowName: d.radioShowName ? String(d.radioShowName) : DEFAULT_BROADCAST_CONFIG.radioShowName,
      logoUrl: d.logoUrl ? String(d.logoUrl) : '',
      activeCategories: Array.isArray(d.activeCategories)
        ? (d.activeCategories as BroadcastConfig['activeCategories'])
        : ALL_CATEGORIES,
      showLiveRadioBanner: d.showLiveRadioBanner !== undefined ? Boolean(d.showLiveRadioBanner) : true,
      updatedBy: String(d.updatedBy || 'system'),
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBroadcastConfig(
  config: BroadcastConfig,
  owner: OwnerUser,
  auditTarget: AuditLogEntry['targetType'] = 'broadcast'
): Promise<void> {
  if (!owner.isOwner) throw new Error('Unauthorized');
  const path = 'broadcastConfig/live';
  try {
    await setDoc(doc(db, 'broadcastConfig', 'live'), {
      tvEnabled: config.tvEnabled,
      tvTitle: config.tvTitle.trim().slice(0, 160),
      tvStreamUrl: config.tvStreamUrl.trim().slice(0, 1000),
      tvBackupUrl: (config.tvBackupUrl || '').trim().slice(0, 1000),
      authorizedDomains: config.authorizedDomains.slice(0, 20).map((d) => d.trim().slice(0, 120)).filter(Boolean),
      radioEnabled: config.radioEnabled,
      radioTitle: config.radioTitle.trim().slice(0, 160),
      radioStreamUrl: config.radioStreamUrl.trim().slice(0, 1000),
      radioShowName: (config.radioShowName || '').trim().slice(0, 160),
      logoUrl: (config.logoUrl || '').trim().slice(0, 1000),
      activeCategories: (config.activeCategories || ALL_CATEGORIES).slice(0, 12),
      showLiveRadioBanner: config.showLiveRadioBanner !== undefined ? config.showLiveRadioBanner : true,
      updatedBy: owner.uid,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(owner, `${auditTarget}_updated`, auditTarget, 'live', `TV=${config.tvEnabled}, Radio=${config.radioEnabled}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkStreamHealth(streamUrl: string): Promise<StreamHealthResult> {
  if (!streamUrl.trim()) {
    return { live: false, reason: 'No HLS stream URL configured.' };
  }
  try {
    const res = await fetch(`/api/stream/health?url=${encodeURIComponent(streamUrl.trim())}`);
    if (!res.ok) {
      return { live: false, statusCode: res.status, reason: 'Stream probe failed.' };
    }
    return (await res.json()) as StreamHealthResult;
  } catch {
    return { live: false, reason: 'Unable to reach stream verification service.' };
  }
}

export async function submitFeedbackTip(input: {
  id: string;
  type: FeedbackTip['type'];
  subject: string;
  message: string;
  category: string;
  mediaUrl?: string;
  contactName: string;
  contactEmail?: string;
}): Promise<void> {
  const path = `feedbackTips/${input.id}`;
  try {
    await setDoc(doc(db, 'feedbackTips', input.id), {
      id: input.id,
      type: input.type,
      subject: input.subject.trim().slice(0, 160),
      message: input.message.trim().slice(0, 4000),
      category: input.category.trim().slice(0, 60),
      mediaUrl: (input.mediaUrl || '').trim().slice(0, 1000),
      contactName: input.contactName.trim().slice(0, 100),
      contactEmail: (input.contactEmail || '').trim().slice(0, 160),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchFeedbackTips(): Promise<FeedbackTip[]> {
  const path = 'feedbackTips';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        type: (d.type as FeedbackTip['type']) || 'contact',
        subject: String(d.subject || ''),
        message: String(d.message || ''),
        category: String(d.category || 'general'),
        mediaUrl: d.mediaUrl ? String(d.mediaUrl) : undefined,
        contactName: String(d.contactName || ''),
        contactEmail: d.contactEmail ? String(d.contactEmail) : undefined,
        status: (d.status as FeedbackStatus) || 'new',
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateFeedbackStatus(tipId: string, status: FeedbackStatus, owner: OwnerUser): Promise<void> {
  try {
    await updateDoc(doc(db, 'feedbackTips', tipId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(owner, 'feedback_status_updated', 'feedback', tipId, status);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `feedbackTips/${tipId}`);
  }
}

export async function writeAuditLog(
  owner: OwnerUser,
  action: string,
  targetType: AuditLogEntry['targetType'],
  targetId: string,
  details?: string
): Promise<void> {
  if (!owner.isOwner) return;
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      actorUid: owner.uid,
      actorName: owner.displayName.slice(0, 100),
      action: action.slice(0, 100),
      targetType,
      targetId: targetId.slice(0, 128),
      details: (details || '').slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `auditLogs/${id}`);
  }
}

export async function fetchAuditLogs(): Promise<AuditLogEntry[]> {
  const path = 'auditLogs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        actorUid: String(d.actorUid || ''),
        actorName: String(d.actorName || ''),
        action: String(d.action || ''),
        targetType: (d.targetType as AuditLogEntry['targetType']) || 'article',
        targetId: String(d.targetId || ''),
        details: d.details ? String(d.details) : undefined,
        createdAt: tsToIso(d.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function uploadNewsMediaFile(
  file: File,
  uploaderUid: string,
  folder: 'news-media' | 'brand-assets' | 'tip-attachments',
  onProgress?: (percent: number) => void
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath =
    folder === 'news-media'
      ? `news-media/${uploaderUid}/${Date.now()}_${safeName}`
      : `${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });
    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (err) => reject(err),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function seedSampleCatalogToFirestore(owner: OwnerUser): Promise<number> {
  if (!owner.isOwner) throw new Error('Owner only');
  const batch = writeBatch(db);
  for (const item of SAMPLE_ARTICLES) {
    batch.set(doc(db, 'articles', item.id), {
      id: item.id,
      title: item.title,
      summary: item.summary,
      content: item.content,
      category: item.category,
      language: item.language,
      mediaUrl: item.mediaUrl || '',
      mediaType: item.mediaType,
      videoUrl: item.videoUrl || '',
      tags: item.tags,
      status: 'published',
      isBreaking: item.isBreaking,
      isFeatured: item.isFeatured,
      authorId: owner.uid,
      authorName: item.authorName,
      views: 0,
      shares: 0,
      publishedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  await writeAuditLog(owner, 'sample_catalog_seeded', 'article', 'sample_batch', `Seeded ${SAMPLE_ARTICLES.length} sample items`);
  return SAMPLE_ARTICLES.length;
}
