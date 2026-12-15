import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_CATEGORIES,
  estimateReadMinutes,
  filterAndSortArticles,
  isAuthorizedStreamUrl,
  isSingleOwner,
  validateArticleDraftInput,
} from './newsEngine';
import { Article } from '../types';

const sampleArticles: Article[] = [
  {
    id: 'a1',
    title: 'Sample: Colombo Port Terminal Update',
    summary: 'Maritime freight capacity expands across regional shipping lanes.',
    content: 'Full editorial report covering trade corridors and deep-water logistics infrastructure.',
    category: 'sri_lanka',
    language: 'en',
    mediaType: 'image',
    tags: ['sri lanka', 'business'],
    status: 'published',
    isBreaking: true,
    isFeatured: true,
    authorId: 'owner1',
    authorName: 'AM PM Desk',
    views: 520,
    shares: 40,
    publishedAt: '2026-12-14T10:00:00Z',
    createdAt: '2026-12-14T09:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
    isSample: true,
  },
  {
    id: 'a2',
    title: 'தமிழ் தொழில்நுட்ப மாநாடு',
    summary: 'புதிய டிஜிட்டல் ஆய்வு மையம் திறந்து வைக்கப்பட்டது.',
    content: 'தமிழ் மொழித் தொழில்நுட்ப வளர்ச்சிக்கான புதிய ஆய்வுத் திட்டங்கள் அறிவிக்கப்பட்டன.',
    category: 'technology',
    language: 'ta',
    mediaType: 'image',
    tags: ['tech'],
    status: 'published',
    isBreaking: false,
    isFeatured: false,
    authorId: 'owner1',
    authorName: 'AM PM Desk',
    views: 900,
    shares: 100,
    publishedAt: '2026-12-14T08:00:00Z',
    createdAt: '2026-12-14T07:00:00Z',
    updatedAt: '2026-12-14T08:00:00Z',
    isSample: true,
  },
  {
    id: 'a3',
    title: 'Draft Article',
    summary: 'Should remain hidden from public visitors.',
    content: 'This draft content should remain strictly hidden from public reader feeds.',
    category: 'politics',
    language: 'en',
    mediaType: 'none',
    tags: [],
    status: 'draft',
    isBreaking: false,
    isFeatured: false,
    authorId: 'owner1',
    authorName: 'AM PM Desk',
    views: 0,
    shares: 0,
    createdAt: '2026-12-14T11:00:00Z',
    updatedAt: '2026-12-14T11:00:00Z',
  },
];

test('ALL_CATEGORIES contains all 8 required news sections', () => {
  assert.deepEqual(ALL_CATEGORIES, [
    'sri_lanka',
    'world',
    'politics',
    'business',
    'sports',
    'entertainment',
    'technology',
    'weather',
  ]);
});

test('filterAndSortArticles excludes drafts and filters by language, category, and search', () => {
  const pub = filterAndSortArticles(sampleArticles, { language: 'all', sortBy: 'latest' });
  assert.equal(pub.length, 2);
  assert.equal(pub[0].id, 'a1');

  const tamilOnly = filterAndSortArticles(sampleArticles, { language: 'ta' });
  assert.equal(tamilOnly.length, 1);
  assert.equal(tamilOnly[0].id, 'a2');

  const sriLankaOnly = filterAndSortArticles(sampleArticles, { category: 'sri_lanka' });
  assert.equal(sriLankaOnly.length, 1);
});

test('isAuthorizedStreamUrl checks domain allowlist and blocks unsafe schemes', () => {
  const allowlist = ['stream.ampmnews.media', 'test-streams.mux.dev'];
  assert.equal(isAuthorizedStreamUrl('https://stream.ampmnews.media/live/ampm/index.m3u8', allowlist).valid, true);
  assert.equal(isAuthorizedStreamUrl('https://evil.example/live.m3u8', allowlist).valid, false);
  assert.equal(isAuthorizedStreamUrl('javascript:alert(1)', allowlist).valid, false);
});

test('single-owner check and article draft validation', () => {
  assert.equal(isSingleOwner(null), false);
  assert.equal(isSingleOwner({ isOwner: false }), false);
  assert.equal(isSingleOwner({ isOwner: true }), true);
  assert.equal(estimateReadMinutes('word '.repeat(450)), 3);
  assert.equal(validateArticleDraftInput({ title: 'Hi', summary: 'Short', content: 'Too short' }).length, 3);
});
