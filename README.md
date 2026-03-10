# MatTracker

A family expense tracker — no backend, no database. Log expenses from your phone,
sync to GitHub, mirror to Google Sheets. Installable as a PWA on iOS and Android.

**Live URL:** YOUR_VERCEL_URL

---

## Tech stack

- React 18 + Tailwind CSS
- Vite + vite-plugin-pwa (Workbox service worker)
- Vercel (free hosting)
- GitHub repo as JSON data store (Contents API)
- Google Sheets as reporting mirror (GitHub Action)

---

## Data flow

  Browser -> read/write -> GitHub (data/expenses.json)
                                      |
                            GitHub Action on push
                                      |
                                Google Sheet

Optimistic updates. Offline queue retries every 30s when reconnected.

---

## Run locally

  npm install
  cp .env.example .env.local   # fill in VITE_ values
  npm run dev

---

## Deploy

Push to main triggers .github/workflows/deploy.yml -> Vercel.
See VERCEL_SETUP.md for first-time Vercel setup.

---

## Family access

Share the Vercel URL + 4-digit PIN (VITE_APP_PIN).

- iPhone: Safari -> Share icon -> Add to Home Screen
- Android: Chrome -> menu -> Add to Home Screen

Works fully offline after first load.
