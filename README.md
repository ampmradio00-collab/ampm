# AM PM NEWS MEDIA

Tamil-first multilingual digital news platform (**Tamil · English · Sinhala**) built for Responsive Web, Android PWA, and iPhone PWA with live OBS Studio → MediaMTX HLS television streaming, Live Radio, and Single-Owner Admin CMS.

---

## Features & Architecture

- **Languages**: Tamil (`ta`, default), English (`en`), Sinhala (`si`) with instant UI + edition switching.
- **News Sections**: Breaking News ticker, Latest News, Sri Lanka, World, Politics, Business, Sports, Entertainment, Technology, Weather.
- **Live TV (HLS)**: `Camera → OBS Studio → MediaMTX RTMP → HLS (.m3u8) → AM PM NEWS MEDIA`. Real-time manifest health check (`/api/stream/health`) guarantees the `LIVE` indicator only appears when the broadcast is actually online.
- **Live Radio**: Persistent audio player bar + station card with `/api/radio-stream` fallback and Admin URL controls.
- **Single-Owner Admin Console**: Locked exclusively to the single verified website owner (`OWNER_EMAIL` / `OWNER_UID`) via Google Sign-In, Firebase Auth ID token verification (`POST /api/admin/verify`), Firestore rules, and Storage rules. Public admin registration and role selection are completely disabled.
- **Pages & Compliance**: Privacy Policy, Terms & Conditions, Contact Us form, PWA install support (Android & iOS Safari), Dark/Light theme toggle, SEO titles & descriptions.

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and review `OWNER_EMAIL` / `OWNER_UID`:
   ```bash
   cp .env.example .env
   ```
3. Run the development server (Express API + Vite middleware on port 3000):
   ```bash
   npm run dev
   ```
4. Run tests and type checks:
   ```bash
   npx tsx --test src/lib/newsEngine.test.ts firestore.rules.test.ts
   npm run lint
   npm run build
   ```

---

## Single-Owner Admin Setup

1. Ensure `firebase-applet-config.json` contains your Firebase web configuration (`gen-lang-client-0880992500`).
2. Deploy security rules:
   ```bash
   firebase deploy --only firestore:rules,storage
   ```
   *(Verify `ampmradio00@gmail.com` or your owner email matches `firestore.rules` and `storage.rules`.)*
3. Sign in once under **Admin** using Google Sign-In (`ampmradio00@gmail.com`), open **Security & Audit**, copy your Firebase **Owner UID**, and set `OWNER_UID=<your_uid>` in your Cloud Run environment variables.
4. *(Note on Firebase Admin SDK)*: Server-side `/api/admin/verify` uses `firebase-admin/auth` `verifyIdToken` without needing service account secrets on Cloud Run / Starter Tier projects. Never place private service account keys in `src/`.

---

## Live TV Setup: OBS Studio + MediaMTX on VPS

1. On an Ubuntu VPS, install **MediaMTX** and copy `deploy/mediamtx.yml` to `/etc/mediamtx/mediamtx.yml` (update `publishPass` and `hlsAllowOrigin`).
2. Configure **Nginx** + **Let's Encrypt HTTPS** using `deploy/nginx-mediamtx.conf`:
   ```bash
   sudo certbot --nginx -d stream.ampmnews.media
   sudo systemctl reload nginx
   ```
3. Open firewall ports: `1935/tcp` (RTMP ingest), `80/tcp`, `443/tcp` (HTTPS HLS playback).
4. In **OBS Studio → Settings → Stream**:
   - **Service**: Custom
   - **Server**: `rtmp://stream.ampmnews.media:1935/live`
   - **Stream Key**: `ampm?user=ampm_studio&pass=YOUR_SECRET` (or `ampm` if auth is disabled)
   - **Output**: x264, Keyframe Interval `2s`, Profile `main`
5. In **AM PM NEWS MEDIA → Admin → Live TV (OBS) & Radio**:
   - Set **MediaMTX HLS Stream URL** to `https://stream.ampmnews.media/live/ampm/index.m3u8`
   - Add `stream.ampmnews.media` to **Authorized Streaming Domains**
   - Enable **Live TV Broadcast**, click **Test HLS Signal**, and save.

---

## Production Deployment

### 1. Backend on Google Cloud Run
```bash
gcloud run deploy ampm-news-media \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 3000 \
  --set-env-vars "NODE_ENV=production,OWNER_EMAIL=ampmradio00@gmail.com,OWNER_UID=YOUR_UID"
```

### 2. Frontend on Firebase Hosting
```bash
npm run build
firebase deploy --only hosting,firestore:rules,storage
```

### 3. Custom Domain & HTTPS
- Attach your custom domain in **Firebase Hosting → Add Custom Domain** (automatic SSL provisioning) or map your domain in **Cloud Run → Domain Mappings**.
- Update `APP_URL` and `hlsAllowOrigin` in `deploy/mediamtx.yml` / `deploy/nginx-mediamtx.conf` to match your HTTPS domain.

### 4. Android APK, Android PWA & iPhone PWA
- **Downloadable Android APK (`android-app/` + GitHub Actions)**:
  1. Update `web_app_url` in `android-app/app/src/main/res/values/strings.xml` if you attach a custom domain.
  2. Push this project to GitHub — the `.github/workflows/build-android-apk.yml` workflow automatically compiles and provides `AM-PM-NEWS-MEDIA-apk` (`app-debug.apk`) for download under the repository **Actions** tab, OR open `android-app/` in **Android Studio → Build → Build APK(s)**.
- **Android PWA (Chrome)**: Open the site over HTTPS and tap **Install App** (`ஆப் நிறுவு`).
- **iPhone PWA (Safari)**: Tap **Share (`⎙`) → Add to Home Screen** (`முகப்புத் திரையில் சேர்`).
