import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  MessageSquarePlus,
  Share2,
} from 'lucide-react';
import { Article } from '../types';
import { LANGUAGE_LABELS, TranslationBundle } from '../lib/i18n';
import { estimateReadMinutes } from '../lib/newsEngine';
import { EditorialImage } from './EditorialImage';

interface ArticleReaderProps {
  article: Article;
  relatedArticles: Article[];
  t: TranslationBundle;
  onBack: () => void;
  onOpenArticle: (article: Article) => void;
  onShareArticle: (article: Article) => void;
  onOpenTipModal: (subjectPrefix: string) => void;
}

export const ArticleReader: React.FC<ArticleReaderProps> = ({
  article,
  relatedArticles,
  t,
  onBack,
  onOpenArticle,
  onShareArticle,
  onOpenTipModal,
}) => {
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}/?article=${encodeURIComponent(article.id)}`;
  const readMins = estimateReadMinutes(article.content);
  const formattedDate = new Date(article.publishedAt || article.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onShareArticle(article);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    onShareArticle(article);
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.summary,
          url: shareUrl,
        });
        return;
      } catch {
        // Native share cancelled
      }
    } else {
      void handleCopy();
    }
  };

  const paragraphs = article.content.split(/\n+/).filter((p) => p.trim().length > 0);

  return (
    <article className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 dark:text-stone-300 hover:text-red-700 dark:hover:text-red-400 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t.backToFeed}</span>
      </button>

      {article.isSample && (
        <div className="mt-4 p-3 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200">
          <strong className="uppercase tracking-wider mr-2">{t.sampleLabel}:</strong>
          <span>{t.sampleBannerNotice}</span>
        </div>
      )}

      <header className="mt-6 pb-6 border-b border-stone-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-500 dark:text-stone-400">
          {article.isBreaking && (
            <>
              <span className="font-bold text-red-700 dark:text-red-400 uppercase tracking-wider">
                {t.breakingLabel}
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className="text-stone-900 dark:text-stone-100 font-semibold">
            {t.categories[article.category]}
          </span>
          <span aria-hidden="true">·</span>
          <span>{LANGUAGE_LABELS[article.language].native}</span>
          <span aria-hidden="true">·</span>
          <span>{formattedDate}</span>
          <span aria-hidden="true">·</span>
          <span>
            {readMins} {t.minRead}
          </span>
        </div>

        <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-stone-900 dark:text-stone-50 [text-wrap:balance]">
          {article.title}
        </h1>

        <p className="mt-4 text-lg text-stone-600 dark:text-stone-300 leading-relaxed max-w-3xl">
          {article.summary}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-stone-700 dark:text-stone-300">
            <strong className="font-semibold text-stone-900 dark:text-white">{article.authorName}</strong>
            <span className="mx-2 text-stone-400" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              {article.views.toLocaleString()} {t.views}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B132B] dark:bg-stone-100 text-white dark:text-[#0B132B] text-xs font-semibold hover:bg-slate-800 dark:hover:bg-stone-200 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.shareStory}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.linkCopied : t.copyLink}</span>
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${article.title} ${shareUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onShareArticle(article)}
              className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-slate-800"
            >
              WhatsApp
            </a>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onShareArticle(article)}
              className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-slate-800"
            >
              X
            </a>
          </div>
        </div>
      </header>

      {(article.mediaType === 'video' && article.videoUrl) ? (
        <div className="mt-8 rounded-lg overflow-hidden border border-stone-200 dark:border-slate-800 bg-black">
          <video
            src={article.videoUrl}
            poster={article.mediaUrl}
            controls
            playsInline
            className="w-full max-h-[540px] object-contain"
          />
        </div>
      ) : article.mediaType === 'image' && article.mediaUrl ? (
        <figure className="mt-8">
          <EditorialImage
            src={article.mediaUrl}
            alt={article.title}
            aspectClass="aspect-video rounded-lg border border-stone-200 dark:border-slate-800"
            fallbackTitle={article.title}
          />
          <figcaption className="mt-2 text-xs italic text-stone-500 dark:text-stone-400">
            AM PM NEWS MEDIA — {article.summary}
          </figcaption>
        </figure>
      ) : null}

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 max-w-prose space-y-5 text-base sm:text-lg leading-relaxed text-stone-800 dark:text-stone-200">
          {paragraphs.map((para, idx) => (
            <p
              key={idx}
              className={
                idx === 0
                  ? 'first-letter:text-5xl first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:leading-none first-letter:text-red-700 dark:first-letter:text-red-400'
                  : ''
              }
            >
              {para}
            </p>
          ))}

          {article.tags.length > 0 && (
            <div className="pt-6 border-t border-stone-200 dark:border-slate-800 text-xs text-stone-500 dark:text-stone-400">
              {article.tags.join(' · ')}
            </div>
          )}

          <div className="pt-6 border-t border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-stone-600 dark:text-stone-400">
              {t.submitTipSubtitle}
            </p>
            <button
              type="button"
              onClick={() => onOpenTipModal(`Update: ${article.title.slice(0, 60)}`)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-slate-800"
            >
              <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
              <span>{t.submitTipTitle}</span>
            </button>
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="border-t-2 border-[#0B132B] dark:border-red-600 pt-3">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              {t.relatedStories}
            </h2>
            <div className="mt-4 divide-y divide-stone-200 dark:divide-slate-800">
              {relatedArticles.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400 py-3">
                  {t.noStoriesFound}
                </p>
              ) : (
                relatedArticles.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onOpenArticle(rel)}
                    className="w-full text-left py-3.5 group block"
                  >
                    <div className="text-xs text-stone-500 dark:text-stone-400">
                      {t.categories[rel.category]} · {estimateReadMinutes(rel.content)} {t.minRead}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-stone-900 dark:text-stone-100 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                      {rel.title}
                    </h3>
                  </button>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
};
