# ServiceSync — Vehicle Service Transparency Platform

ServiceSync is a real-time automotive service transparency platform built across **Next.js (`web/`)** and **Expo React Native (`frontend/`)**, backed by a **self-hosted SQLite database + REST sync API** (with optional **Supabase + Twilio** cloud support).

## Implemented Phases

| Phase | Features | Status |
| :--- | :--- | :--- |
| **Phase 1** | Schema, Auth, Digital Job Card Creation, 6-Stage Customer Live View, Bay Operations | Completed |
| **Phase 2** | Interactive Pre-Work Estimate Approval + Server-Side `in_progress` Constraint Guard | Completed |
| **Phase 3** | Visual Proof Gallery, Red-Circle/Arrow/Pen Defect Annotation Canvas, Estimate Linking | Completed |
| **Phase 4** | Digital Service Receipt, Per-Technician/Garage Star Ratings, Customer Vehicle History Vault | Completed |
| **Phase 5** | Live Customer Notifications (Twilio SMS + Demo Dispatch Log), Production Polish, Web + Mobile Sync | Completed |

## Architecture (No-Cloud / Self-Hosted by Default)
- **Web App (`web/`)**: Next.js 15 App Router UI + `/api/sync` (`node:sqlite` database in `web/data/servicesync.db` + image uploads saved to `web/public/uploads/`).
- **Mobile App (`frontend/`)**: Expo Router app with [LiveSyncHubScreen](frontend/app/live-sync.tsx) connected directly to the shared `web/` server over LAN (`http://<PC-IP>:3000/api/sync`).
- **Optional Cloud Mode**: Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optional `TWILIO_*` keys in `web/.env.local` and run the SQL scripts in `supabase/`.

## Quick Start

### 1. Run the Shared Web Server & Local SQLite Database
```powershell
cd web
npm install
npm run build
npm run start
```
Open http://localhost:3000.

*(For development mode with hot reload, run `npm run dev` instead of `npm run build` + `npm run start`.)*

### 2. Connect the Expo Mobile App (`frontend/`)
Make sure the `web/` server is running on port `3000`, then in a second terminal:
```powershell
cd frontend
npm install
npx expo start
```
Open **Open Live Sync Hub (Web + Mobile)** inside the app. Both Web and Mobile read/write to `web/data/servicesync.db` and `web/public/uploads/` in real time.

## Verification Commands
```powershell
# Type-check, ESLint, Unit & API Tests, Production Build
cd web
npx tsc --noEmit
npm run lint
npm test
npm run build

# Real Chrome Selenium E2E Tests (requires server running on http://localhost:3000)
cd ..\selenium-tests
npm test
```
