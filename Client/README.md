# Sketch Flow Client

Vite + React frontend for Sketch Flow.

## Requirements

- Node.js 20.19+ (or 22.12+)
- npm 10+

## Local development

```bash
npm ci
npm run dev
```

Copy `.env.example` to `.env` and fill in the values before running the app.

## Production build

```bash
npm run build
npm run preview
```

The production output is written to `dist/`.

## Deploying to Vercel

1. Import this repository in Vercel and set the project **Root Directory** to `Client`.
2. Vercel detects the Vite framework automatically. The included `vercel.json` sets:
   - Install command: `npm ci`
   - Build command: `npm run build`
   - Output directory: `dist`
   - SPA fallback to `index.html`
3. Add these environment variables in **Project Settings → Environment Variables**:
   - `VITE_API_URL` — backend API URL, including `/api` (for example `https://api.example.com/api`)
   - `VITE_WS_URL` — Socket.IO server origin (for example `https://api.example.com`)
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Add the Vercel deployment domain to the authorized domains in the Firebase console if Google sign-in is used.
5. Redeploy after changing environment variables so the new values are included in the build.
