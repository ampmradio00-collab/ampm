import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseAppletConfig = fs.existsSync(firebaseConfigPath)
  ? (JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as { projectId?: string })
  : {};

// Initialize Firebase Admin Auth strictly for verifyIdToken (requires no IAM role)
const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID || firebaseAppletConfig.projectId,
    });
const adminAuth = getAuth(adminApp);

const CONFIGURED_OWNER_UID = (process.env.OWNER_UID || '').trim();
const CONFIGURED_OWNER_EMAIL = (process.env.OWNER_EMAIL || 'ampmradio00@gmail.com').trim().toLowerCase();

function isBlockedPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '::1' || h.endsWith('.local')) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) {
    return true;
  }
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function buildBroadcastWavBuffer(): Buffer {
  const sampleRate = 22050;
  const durationSec = 6;
  const numSamples = sampleRate * durationSec;
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const env = Math.sin((Math.PI * (i % sampleRate)) / sampleRate) * 0.25;
    const wave =
      Math.sin(2 * Math.PI * 261.63 * t) * 0.4 +
      Math.sin(2 * Math.PI * 392.0 * t) * 0.35 +
      Math.sin(2 * Math.PI * 587.33 * t) * 0.25;
    const sample = Math.max(-1, Math.min(1, wave * env));
    buf.writeInt16LE(Math.round(sample * 12000), 44 + i * 2);
  }
  return buf;
}

const cachedWav = buildBroadcastWavBuffer();

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'AM PM NEWS MEDIA', timestamp: new Date().toISOString() });
  });

  // Server-side Single Owner verification using Firebase Admin SDK verifyIdToken
  app.post('/api/admin/verify', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ isOwner: false, error: 'Missing Bearer ID token.' });
      return;
    }
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      const email = (decoded.email || '').toLowerCase();
      const emailVerified = Boolean(decoded.email_verified);
      const matchesUid = CONFIGURED_OWNER_UID ? decoded.uid === CONFIGURED_OWNER_UID : true;
      const matchesEmail = email === CONFIGURED_OWNER_EMAIL;
      const isOwner = Boolean(emailVerified && matchesUid && matchesEmail);

      res.json({
        isOwner,
        uid: decoded.uid,
        email: decoded.email || '',
      });
    } catch {
      res.status(401).json({ isOwner: false, error: 'Invalid or expired Firebase ID token.' });
    }
  });

  // Real HLS Stream Health Probe with SSRF validation (never fakes LIVE state)
  app.get('/api/stream/health', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    if (!rawUrl) {
      res.json({ live: false, reason: 'No HLS URL configured.' });
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.json({ live: false, reason: 'Malformed HLS stream URL.' });
      return;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      res.json({ live: false, reason: 'Only HTTP/HTTPS stream URLs are permitted.' });
      return;
    }
    if (isBlockedPrivateHost(parsed.hostname)) {
      res.json({ live: false, reason: 'Private or loopback hostnames are blocked.' });
      return;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const upstream = await fetch(parsed.toString(), {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'application/vnd.apple.mpegurl, application/x-mpegURL, */*' },
      });
      clearTimeout(timer);

      if (!upstream.ok) {
        res.json({
          live: false,
          statusCode: upstream.status,
          reason: `Stream server returned HTTP ${upstream.status}.`,
        });
        return;
      }
      const bodySnippet = (await upstream.text()).slice(0, 200);
      const isValidManifest = bodySnippet.includes('#EXTM3U');
      res.json({
        live: isValidManifest,
        statusCode: upstream.status,
        reason: isValidManifest ? undefined : 'Stream URL did not return a valid HLS (#EXTM3U) playlist.',
      });
    } catch {
      res.json({
        live: false,
        reason: 'Live broadcast server is unreachable or offline.',
      });
    }
  });

  app.get('/api/radio-stream', (_req, res) => {
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Accept-Ranges', 'bytes');
    res.send(cachedWav);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AM PM NEWS MEDIA server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
