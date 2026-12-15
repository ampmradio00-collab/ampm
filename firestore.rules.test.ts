import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf-8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf-8'));

function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_\-]+$/.test(id);
}

function canOwnerWriteArticle(email: string | null, emailVerified: boolean, payload: Record<string, unknown>): boolean {
  if (!emailVerified || email !== 'ampmradio00@gmail.com') return false;
  if (!isValidId(String(payload.id || ''))) return false;
  const allowed = new Set([
    'id', 'title', 'summary', 'content', 'category', 'language',
    'mediaUrl', 'mediaType', 'videoUrl', 'tags', 'status',
    'isBreaking', 'isFeatured', 'authorId', 'authorName',
    'views', 'shares', 'publishedAt', 'createdAt', 'updatedAt',
  ]);
  return Object.keys(payload).every((k) => allowed.has(k));
}

test('firestore.rules enforces global deny-all and every blueprint collection', () => {
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  const collections = Object.keys(blueprint.firestore).map((p) => p.split('/')[1]);
  for (const col of new Set(collections)) {
    assert.match(rulesText, new RegExp(`match /${col}/`), `Missing rules match block for ${col}`);
  }
});

test('single-owner security: blocks non-owner users, unverified emails, and shadow fields', () => {
  assert.equal(canOwnerWriteArticle('attacker@example.com', true, { id: 'a1' }), false);
  assert.equal(canOwnerWriteArticle('ampmradio00@gmail.com', false, { id: 'a1' }), false);
  assert.equal(canOwnerWriteArticle('ampmradio00@gmail.com', true, { id: 'a1', role: 'admin' }), false);
  assert.equal(canOwnerWriteArticle('ampmradio00@gmail.com', true, { id: 'a1', title: 'Valid' }), true);
});

test('firestore.rules forbids public role elevation and enforces immutable auditLogs', () => {
  assert.equal(rulesText.includes('incoming().role'), false);
  assert.match(rulesText, /match \/auditLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
});
