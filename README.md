# Cosmic Now — transit reading prototype

Frontend-only prototype of a mobile-first astrology site: birth data → free transit preview → (mock) payment → PDF by (mock) email, plus a password-protected admin.

```bash
npm install
npm run dev      # http://localhost:5173  ·  admin: /admin (password: admin)
npm test         # astronomy, time-zone, transit and PDF tests
npm run build
```

## What is real vs. simulated

| Real | Simulated |
|---|---|
| Planet positions (astronomy-engine, MIT), ASC/MC, Placidus houses | Payment (Stripe-like form) |
| Historical time zones / DST (IANA database via Luxon) | Email delivery (Outbox page) |
| Transit search: first entry → last exit across retrogrades, exact hits, time of day for fast planets | Google Drive text library (generated placeholders + a few hand-written texts) |
| Editable orb matrix (planet × aspect × natal point) | Persistence (localStorage, behind `src/api/*`) |
| PDF generation (jsPDF) | Place search falls back to a bundled city list when offline |

Chiron uses a two-body orbit approximation (within ~1° for recent decades). Production should use Swiss Ephemeris with a commercial licence (or JPL data) on the server.

## Structure

- `src/astro/` — calculation engine (`transits.ts` is the core), runs in a Web Worker
- `src/api/` — mock backend; each module maps to a future REST endpoint
- `src/data/texts.ts` — mock Drive library, keyed like `"Saturn square Sun"` / `"Saturn in 7th house"`
- `src/pdf/report.ts` — PDF layout
- `src/pages/` — customer funnel; `src/pages/admin/` — admin
