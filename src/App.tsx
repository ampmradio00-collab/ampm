import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  AlertCircle,
  Menu,
  MessageSquarePlus,
  Moon,
  Play,
  Radio,
  Search,
  Sun,
  Tv,
  WifiOff,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import { LANGUAGE_LABELS, TRANSLATIONS } from './lib/i18n';
import { ALL_CATEGORIES, estimateReadMinutes, filterAndSortArticles } from './lib/newsEngine';
import { DEFAULT_BROADCAST_CONFIG, SAMPLE_ARTICLES } from './data/seedCatalog';
import {
  checkStreamHealth,
  fetchBroadcastConfig,
  fetchPublishedArticles,
  incrementArticleMetric,
  syncOwnerOnSignIn,
} from './services/firestoreService';
import {
  Article,
  BroadcastConfig,
  Category,
  Language,
  OwnerUser,
} from './types';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { EditorialImage } from './components/EditorialImage';
import { PWAInstallButton } from './components/PWAInstallButton';
import { LiveTvPlayer } from './components/LiveTvPlayer';
import { LiveRadioPlayer } from './components/LiveRadioPlayer';
import { ArticleReader } from './components/ArticleReader';
import { FeedbackModal } from './components/FeedbackModal';
import { AdminPanel } from './components/AdminPanel';
import { LegalAndContactPages } from './components/LegalAndContactPages';

type AppView = 'home' | 'live' | 'article' | 'admin' | 'privacy' | 'terms' | 'contact';

export default function App() {
  const isOnline = useOnlineStatus();

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ampm_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  // Tamil is the default language as specified
  const [uiLanguage, setUiLanguage] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ampm_lang');
      if (saved === 'ta' || saved === 'en' || saved === 'si') return saved;
    }
    return 'ta';
  });

  const [editionFilter, setEditionFilter] = useState<'all' | Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ampm_lang');
      if (saved === 'ta' || saved === 'en' || saved === 'si') return saved;
    }
    return 'ta';
  });

  const [selectedCategory, setSelectedCategory] = useState<'all' | Category>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeView, setActiveView] = useState<AppView>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [articles, setArticles] = useState<Article[]>(SAMPLE_ARTICLES);
  const [usingSampleFeed, setUsingSampleFeed] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [broadcastConfig, setBroadcastConfig] = useState<BroadcastConfig>(DEFAULT_BROADCAST_CONFIG);
  const [tvSignalLive, setTvSignalLive] = useState(false);
  const [loadingFeed, setLoadingFeed] = useState(true);

  const [owner, setOwner] = useState<OwnerUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [radioPlaying, setRadioPlaying] = useState(false);
  const [tipModalOpen, setTipModalOpen] = useState(false);
  const [tipInitialSubject, setTipInitialSubject] = useState('');

  const t = TRANSLATIONS[uiLanguage];

  // Sync HTML theme & lang attributes
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('ampm_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = uiLanguage;
    localStorage.setItem('ampm_lang', uiLanguage);
  }, [uiLanguage]);

  // Dynamic SEO title and meta description
  useEffect(() => {
    let pageTitle = `${t.brandName} — ${t.editionTagline}`;
    let pageDesc = t.editionTagline;

    if (activeView === 'article' && selectedArticle) {
      pageTitle = `${selectedArticle.title} | ${t.brandName}`;
      pageDesc = selectedArticle.summary;
    } else if (activeView === 'live') {
      pageTitle = `${t.navLiveTv} & ${t.navLiveRadio} | ${t.brandName}`;
    } else if (activeView === 'contact') {
      pageTitle = `${t.contactUs} | ${t.brandName}`;
    } else if (activeView === 'privacy') {
      pageTitle = `${t.privacyPolicy} | ${t.brandName}`;
    } else if (activeView === 'terms') {
      pageTitle = `${t.termsConditions} | ${t.brandName}`;
    } else if (activeView === 'admin') {
      pageTitle = `${t.navAdmin} | ${t.brandName}`;
    }

    document.title = pageTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', pageDesc);
    }
  }, [activeView, selectedArticle, t]);

  // Firebase Auth listener (Single Website Owner verification via server)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setOwner(null);
        setAuthLoading(false);
        return;
      }
      try {
        const verifiedOwner = await syncOwnerOnSignIn(uiLanguage);
        setOwner(verifiedOwner);
      } catch (err) {
        console.error('Owner verification error:', err);
        setOwner(null);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, [uiLanguage]);

  const loadPublicContent = useCallback(async () => {
    setLoadingFeed(true);
    try {
      const [publishedDocs, bConfig] = await Promise.all([
        fetchPublishedArticles().catch(() => []),
        fetchBroadcastConfig().catch(() => DEFAULT_BROADCAST_CONFIG),
      ]);

      if (publishedDocs.length > 0) {
        setArticles(publishedDocs);
        setUsingSampleFeed(false);
      } else {
        setArticles(SAMPLE_ARTICLES);
        setUsingSampleFeed(true);
      }
      setBroadcastConfig(bConfig);

      // Verify real stream availability before claiming LIVE status anywhere
      if (bConfig.tvEnabled && bConfig.tvStreamUrl.trim()) {
        const probe = await checkStreamHealth(bConfig.tvStreamUrl);
        setTvSignalLive(probe.live);
      } else {
        setTvSignalLive(false);
      }
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicContent();
  }, [loadPublicContent]);

  // Deep-link URL query parameters (?article=id, ?view=live|admin|privacy|terms|contact)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const artId = params.get('article');
    const viewParam = params.get('view');
    if (artId) {
      const found = articles.find((a) => a.id === artId);
      if (found) {
        setSelectedArticle(found);
        setActiveView('article');
      }
    } else if (
      viewParam === 'live' ||
      viewParam === 'admin' ||
      viewParam === 'privacy' ||
      viewParam === 'terms' ||
      viewParam === 'contact'
    ) {
      setActiveView(viewParam);
    }
  }, [articles]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In could not be completed.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setOwner(null);
  };

  const handleOpenArticle = (article: Article) => {
    setSelectedArticle(article);
    setActiveView('article');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!article.isSample) {
      void incrementArticleMetric(article.id, 'views');
      setArticles((prev) =>
        prev.map((a) => (a.id === article.id ? { ...a, views: a.views + 1 } : a))
      );
    }
  };

  const handleShareArticle = (article: Article) => {
    if (!article.isSample) {
      void incrementArticleMetric(article.id, 'shares');
    }
    setArticles((prev) =>
      prev.map((a) => (a.id === article.id ? { ...a, shares: a.shares + 1 } : a))
    );
  };

  const handleLanguageSwitch = (lang: Language) => {
    setUiLanguage(lang);
    setEditionFilter(lang);
  };

  const visibleCategories = useMemo<Category[]>(() => {
    const active = broadcastConfig.activeCategories;
    if (active && active.length > 0) {
      return ALL_CATEGORIES.filter((c) => active.includes(c));
    }
    return ALL_CATEGORIES;
  }, [broadcastConfig.activeCategories]);

  const filteredLatest = useMemo(
    () =>
      filterAndSortArticles(articles, {
        language: editionFilter,
        category: selectedCategory,
        search: searchQuery,
        sortBy: 'latest',
      }),
    [articles, editionFilter, selectedCategory, searchQuery]
  );

  const trendingList = useMemo(
    () =>
      filterAndSortArticles(articles, {
        language: editionFilter,
        search: searchQuery,
        sortBy: 'trending',
      }),
    [articles, editionFilter, searchQuery]
  );

  const breakingHeadlines = useMemo(
    () =>
      articles
        .filter((a) => a.status === 'published' && a.isBreaking)
        .filter((a) => editionFilter === 'all' || a.language === editionFilter)
        .map((a) => ({ id: a.id, text: a.title })),
    [articles, editionFilter]
  );

  const leadStory = useMemo(() => {
    if (filteredLatest.length === 0) return null;
    return filteredLatest.find((a) => a.isFeatured) || filteredLatest[0];
  }, [filteredLatest]);

  const secondaryStories = useMemo(() => {
    if (!leadStory) return [];
    return filteredLatest.filter((a) => a.id !== leadStory.id).slice(0, 3);
  }, [filteredLatest, leadStory]);

  const dispatchFeedStories = useMemo(() => {
    if (!leadStory) return [];
    const usedIds = new Set([leadStory.id, ...secondaryStories.map((s) => s.id)]);
    return filteredLatest.filter((a) => !usedIds.has(a.id));
  }, [filteredLatest, leadStory, secondaryStories]);

  const relatedArticles = useMemo(() => {
    if (!selectedArticle) return [];
    return articles
      .filter(
        (a) =>
          a.status === 'published' &&
          a.id !== selectedArticle.id &&
          (a.category === selectedArticle.category || a.language === selectedArticle.language)
      )
      .slice(0, 4);
  }, [articles, selectedArticle]);

  const navigateTo = (view: AppView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-stone-900 dark:bg-[#070B16] dark:text-stone-100 transition-colors duration-200">
      {/* Top Broadcast Navigation Header — Dark Navy & Crimson TV Channel Branding */}
      <header className="sticky top-0 z-40 bg-[#0B132B] text-white border-b-2 border-red-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Channel Logo + Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('home');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            {broadcastConfig.logoUrl && (
              <img
                src={broadcastConfig.logoUrl}
                alt="AM PM NEWS MEDIA"
                referrerPolicy="no-referrer"
                className="h-9 w-auto object-contain rounded"
              />
            )}
            <span className="font-editorial text-lg sm:text-xl font-extrabold tracking-tight text-white">
              AM PM <span className="text-red-500">NEWS MEDIA</span>
            </span>
          </a>

          {/* Zone 2: Clean Single-Line Navigation */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-200">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeView === 'home' || activeView === 'article'
                  ? 'border-red-500 text-white font-semibold'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {t.navHome}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('live')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors inline-flex items-center gap-1.5 ${
                activeView === 'live'
                  ? 'border-red-500 text-white font-semibold'
                  : 'border-transparent hover:text-white'
              }`}
            >
              <span>{t.navLiveTv}</span>
              {tvSignalLive && (
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setRadioPlaying((prev) => !prev);
                navigateTo('live');
              }}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-white transition-colors"
            >
              {t.navLiveRadio}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeView === 'contact'
                  ? 'border-red-500 text-white font-semibold'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {t.navContact}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeView === 'admin'
                  ? 'border-red-500 text-white font-semibold'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {t.navAdmin}
            </button>
          </nav>

          {/* Zone 3: Owner CTA + Mobile Menu */}
          <div className="flex items-center gap-3 shrink-0">
            {owner ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="px-3.5 py-2 rounded-md border border-slate-600 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {t.signOut}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className="px-4 py-2 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-600 transition-colors whitespace-nowrap shrink-0"
              >
                {t.signIn}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="lg:hidden border-t border-slate-800 bg-[#080F23] px-4 py-3 space-y-1 text-slate-100"
          >
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="w-full text-left px-3 py-2.5 rounded-md text-sm font-medium hover:bg-slate-800"
            >
              {t.navHome}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('live')}
              className="w-full text-left px-3 py-2.5 rounded-md text-sm font-medium hover:bg-slate-800"
            >
              {t.navLiveTv} & {t.navLiveRadio}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className="w-full text-left px-3 py-2.5 rounded-md text-sm font-medium hover:bg-slate-800"
            >
              {t.navContact}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className="w-full text-left px-3 py-2.5 rounded-md text-sm font-medium hover:bg-slate-800"
            >
              {t.navAdmin}
            </button>
          </nav>
        )}
      </header>

      {/* Utility Toolbar: Language Selector (Tamil default / EN / SI), PWA Install, Search, Theme */}
      <div className="border-b border-stone-200 dark:border-slate-800 bg-white dark:bg-[#0B1120]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Language Switcher"
              className="inline-flex items-center p-0.5 rounded-md bg-stone-200/80 dark:bg-slate-800"
            >
              {(['ta', 'en', 'si'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handleLanguageSwitch(lang)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                    uiLanguage === lang && editionFilter === lang
                      ? 'bg-[#0B132B] text-white dark:bg-red-700'
                      : 'text-stone-700 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white'
                  }`}
                >
                  {LANGUAGE_LABELS[lang].native}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setEditionFilter('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  editionFilter === 'all'
                    ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-white shadow-xs'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {t.allLanguages}
              </button>
            </div>

            <PWAInstallButton installLabel={t.installApp} iosLabel={t.installIos} />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <label htmlFor="global-news-search" className="sr-only">
                {t.searchPlaceholder}
              </label>
              <input
                id="global-news-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeView !== 'home') setActiveView('home');
                }}
                placeholder={t.searchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-700"
              />
            </div>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? t.darkMode : t.lightMode}
              className="p-2 rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-slate-800 shrink-0"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Breaking News Ticker */}
      {breakingHeadlines.length > 0 && activeView !== 'admin' && (
        <div className="bg-red-700 text-white border-b border-red-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-4 overflow-hidden">
            <span className="text-xs font-extrabold uppercase tracking-wider shrink-0 border-r border-red-500 pr-3">
              {t.breakingLabel}
            </span>
            <div className="overflow-hidden flex-1">
              <div className="animate-ticker gap-10 text-xs font-medium">
                {[...breakingHeadlines, ...breakingHeadlines].map((item, idx) => (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    onClick={() => {
                      const art = articles.find((a) => a.id === item.id);
                      if (art) handleOpenArticle(art);
                    }}
                    className="whitespace-nowrap hover:underline text-left"
                  >
                    {item.text}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Live Radio Player Bar */}
      {radioPlaying && (
        <LiveRadioPlayer
          config={broadcastConfig}
          isPlaying={radioPlaying}
          onTogglePlay={setRadioPlaying}
          onAirLabel={t.liveLabel}
          offAirLabel={t.offlineLabel}
          variant="bar"
        />
      )}

      {authError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 w-full">
          <div className="p-2.5 rounded-md border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-300">
            {authError}
          </div>
        </div>
      )}

      {/* MAIN VIEWPORT */}
      <main id="top" className="flex-1">
        {activeView === 'admin' && (
          <AdminPanel
            owner={owner}
            authLoading={authLoading}
            broadcastConfig={broadcastConfig}
            onSignIn={handleSignIn}
            onRefreshPublicData={loadPublicContent}
            onBroadcastUpdated={setBroadcastConfig}
          />
        )}

        {(activeView === 'privacy' || activeView === 'terms' || activeView === 'contact') && (
          <LegalAndContactPages page={activeView} t={t} onBack={() => navigateTo('home')} />
        )}

        {activeView === 'article' && selectedArticle && (
          <ArticleReader
            article={selectedArticle}
            relatedArticles={relatedArticles}
            t={t}
            onBack={() => navigateTo('home')}
            onOpenArticle={handleOpenArticle}
            onShareArticle={handleShareArticle}
            onOpenTipModal={(subject) => {
              setTipInitialSubject(subject);
              setTipModalOpen(true);
            }}
          />
        )}

        {activeView === 'live' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
            <div className="border-b border-stone-200 dark:border-slate-800 pb-4">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                {t.editionTagline}
              </p>
              <h1 className="mt-1 text-3xl font-bold text-stone-900 dark:text-stone-100">
                {t.navLiveTv} & {t.liveRadioLabel}
              </h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8">
                <LiveTvPlayer
                  config={broadcastConfig}
                  liveLabel={t.liveLabel}
                  offlineLabel={t.offlineLabel}
                  offlineTitle={t.liveTvOfflineTitle}
                  offlineDesc={t.liveTvOfflineDesc}
                />
              </div>

              <div className="lg:col-span-4 space-y-6">
                <LiveRadioPlayer
                  config={broadcastConfig}
                  isPlaying={radioPlaying}
                  onTogglePlay={setRadioPlaying}
                  onAirLabel={t.liveLabel}
                  offAirLabel={t.offlineLabel}
                  variant="card"
                />

                <div className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                    OBS Studio → MediaMTX → HLS Pipeline
                  </h2>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    Broadcasts transmit live directly from the studio camera via OBS Studio to MediaMTX RTMP and serve HLS (.m3u8) video here whenever on air.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeView === 'home' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
            {/* Editorial Dateline & Category Ribbon */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400 border-b border-stone-200 dark:border-slate-800 pb-2">
                <span>{t.editionTagline}</span>
                <span className="font-mono-tabular">
                  {new Date().toLocaleDateString(undefined, {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>

              <nav aria-label="News Categories" className="flex items-center gap-1 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-[#0B132B] text-white dark:bg-red-700'
                      : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {t.allCategories}
                </button>
                {visibleCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[#0B132B] text-white dark:bg-red-700 font-semibold'
                        : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {t.categories[cat]}
                  </button>
                ))}
              </nav>
            </div>

            {usingSampleFeed && (
              <div className="rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <div>
                  <strong className="uppercase tracking-wider mr-1.5">{t.sampleLabel}:</strong>
                  <span>{t.sampleBannerNotice}</span>
                </div>
              </div>
            )}

            {loadingFeed && articles.length === 0 ? (
              <div className="py-16 text-center text-sm text-stone-500">Loading...</div>
            ) : filteredLatest.length === 0 ? (
              <div className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
                <p className="text-base font-semibold text-stone-800 dark:text-stone-200">
                  {t.noStoriesFound}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setEditionFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 px-4 py-2 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800"
                >
                  {t.clearFilters}
                </button>
              </div>
            ) : (
              <>
                {/* Tier 1: Lead Story Hero */}
                {leadStory && (
                  <section aria-label={t.featuredStory}>
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                      <div className="lg:col-span-7 overflow-hidden">
                        <EditorialImage
                          src={leadStory.mediaUrl}
                          alt={leadStory.title}
                          aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full w-full min-h-[260px]"
                          fallbackTitle={leadStory.title}
                        />
                      </div>
                      <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                            <span className="font-bold text-red-700 dark:text-red-400 uppercase tracking-wider">
                              {leadStory.isBreaking ? t.breakingLabel : t.featuredStory}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{t.categories[leadStory.category]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{LANGUAGE_LABELS[leadStory.language].native}</span>
                            {leadStory.isSample && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-amber-700 dark:text-amber-400">
                                  {t.sampleLabel}
                                </span>
                              </>
                            )}
                          </div>

                          <h1 className="mt-3 text-2xl sm:text-3xl font-bold leading-snug text-stone-900 dark:text-stone-50 [text-wrap:balance]">
                            {leadStory.title}
                          </h1>

                          <p className="mt-3 text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
                            {leadStory.summary}
                          </p>
                        </div>

                        <div className="mt-6 pt-4 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between gap-4">
                          <span className="text-xs text-stone-500 dark:text-stone-400">
                            {leadStory.authorName} · {estimateReadMinutes(leadStory.content)} {t.minRead}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenArticle(leadStory)}
                            className="px-4 py-2 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800 transition-colors whitespace-nowrap"
                          >
                            {t.readMore}
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* Tier 2: Secondary Reports */}
                {secondaryStories.length > 0 && (
                  <section aria-label={t.trendingNow} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {secondaryStories.map((story) => (
                      <button
                        key={story.id}
                        type="button"
                        onClick={() => handleOpenArticle(story)}
                        className="text-left group rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col hover:border-stone-400 dark:hover:border-slate-600 transition-colors"
                      >
                        <EditorialImage
                          src={story.mediaUrl}
                          alt={story.title}
                          aspectClass="aspect-[4/3] w-full"
                          fallbackTitle={story.title}
                        />
                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="text-xs text-stone-500 dark:text-stone-400">
                              {t.categories[story.category]} · {LANGUAGE_LABELS[story.language].native} ·{' '}
                              {estimateReadMinutes(story.content)} {t.minRead}
                              {story.isSample ? ` · ${t.sampleLabel}` : ''}
                            </div>
                            <h2 className="mt-2 text-lg font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                              {story.title}
                            </h2>
                            <p className="mt-2 text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                              {story.summary}
                            </p>
                          </div>
                          <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800 text-xs text-stone-500 dark:text-stone-400">
                            {story.authorName}
                          </div>
                        </div>
                      </button>
                    ))}
                  </section>
                )}

                {/* Tier 3: Latest News Feed + Live TV & Radio Broadcast Desk Sidebar */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
                  <section aria-label={t.latestNews} className="lg:col-span-8">
                    <div className="border-t-2 border-[#0B132B] dark:border-red-600 pt-3 mb-4 flex items-center justify-between">
                      <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
                        {selectedCategory === 'all' ? t.latestNews : t.categories[selectedCategory]}
                      </h2>
                      <span className="text-xs font-mono-tabular text-stone-500 dark:text-stone-400">
                        {filteredLatest.length}
                      </span>
                    </div>

                    <div className="divide-y divide-stone-200 dark:divide-slate-800 rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                      {(dispatchFeedStories.length > 0 ? dispatchFeedStories : filteredLatest).map((story) => (
                        <button
                          key={story.id}
                          type="button"
                          onClick={() => handleOpenArticle(story)}
                          className="w-full text-left p-5 flex flex-col sm:flex-row gap-5 hover:bg-stone-50 dark:hover:bg-slate-800/40 transition-colors group"
                        >
                          {story.mediaUrl && (
                            <div className="sm:w-44 shrink-0">
                              <EditorialImage
                                src={story.mediaUrl}
                                alt={story.title}
                                aspectClass="aspect-[4/3] rounded"
                                fallbackTitle={story.title}
                              />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                              {story.isBreaking && (
                                <>
                                  <span className="font-bold text-red-700 dark:text-red-400 uppercase">
                                    {t.breakingLabel}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                </>
                              )}
                              <span>{t.categories[story.category]}</span>
                              <span aria-hidden="true">·</span>
                              <span>{LANGUAGE_LABELS[story.language].native}</span>
                              {story.isSample && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                                    {t.sampleLabel}
                                  </span>
                                </>
                              )}
                            </div>
                            <h3 className="mt-1.5 text-lg font-bold text-stone-900 dark:text-stone-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                              {story.title}
                            </h3>
                            <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 line-clamp-2">
                              {story.summary}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  <aside className="lg:col-span-4 space-y-6">
                    {/* Live TV & Live Radio Card */}
                    <div className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                      <div className="bg-[#0B132B] text-white px-5 py-3 flex items-center justify-between border-b border-red-700">
                        <h2 className="text-sm font-bold flex items-center gap-2">
                          <Tv className="w-4 h-4 text-red-400" aria-hidden="true" />
                          <span>{t.navLiveTv}</span>
                        </h2>
                        <span
                          className={`text-xs font-bold font-mono-tabular ${
                            tvSignalLive ? 'text-red-400' : 'text-slate-400'
                          }`}
                        >
                          {tvSignalLive ? t.liveLabel : t.offlineLabel}
                        </span>
                      </div>

                      <div className="p-5 space-y-4">
                        <div
                          className="relative rounded overflow-hidden aspect-video bg-slate-950 cursor-pointer"
                          onClick={() => navigateTo('live')}
                        >
                          <EditorialImage
                            src="/src/assets/images/news_broadcast_studio_1797318085111.jpg"
                            alt={broadcastConfig.tvTitle}
                            aspectClass="aspect-video"
                            fallbackTitle={broadcastConfig.tvTitle}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex items-end p-3">
                            <span className="text-xs font-semibold text-white line-clamp-1">
                              {tvSignalLive ? broadcastConfig.tvTitle : t.liveTvOfflineTitle}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => navigateTo('live')}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800 transition-colors"
                          >
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.watchLiveTv}</span>
                          </button>
                          {broadcastConfig.showLiveRadioBanner !== false && (
                            <button
                              type="button"
                              onClick={() => setRadioPlaying((p) => !p)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{radioPlaying ? t.pauseRadio : t.listenRadio}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Top Headlines / Trending */}
                    <div className="rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                      <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 pb-3 border-b border-stone-200 dark:border-slate-800">
                        {t.trendingNow}
                      </h2>
                      <div className="divide-y divide-stone-200 dark:divide-slate-800">
                        {trendingList.slice(0, 5).map((item, idx) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleOpenArticle(item)}
                            className="w-full text-left py-3 flex items-start gap-3 group"
                          >
                            <span className="font-mono-tabular text-sm font-bold text-red-700 dark:text-red-400 shrink-0">
                              {idx + 1}.
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors line-clamp-2">
                                {item.title}
                              </p>
                              <span className="text-xs text-stone-500 dark:text-stone-400">
                                {t.categories[item.category]}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </aside>
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* Broadcast Footer with Contact, Legal & Social Links */}
      <footer className="mt-16 bg-[#0B132B] text-slate-300 border-t-4 border-red-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-xs">
          <div className="space-y-2">
            <p className="font-editorial text-base font-extrabold text-white">
              AM PM <span className="text-red-500">NEWS MEDIA</span>
            </p>
            <p className="text-slate-400 leading-relaxed">{t.editionTagline}</p>
            <p className="text-slate-400">
              Email: ampmradio00@gmail.com · Colombo & Jaffna Digital Newsroom
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider">Navigation</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <button type="button" onClick={() => navigateTo('home')} className="hover:text-white">
                {t.navHome}
              </button>
              <button type="button" onClick={() => navigateTo('live')} className="hover:text-white">
                {t.navLiveTv}
              </button>
              <button type="button" onClick={() => navigateTo('contact')} className="hover:text-white">
                {t.navContact}
              </button>
              <button type="button" onClick={() => navigateTo('privacy')} className="hover:text-white">
                {t.privacyPolicy}
              </button>
              <button type="button" onClick={() => navigateTo('terms')} className="hover:text-white">
                {t.termsConditions}
              </button>
              <button type="button" onClick={() => navigateTo('admin')} className="hover:text-white">
                {t.navAdmin}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-white uppercase tracking-wider">{t.followUs}</p>
            <div className="flex flex-wrap items-center gap-4">
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="hover:text-white">
                YouTube
              </a>
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="hover:text-white">
                Facebook
              </a>
              <a href="https://x.com" target="_blank" rel="noopener noreferrer" className="hover:text-white">
                X / Twitter
              </a>
              <button
                type="button"
                onClick={() => {
                  setTipInitialSubject('');
                  setTipModalOpen(true);
                }}
                className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 font-semibold"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.submitTipTitle}</span>
              </button>
            </div>
            <p className="pt-2 text-slate-500">
              © {new Date().getFullYear()} AM PM NEWS MEDIA. Web, Android & iPhone PWA.
            </p>
          </div>
        </div>
      </footer>

      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-md bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Offline Mode — Cached Edition</span>
        </div>
      )}

      <FeedbackModal
        open={tipModalOpen}
        initialSubject={tipInitialSubject}
        owner={owner}
        t={t}
        onClose={() => setTipModalOpen(false)}
      />
    </div>
  );
}
