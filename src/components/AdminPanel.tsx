import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  LogIn,
  MessageSquare,
  Plus,
  Radio,
  RefreshCw,
  Shield,
  Trash2,
  Tv,
  Upload,
  X,
} from 'lucide-react';
import {
  Article,
  ArticleStatus,
  AuditLogEntry,
  BroadcastConfig,
  Category,
  FeedbackStatus,
  FeedbackTip,
  Language,
  MediaType,
  OwnerUser,
} from '../types';
import { ALL_CATEGORIES, isAuthorizedStreamUrl, validateArticleDraftInput } from '../lib/newsEngine';
import {
  checkStreamHealth,
  fetchAuditLogs,
  fetchFeedbackTips,
  fetchOwnerArticles,
  removeArticle,
  saveArticle,
  saveBroadcastConfig,
  seedSampleCatalogToFirestore,
  updateFeedbackStatus,
  uploadNewsMediaFile,
} from '../services/firestoreService';

type AdminTab = 'articles' | 'broadcast' | 'branding' | 'inbox' | 'audit';

interface AdminPanelProps {
  owner: OwnerUser | null;
  authLoading: boolean;
  broadcastConfig: BroadcastConfig;
  onSignIn: () => Promise<void>;
  onRefreshPublicData: () => Promise<void>;
  onBroadcastUpdated: (next: BroadcastConfig) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  owner,
  authLoading,
  broadcastConfig,
  onSignIn,
  onRefreshPublicData,
  onBroadcastUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('articles');
  const [articles, setArticles] = useState<Article[]>([]);
  const [tips, setTips] = useState<FeedbackTip[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Article Composer & Preview state
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);
  const [artTitle, setArtTitle] = useState('');
  const [artSummary, setArtSummary] = useState('');
  const [artContent, setArtContent] = useState('');
  const [artCategory, setArtCategory] = useState<Category>('sri_lanka');
  const [artLanguage, setArtLanguage] = useState<Language>('ta');
  const [artMediaType, setArtMediaType] = useState<MediaType>('image');
  const [artMediaUrl, setArtMediaUrl] = useState('');
  const [artVideoUrl, setArtVideoUrl] = useState('');
  const [artAuthor, setArtAuthor] = useState('');
  const [artTags, setArtTags] = useState('');
  const [artStatus, setArtStatus] = useState<ArticleStatus>('published');
  const [artBreaking, setArtBreaking] = useState(false);
  const [artFeatured, setArtFeatured] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [savingArticle, setSavingArticle] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | ArticleStatus>('all');

  // Broadcast, Logo & Homepage settings state
  const [bConfig, setBConfig] = useState<BroadcastConfig>(broadcastConfig);
  const [domainsInput, setDomainsInput] = useState(broadcastConfig.authorizedDomains.join(', '));
  const [savingBroadcast, setSavingBroadcast] = useState(false);
  const [streamProbeMsg, setStreamProbeMsg] = useState<string | null>(null);
  const [probingStream, setProbingStream] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);

  useEffect(() => {
    setBConfig(broadcastConfig);
    setDomainsInput(broadcastConfig.authorizedDomains.join(', '));
  }, [broadcastConfig]);

  const loadOwnerData = useCallback(async () => {
    if (!owner || !owner.isOwner) return;
    setLoadingData(true);
    setErrorBanner(null);
    try {
      const [allArts, allTips, logs] = await Promise.all([
        fetchOwnerArticles(),
        fetchFeedbackTips(),
        fetchAuditLogs(),
      ]);
      setArticles(allArts);
      setTips(allTips);
      setAuditLogs(logs);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to load admin workspace.');
    } finally {
      setLoadingData(false);
    }
  }, [owner]);

  useEffect(() => {
    void loadOwnerData();
  }, [loadOwnerData]);

  const openNewComposer = () => {
    setEditingArticle(null);
    setArtTitle('');
    setArtSummary('');
    setArtContent('');
    setArtCategory('sri_lanka');
    setArtLanguage('ta');
    setArtMediaType('image');
    setArtMediaUrl('');
    setArtVideoUrl('');
    setArtAuthor(owner?.displayName || 'AM PM NEWS MEDIA');
    setArtTags('');
    setArtStatus('published');
    setArtBreaking(false);
    setArtFeatured(false);
    setShowEditor(true);
  };

  const openEditComposer = (article: Article) => {
    setEditingArticle(article);
    setArtTitle(article.title);
    setArtSummary(article.summary);
    setArtContent(article.content);
    setArtCategory(article.category);
    setArtLanguage(article.language);
    setArtMediaType(article.mediaType);
    setArtMediaUrl(article.mediaUrl || '');
    setArtVideoUrl(article.videoUrl || '');
    setArtAuthor(article.authorName);
    setArtTags(article.tags.join(', '));
    setArtStatus(article.status);
    setArtBreaking(article.isBreaking);
    setArtFeatured(article.isFeatured);
    setShowEditor(true);
  };

  const handlePreviewCurrentDraft = () => {
    setPreviewArticle({
      id: editingArticle?.id || 'preview',
      title: artTitle || 'Untitled Headline Preview',
      summary: artSummary || 'Short summary preview',
      content: artContent || 'Article content preview...',
      category: artCategory,
      language: artLanguage,
      mediaType: artMediaType,
      mediaUrl: artMediaUrl,
      videoUrl: artVideoUrl,
      tags: artTags.split(',').map((t) => t.trim()).filter(Boolean),
      status: artStatus,
      isBreaking: artBreaking,
      isFeatured: artFeatured,
      authorId: owner?.uid || '',
      authorName: artAuthor || owner?.displayName || 'AM PM NEWS MEDIA',
      views: editingArticle?.views || 0,
      shares: editingArticle?.shares || 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleArticleMediaUpload = async (file: File, target: 'image' | 'video') => {
    if (!owner?.isOwner) return;
    setErrorBanner(null);
    setUploadProgress(0);
    try {
      const url = await uploadNewsMediaFile(file, owner.uid, 'news-media', setUploadProgress);
      if (target === 'video') {
        setArtMediaType('video');
        setArtVideoUrl(url);
      } else {
        setArtMediaType('image');
        setArtMediaUrl(url);
      }
      setStatusBanner('Uploaded media to Firebase Storage.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Media upload failed.');
    } finally {
      setUploadProgress(null);
    }
  };

  const handleLogoUpload = async (file: File) => {
    if (!owner?.isOwner) return;
    setLogoUploading(true);
    setErrorBanner(null);
    try {
      const url = await uploadNewsMediaFile(file, owner.uid, 'brand-assets');
      const nextConfig: BroadcastConfig = {
        ...bConfig,
        logoUrl: url,
        updatedBy: owner.uid,
        updatedAt: new Date().toISOString(),
      };
      await saveBroadcastConfig(nextConfig, owner, 'logo');
      setBConfig(nextConfig);
      onBroadcastUpdated(nextConfig);
      setStatusBanner('Channel logo uploaded and updated live.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setLogoUploading(false);
    }
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!owner?.isOwner) return;
    setErrorBanner(null);
    setStatusBanner(null);

    const validationErrors = validateArticleDraftInput({
      title: artTitle,
      summary: artSummary,
      content: artContent,
    });
    if (validationErrors.length > 0) {
      setErrorBanner(validationErrors.join(' '));
      return;
    }

    setSavingArticle(true);
    try {
      const id = editingArticle ? editingArticle.id : `art_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await saveArticle(
        {
          id,
          title: artTitle,
          summary: artSummary,
          content: artContent,
          category: artCategory,
          language: artLanguage,
          mediaType: artMediaType,
          mediaUrl: artMediaUrl,
          videoUrl: artVideoUrl,
          tags: artTags.split(',').map((t) => t.trim()).filter(Boolean),
          status: artStatus,
          isBreaking: artBreaking,
          isFeatured: artFeatured,
          authorId: owner.uid,
          authorName: artAuthor || owner.displayName,
        },
        !editingArticle,
        owner
      );
      setShowEditor(false);
      setStatusBanner(`Article "${artTitle.slice(0, 48)}" saved (${artStatus}).`);
      await Promise.all([loadOwnerData(), onRefreshPublicData()]);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save article.');
    } finally {
      setSavingArticle(false);
    }
  };

  const handleDeleteArticle = async (article: Article) => {
    if (!owner?.isOwner) return;
    setErrorBanner(null);
    try {
      await removeArticle(article.id, article.title, owner);
      setStatusBanner(`Deleted "${article.title.slice(0, 48)}".`);
      await Promise.all([loadOwnerData(), onRefreshPublicData()]);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleSaveBroadcastAndBranding = async (
    e: React.FormEvent,
    targetType: AuditLogEntry['targetType']
  ) => {
    e.preventDefault();
    if (!owner?.isOwner) return;
    setErrorBanner(null);

    const parsedDomains = domainsInput
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);

    if (bConfig.tvEnabled && bConfig.tvStreamUrl.trim()) {
      const check = isAuthorizedStreamUrl(bConfig.tvStreamUrl, parsedDomains);
      if (!check.valid) {
        setErrorBanner(`Live TV URL error: ${check.reason}`);
        return;
      }
    }

    setSavingBroadcast(true);
    try {
      const next: BroadcastConfig = {
        ...bConfig,
        authorizedDomains: parsedDomains,
        updatedBy: owner.uid,
        updatedAt: new Date().toISOString(),
      };
      await saveBroadcastConfig(next, owner, targetType);
      onBroadcastUpdated(next);
      setStatusBanner('Configuration saved and synchronized.');
      await loadOwnerData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingBroadcast(false);
    }
  };

  const handleTestStreamHealth = async () => {
    setProbingStream(true);
    setStreamProbeMsg(null);
    const result = await checkStreamHealth(bConfig.tvStreamUrl);
    setStreamProbeMsg(
      result.live
        ? `LIVE VERIFIED: Manifest reachable (HTTP ${result.statusCode || 200}).`
        : `OFFLINE: ${result.reason || 'Stream unavailable.'}`
    );
    setProbingStream(false);
  };

  const handleToggleHomepageCategory = (cat: Category) => {
    const current = bConfig.activeCategories || ALL_CATEGORIES;
    const exists = current.includes(cat);
    const next = exists ? current.filter((c) => c !== cat) : [...current, cat];
    setBConfig({ ...bConfig, activeCategories: next.length > 0 ? next : [cat] });
  };

  const filteredArticles = useMemo(() => {
    if (statusFilter === 'all') return articles;
    return articles.filter((a) => a.status === statusFilter);
  }, [articles, statusFilter]);

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-stone-500">
        Verifying single-owner authentication...
      </div>
    );
  }

  if (!owner) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-red-700 dark:text-red-400" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Single-Owner Admin Console</h1>
          </div>
          <p className="mt-3 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            Restricted strictly to the verified AM PM NEWS MEDIA website owner. Public admin registration and role switching are disabled.
          </p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#0B132B] hover:bg-slate-800 dark:bg-red-700 dark:hover:bg-red-600 text-white text-sm font-semibold transition-colors"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Owner Sign In with Google</span>
          </button>
        </div>
      </div>
    );
  }

  if (!owner.isOwner) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-lg border border-red-300 dark:border-red-900 bg-white dark:bg-slate-900 p-8">
          <h1 className="text-xl font-bold text-red-700 dark:text-red-400">
            Access Restricted — Owner Only
          </h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            Signed in as <strong>{owner.email}</strong>. This panel is locked to the single configured website owner account.
          </p>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'articles', label: 'News Publishing', icon: <FileText className="w-4 h-4" /> },
    { id: 'broadcast', label: 'Live TV (OBS) & Radio', icon: <Tv className="w-4 h-4" /> },
    { id: 'branding', label: 'Logo & Homepage', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'inbox', label: 'Contact & Tips', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'audit', label: 'Security & Audit', icon: <Shield className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Verified Website Owner · {owner.email}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold">
            AM PM NEWS MEDIA — Owner Control Center
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadOwnerData()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-medium hover:bg-stone-100 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {articles.length === 0 && (
            <button
              type="button"
              onClick={() =>
                void seedSampleCatalogToFirestore(owner).then((cnt) => {
                  setStatusBanner(`Seeded ${cnt} clearly labeled sample articles to Firestore.`);
                  return Promise.all([loadOwnerData(), onRefreshPublicData()]);
                })
              }
              className="px-3 py-2 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
            >
              Load Sample Catalog
            </button>
          )}
          <button
            type="button"
            onClick={openNewComposer}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800"
          >
            <Plus className="w-4 h-4" />
            <span>Publish News</span>
          </button>
        </div>
      </div>

      {statusBanner && (
        <div className="mt-4 p-3 rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}
      {errorBanner && (
        <div className="mt-4 p-3 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-300">
          {errorBanner}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3">
          <nav aria-label="Owner Admin Sections" className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#0B132B] text-white dark:bg-white dark:text-[#0B132B]'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <div className="lg:col-span-9 min-w-0">
          {/* TAB 1: NEWS PUBLISHING */}
          {activeTab === 'articles' && (
            <div className="space-y-6">
              {showEditor && (
                <form
                  onSubmit={(e) => void handleSaveArticle(e)}
                  className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">
                      {editingArticle ? 'Edit Article' : 'Create News Article'}
                    </h2>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handlePreviewCurrentDraft}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-stone-300 dark:border-slate-700 text-xs font-medium hover:bg-stone-100 dark:hover:bg-slate-800"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowEditor(false)}
                        className="text-xs text-stone-500 hover:text-stone-900 dark:hover:text-white"
                      >
                        Close
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label htmlFor="art-lang" className="block text-xs font-medium mb-1">Language</label>
                      <select
                        id="art-lang"
                        value={artLanguage}
                        onChange={(e) => setArtLanguage(e.target.value as Language)}
                        className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="ta">தமிழ் (Tamil)</option>
                        <option value="en">English</option>
                        <option value="si">සිංහල (Sinhala)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="art-cat" className="block text-xs font-medium mb-1">Category</label>
                      <select
                        id="art-cat"
                        value={artCategory}
                        onChange={(e) => setArtCategory(e.target.value as Category)}
                        className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="sri_lanka">Sri Lanka News</option>
                        <option value="world">World News</option>
                        <option value="politics">Politics</option>
                        <option value="business">Business</option>
                        <option value="sports">Sports</option>
                        <option value="entertainment">Entertainment</option>
                        <option value="technology">Technology</option>
                        <option value="weather">Weather</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="art-status" className="block text-xs font-medium mb-1">Status</label>
                      <select
                        id="art-status"
                        value={artStatus}
                        onChange={(e) => setArtStatus(e.target.value as ArticleStatus)}
                        className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="published">Published (Live)</option>
                        <option value="draft">Draft</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="art-author" className="block text-xs font-medium mb-1">Author</label>
                      <input
                        id="art-author"
                        type="text"
                        required
                        value={artAuthor}
                        onChange={(e) => setArtAuthor(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="art-title" className="block text-xs font-medium mb-1">Headline</label>
                    <input
                      id="art-title"
                      type="text"
                      required
                      value={artTitle}
                      onChange={(e) => setArtTitle(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>

                  <div>
                    <label htmlFor="art-summary" className="block text-xs font-medium mb-1">Short Summary</label>
                    <textarea
                      id="art-summary"
                      rows={2}
                      required
                      value={artSummary}
                      onChange={(e) => setArtSummary(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>

                  <div>
                    <label htmlFor="art-content" className="block text-xs font-medium mb-1">Full Article</label>
                    <textarea
                      id="art-content"
                      rows={7}
                      required
                      value={artContent}
                      onChange={(e) => setArtContent(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>

                  <div className="p-4 rounded-md border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Cover Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleArticleMediaUpload(f, 'image');
                          }}
                        />
                      </label>
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Video</span>
                        <input
                          type="file"
                          accept="video/*"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleArticleMediaUpload(f, 'video');
                          }}
                        />
                      </label>
                      {uploadProgress !== null && (
                        <span className="text-xs font-mono-tabular">Uploading {uploadProgress}%</span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={artMediaUrl}
                      onChange={(e) => setArtMediaUrl(e.target.value)}
                      placeholder="Cover Image URL"
                      className="w-full px-3 py-1.5 text-xs rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    {artMediaType === 'video' && (
                      <input
                        type="text"
                        value={artVideoUrl}
                        onChange={(e) => setArtVideoUrl(e.target.value)}
                        placeholder="Video URL"
                        className="w-full px-3 py-1.5 text-xs rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-6">
                    <label className="inline-flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={artBreaking}
                        onChange={(e) => setArtBreaking(e.target.checked)}
                        className="accent-red-700"
                      />
                      <span>Breaking News Ticker</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={artFeatured}
                        onChange={(e) => setArtFeatured(e.target.checked)}
                        className="accent-red-700"
                      />
                      <span>Featured Lead Story</span>
                    </label>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowEditor(false)}
                      className="px-4 py-2 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingArticle}
                      className="px-5 py-2 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-50"
                    >
                      {savingArticle ? 'Saving...' : artStatus === 'published' ? 'Publish News' : 'Save Draft'}
                    </button>
                  </div>
                </form>
              )}

              <div className="flex items-center gap-1 p-1 w-fit rounded-lg bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-slate-800">
                {(['all', 'published', 'draft'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                      statusFilter === st
                        ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-white'
                        : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {st === 'all' ? 'All Articles' : st === 'published' ? 'Published' : 'Drafts'}
                  </button>
                ))}
              </div>

              <div className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 dark:border-slate-800 text-xs text-stone-500">
                      <th className="py-3 px-4">Headline</th>
                      <th className="py-3 px-4">Lang</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-slate-800">
                    {filteredArticles.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 px-4 text-center text-stone-500">
                          No articles in Firestore yet. Click "Publish News" to publish your first real story.
                        </td>
                      </tr>
                    ) : (
                      filteredArticles.map((art) => (
                        <tr key={art.id}>
                          <td className="py-3 px-4 max-w-sm">
                            <p className="font-semibold truncate">{art.title}</p>
                            <p className="text-xs text-stone-500">
                              {art.category.replace('_', ' ')} · {art.authorName}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-xs uppercase font-mono-tabular">{art.language}</td>
                          <td className="py-3 px-4 text-xs">
                            {art.status} {art.isBreaking ? '· Breaking' : ''}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setPreviewArticle(art)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-stone-300 dark:border-slate-700 text-xs mr-2"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Preview</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditComposer(art)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-stone-300 dark:border-slate-700 text-xs mr-2"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteArticle(art)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-300 dark:border-red-900 text-xs text-red-700 dark:text-red-400"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: LIVE TV (OBS + MEDIAMTX HLS) & LIVE RADIO */}
          {activeTab === 'broadcast' && (
            <form
              onSubmit={(e) => void handleSaveBroadcastAndBranding(e, 'broadcast')}
              className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
            >
              <div className="space-y-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Tv className="w-5 h-5 text-red-700" />
                  Live TV Channel (OBS Studio → MediaMTX RTMP → HLS)
                </h2>

                <div className="p-4 rounded-md bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-800 text-xs space-y-1.5">
                  <p className="font-semibold text-stone-900 dark:text-stone-100">OBS Studio Ingest Settings:</p>
                  <p className="font-mono-tabular">Server: rtmp://YOUR_VPS_DOMAIN_OR_IP:1935/live</p>
                  <p className="font-mono-tabular">Stream Key: ampm</p>
                  <p className="font-mono-tabular">HLS Output URL: https://stream.yourdomain.com/live/ampm/index.m3u8</p>
                </div>

                <label className="inline-flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={bConfig.tvEnabled}
                    onChange={(e) => setBConfig({ ...bConfig, tvEnabled: e.target.checked })}
                    className="accent-red-700"
                  />
                  <span>Enable Live TV Broadcast (only displays LIVE when HLS manifest is online)</span>
                </label>

                <div>
                  <label htmlFor="tv-title" className="block text-xs font-medium mb-1">Live TV Channel Title</label>
                  <input
                    id="tv-title"
                    type="text"
                    required
                    value={bConfig.tvTitle}
                    onChange={(e) => setBConfig({ ...bConfig, tvTitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label htmlFor="tv-url" className="block text-xs font-medium mb-1">MediaMTX HLS Stream URL (.m3u8)</label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      id="tv-url"
                      type="url"
                      value={bConfig.tvStreamUrl}
                      onChange={(e) => setBConfig({ ...bConfig, tvStreamUrl: e.target.value })}
                      placeholder="https://stream.ampmnews.media/live/ampm/index.m3u8"
                      className="flex-1 min-w-[240px] px-3 py-2 text-sm font-mono-tabular rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={() => void handleTestStreamHealth()}
                      disabled={probingStream}
                      className="px-3 py-2 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
                    >
                      {probingStream ? 'Checking...' : 'Test HLS Signal'}
                    </button>
                  </div>
                  {streamProbeMsg && (
                    <p className="mt-1.5 text-xs font-mono-tabular text-stone-700 dark:text-stone-300">
                      {streamProbeMsg}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="tv-domains" className="block text-xs font-medium mb-1">Authorized Streaming Domains (comma-separated)</label>
                  <input
                    id="tv-domains"
                    type="text"
                    value={domainsInput}
                    onChange={(e) => setDomainsInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-tabular rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="pt-6 border-t border-stone-200 dark:border-slate-800 space-y-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Radio className="w-5 h-5 text-red-700" />
                  Live Radio Stream Settings
                </h2>
                <label className="inline-flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={bConfig.radioEnabled}
                    onChange={(e) => setBConfig({ ...bConfig, radioEnabled: e.target.checked })}
                    className="accent-red-700"
                  />
                  <span>Enable Live Radio Broadcast</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="radio-title" className="block text-xs font-medium mb-1">Radio Station Title</label>
                    <input
                      id="radio-title"
                      type="text"
                      required
                      value={bConfig.radioTitle}
                      onChange={(e) => setBConfig({ ...bConfig, radioTitle: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label htmlFor="radio-url" className="block text-xs font-medium mb-1">Radio Audio Stream URL</label>
                    <input
                      id="radio-url"
                      type="text"
                      required
                      value={bConfig.radioStreamUrl}
                      onChange={(e) => setBConfig({ ...bConfig, radioStreamUrl: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono-tabular rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingBroadcast}
                  className="px-5 py-2.5 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800"
                >
                  {savingBroadcast ? 'Saving...' : 'Save Broadcast Settings'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: BRANDING, LOGO UPLOAD & HOMEPAGE CATEGORIES */}
          {activeTab === 'branding' && (
            <form
              onSubmit={(e) => void handleSaveBroadcastAndBranding(e, 'logo')}
              className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
            >
              <div className="space-y-3">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-red-700" />
                  AM PM NEWS MEDIA Channel Logo Upload
                </h2>
                <div className="flex flex-wrap items-center gap-4">
                  {bConfig.logoUrl ? (
                    <img
                      src={bConfig.logoUrl}
                      alt="AM PM NEWS MEDIA Logo"
                      referrerPolicy="no-referrer"
                      className="h-14 w-auto object-contain rounded border border-stone-200 dark:border-slate-700 bg-[#0B132B] p-2"
                    />
                  ) : (
                    <div className="h-14 px-4 rounded bg-[#0B132B] text-white flex items-center font-bold text-sm">
                      Default Wordmark Active
                    </div>
                  )}
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-stone-100 dark:hover:bg-slate-800">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{logoUploading ? 'Uploading Logo...' : 'Upload Logo Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleLogoUpload(f);
                      }}
                    />
                  </label>
                  {bConfig.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setBConfig({ ...bConfig, logoUrl: '' })}
                      className="text-xs text-red-700 dark:text-red-400 underline"
                    >
                      Reset to Wordmark
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-6 border-t border-stone-200 dark:border-slate-800 space-y-3">
                <h2 className="text-lg font-bold">Manage News Categories & Homepage Sections</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {ALL_CATEGORIES.map((cat) => {
                    const checked = (bConfig.activeCategories || ALL_CATEGORIES).includes(cat);
                    return (
                      <label
                        key={cat}
                        className="flex items-center gap-2 p-2.5 rounded border border-stone-200 dark:border-slate-800 text-xs font-medium cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleHomepageCategory(cat)}
                          className="accent-red-700"
                        />
                        <span className="capitalize">{cat.replace('_', ' ')}</span>
                      </label>
                    );
                  })}
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium pt-2">
                  <input
                    type="checkbox"
                    checked={bConfig.showLiveRadioBanner !== false}
                    onChange={(e) => setBConfig({ ...bConfig, showLiveRadioBanner: e.target.checked })}
                    className="accent-red-700"
                  />
                  <span>Show Live Radio Desk Card on Homepage</span>
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingBroadcast}
                  className="px-5 py-2.5 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800"
                >
                  Save Branding & Homepage Layout
                </button>
              </div>
            </form>
          )}

          {/* TAB 4: CONTACT & TIPS INBOX */}
          {activeTab === 'inbox' && (
            <div className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-stone-200 dark:divide-slate-800">
              {tips.length === 0 ? (
                <p className="p-6 text-sm text-stone-500">No visitor inquiries or news tips submitted yet.</p>
              ) : (
                tips.map((tip) => (
                  <div key={tip.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <div className="text-xs text-stone-500">
                        {tip.type.replace('_', ' ')} · {tip.contactName}
                        {tip.contactEmail ? ` (${tip.contactEmail})` : ''}
                      </div>
                      <h3 className="font-bold text-sm">{tip.subject}</h3>
                      <p className="text-sm text-stone-700 dark:text-stone-300">{tip.message}</p>
                    </div>
                    <select
                      value={tip.status}
                      aria-label={`Status for ${tip.subject}`}
                      onChange={(e) =>
                        void updateFeedbackStatus(tip.id, e.target.value as FeedbackStatus, owner).then(() =>
                          loadOwnerData()
                        )
                      }
                      className="px-3 py-1.5 text-xs rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="new">New</option>
                      <option value="reviewing">Reviewing</option>
                      <option value="resolved">Resolved</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 5: OWNER SECURITY & AUDIT LOGS */}
          {activeTab === 'audit' && (
            <div className="space-y-6">
              <div className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2 text-xs">
                <h2 className="text-sm font-bold">Single-Owner Backend Verification</h2>
                <p className="text-stone-600 dark:text-stone-400">
                  Your verified Firebase Owner UID (configure as <code className="font-mono-tabular">OWNER_UID</code> in Cloud Run / <code className="font-mono-tabular">.env</code>):
                </p>
                <p className="font-mono-tabular font-semibold bg-stone-100 dark:bg-slate-950 p-2 rounded border border-stone-200 dark:border-slate-800 select-all">
                  {owner.uid}
                </p>
              </div>

              <div className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 dark:border-slate-800 text-stone-500">
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Target</th>
                      <th className="py-3 px-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-slate-800">
                    {auditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 px-4 text-center text-stone-500">
                          Owner audit trail logs appear here automatically.
                        </td>
                      </tr>
                    ) : (
                      auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="py-2.5 px-4 font-mono-tabular whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 font-mono-tabular">{log.action}</td>
                          <td className="py-2.5 px-4">{log.targetType} / {log.targetId}</td>
                          <td className="py-2.5 px-4 text-stone-600 dark:text-stone-400">{log.details}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Article Preview Modal */}
      {previewArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Article Preview"
        >
          <div className="w-full max-w-2xl rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                Pre-Publish Preview · {previewArticle.status}
              </span>
              <button
                type="button"
                onClick={() => setPreviewArticle(null)}
                aria-label="Close Preview"
                className="p-1 rounded hover:bg-stone-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h2 className="text-2xl font-bold">{previewArticle.title}</h2>
            <p className="text-sm text-stone-600 dark:text-stone-300">{previewArticle.summary}</p>
            {previewArticle.mediaUrl && (
              <img
                src={previewArticle.mediaUrl}
                alt={previewArticle.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-64 object-cover rounded"
              />
            )}
            <div className="text-sm leading-relaxed space-y-3 whitespace-pre-line text-stone-800 dark:text-stone-200">
              {previewArticle.content}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
