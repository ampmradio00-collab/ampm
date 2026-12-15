import { Article, Category, Language, OwnerUser } from '../types';

export interface ArticleFilterOptions {
  language?: 'all' | Language;
  category?: 'all' | Category;
  search?: string;
  onlyBreaking?: boolean;
  sortBy?: 'latest' | 'trending';
}

export const ALL_CATEGORIES: Category[] = [
  'sri_lanka',
  'world',
  'politics',
  'business',
  'sports',
  'entertainment',
  'technology',
  'weather',
];

export function estimateReadMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function computeTrendingScore(article: Pick<Article, 'views' | 'shares' | 'isBreaking'>): number {
  return article.views + article.shares * 4 + (article.isBreaking ? 150 : 0);
}

export function filterAndSortArticles(
  articles: Article[],
  options: ArticleFilterOptions
): Article[] {
  const query = (options.search || '').trim().toLowerCase();
  const filtered = articles.filter((a) => {
    if (a.status !== 'published') return false;
    if (options.language && options.language !== 'all' && a.language !== options.language) {
      return false;
    }
    if (options.category && options.category !== 'all' && a.category !== options.category) {
      return false;
    }
    if (options.onlyBreaking && !a.isBreaking) {
      return false;
    }
    if (query) {
      const haystack = [
        a.title,
        a.summary,
        a.content,
        a.authorName,
        a.category,
        ...a.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    if (options.sortBy === 'trending') {
      const diff = computeTrendingScore(b) - computeTrendingScore(a);
      if (diff !== 0) return diff;
    }
    const timeA = Date.parse(a.publishedAt || a.createdAt) || 0;
    const timeB = Date.parse(b.publishedAt || b.createdAt) || 0;
    return timeB - timeA;
  });
}

export function isAuthorizedStreamUrl(
  url: string,
  authorizedDomains: string[]
): { valid: boolean; reason?: string } {
  const trimmed = url.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Stream URL is empty.' };
  }
  if (trimmed.startsWith('/api/') || trimmed.startsWith('/streams/')) {
    return { valid: true };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, reason: 'Only HTTP/HTTPS stream URLs are supported.' };
    }
    if (authorizedDomains.length === 0) {
      return { valid: true };
    }
    const host = parsed.hostname.toLowerCase();
    const match = authorizedDomains.some((domain) => {
      const clean = domain.trim().toLowerCase();
      if (!clean) return false;
      return host === clean || host.endsWith(`.${clean}`);
    });
    if (!match) {
      return {
        valid: false,
        reason: `Domain "${host}" is not in the authorized MediaMTX/CDN list.`,
      };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Malformed stream URL.' };
  }
}

export function isSingleOwner(user: Pick<OwnerUser, 'isOwner'> | null): boolean {
  return Boolean(user && user.isOwner);
}

export function validateArticleDraftInput(input: {
  title: string;
  summary: string;
  content: string;
}): string[] {
  const errors: string[] = [];
  if (input.title.trim().length < 3 || input.title.trim().length > 200) {
    errors.push('Headline must be between 3 and 200 characters.');
  }
  if (input.summary.trim().length < 10 || input.summary.trim().length > 500) {
    errors.push('Short summary must be between 10 and 500 characters.');
  }
  if (input.content.trim().length < 20 || input.content.trim().length > 40000) {
    errors.push('Full article body must be between 20 and 40,000 characters.');
  }
  return errors;
}
