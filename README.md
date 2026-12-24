# The Trailblazers

A Next.js + Supabase web app for **The Trailblazers** — a private, invitation-only growth community (16+). The site combines the public landing page (with the Camp Out gallery) and the working member/admin app: real auth, database, private file storage, and role-based access.

## What's in this project

- **Public site:** landing page, mission, Camp Out gallery, Join (application + account), Login, legal pages.
- **Member portal (`/portal`):** library/teaching/reading, reflections (private or submitted for review), assignments/submissions, announcements, sessions, progress, profile/contact.
- **Founder dashboard (`/admin`):** applications review/approval, member list, content upload/publish, reflection review & feedback, assignment review & feedback, announcements, sessions, contact messages, CSV member export.
- **Camp Out gallery (`/camp-out`):** automatically shows photos you drop into a folder (no code changes needed).

## 1) Run the website on your PC (step by step)

These steps are for running the site locally on your own Windows PC.

### Prerequisites

1. **Node.js (includes npm).** The project was built and tested with Node.js 26.x (works on current LTS too).
   - Check if you have it: open PowerShell and run `node --version` and `npm --version`.
   - If not installed, download the Windows installer from https://nodejs.org (LTS), install it, then **close and reopen PowerShell** so the `node`/`npm` commands are available.
2. A Supabase project that already has the database schema applied (see section 2 below). The project already includes a `.env.local` with the project URL and publishable (anon) key.

### Start the site

1. Open **PowerShell**.
2. Go to the project folder:
   ```powershell
   cd "C:\Users\HP\Documents\Default Project\trailblazers-starter"
   ```
3. Install dependencies (first time only, or after a clean copy):
   ```powershell
   npm install
   ```
   > If PowerShell blocks `npm` with a script-execution error, use `npm.cmd` instead of `npm` in the commands below (e.g. `npm.cmd install`, `npm.cmd run dev`).
4. Start the development server:
   ```powershell
   npm run dev
   ```
5. Wait until you see `Ready` and `Local: http://localhost:3000`.
6. Open your browser and go to: **http://localhost:3000**

The site is now running on your PC. Keep that PowerShell window open while you use the site. To stop the server, go back to that window and press **Ctrl + C**.

### Run a production-style build locally (optional)

```powershell
npm run build
npm run start
```

Then open http://localhost:3000. (`npm run start` serves the built app; use this to confirm a clean build.)

## 2) Supabase setup (one-time / reference)

The app is wired to the Supabase project in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

- Use the **publishable/anon key only**. **Never** put the `service_role`/secret key in `.env.local` or in any client-side code.
- The full database schema (tables, RLS policies, private `member-files` storage bucket, and the `approve_application` function) is in `supabase/schema.sql`. It was applied in the Supabase SQL Editor (idempotent / safe to re-run).
- Email confirmation is OFF (recommended). In Supabase Dashboard -> Authentication -> Providers -> Email, turn **Confirm email** OFF and Save. Then sign-up creates the account and signs the member in immediately (no confirmation email, no Supabase email rate limit). Membership activation still happens only when the admin approves the request in **/admin -> Members & invitations**. If you keep Confirm email ON, new members must confirm by email before they can sign in.

### Make yourself an admin (first time)

1. Sign up through the site (`/join`).
2. In the Supabase SQL Editor run (replace the email):
   ```sql
   update profiles
   set role = 'admin', status = 'active'
   where id = (select id from auth.users where email = 'YOU@EXAMPLE.COM');
   ```
3. Log in at `/login` — you’ll be taken to `/admin`.

## 3) Adding Camp Out photos (no code changes)

The Camp Out page reads images directly from the folder on disk.

1. Drop image files into: `public/camp-out/`
2. Supported formats: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif` (you can mix formats).
3. Files are shown in alphabetical/numeric order — a simple way to control order is to name them `camp-01.jpg`, `camp-02.jpg`, etc.
4. Refresh the site. The landing-page teaser (first 2 photos) and the `/camp-out` gallery update automatically.

Notes:
- Optional captions: create `public/camp-out/captions.json` mapping filename to caption, e.g.
  ```json
  { "camp-01.jpg": "The bonfire evening", "camp-02.jpg": "Morning by the lake" }
  ```
- This auto-pickup works when the app is running from this folder (`npm run dev` or `npm run build && npm run start`), because it reads the folder at request time.
- **Important for serverless deploys (e.g. Vercel):** files inside `public/` are bundled at build time. New photos dropped into the folder after deploy will **not** appear until you redeploy/rebuild. For a server/PC/VPS deployment (`next start`) it works live.

## 4) Project structure (key files)

- `app/page.js` — landing page (includes Camp Out teaser)
- `app/camp-out/` — Camp Out page + gallery client component
- `app/api/campout/route.js` — serves the photo list JSON
- `lib/campout.js` — scans `public/camp-out/` for images
- `app/join`, `app/login`, `app/reset-password` — auth/application flows
- `app/portal/` — member portal
- `app/admin/` — founder dashboard
- `app/read/[id]` — reader
- `components/` — Nav, Footer, Effects (motion), Supabase helpers
- `lib/supabase-browser.js`, `lib/supabase-server.js` — Supabase clients
- `app/globals.css` — styles (landing + portal/admin)
- `public/img/` — brand/hero images; `public/camp-out/` — gallery photos
- `supabase/schema.sql` — database schema, RLS, storage policies, RPC
- `.env.local` — Supabase URL + publishable key (local only, not committed)

## 5) Notes / safety

- No real members are pre-loaded. The test accounts used during development can be removed from Supabase Auth/`profiles` when you’re ready.
- Member-uploaded files are stored in the private `member-files` storage bucket; downloads are gated by RLS/policies (published + download-allowed items).
- `npm run build` should pass cleanly before deploying.

## 6) Deploying (overview)

- Push the project to GitHub, import into Vercel (or another Next.js host), and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as environment variables.
- In Supabase Auth settings, set the Site URL / Redirect URLs to your deployed domain (and keep `http://localhost:3000` for local dev).
- Remember the Camp Out photo note above: on Vercel, redeploy after adding new `public/camp-out/` photos (or host on a persistent server for live folder pickup).
