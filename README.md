# NutriWise AI

Next.js App Router with a browser diary and optional Supabase accounts. Use Node 22 or 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm start
```

Run dev and production servers separately. The dev and build scripts copy the English Tesseract worker, model and WebAssembly into public/ocr. For a browser smoke test start the production server and run `node smoke.mjs` on Linux with Chromium at /usr/bin/chromium. The fixture is an artificial flat label. Test real packages separately.

## Try it

The local sample is editable. Start fresh clears the local journal and opens profile settings. Local data is stored unencrypted in this browser. Avoid shared devices. Signing in switches to a separate journal. Export JSON from Settings → Account & data before clearing. Start with a name or skip all profile questions.

Use Add food → Review for local parsing, or try “three idlis with sambar”. A plus in Quick add immediately records the serving for the selected date and current meal period. Tap a logged food to edit, move or delete it. The heart saves a favourite. Yesterday lists earlier meals by date. Save recipe creates a whole batch and only carries nutrients known across every ingredient. For partial batches enter a fractional quantity. Mark each day complete when finished to enable pattern analysis.

## Cloud setup

1. Create a Supabase project and run schema.sql once in SQL Editor. Enable email/password and optionally Google in Auth. Configure the application origin as Site URL and allow the exact deployed and local origins for recovery and OAuth redirects. Use the Supabase callback URL in Google's OAuth client.
2. Copy .env.example to .env.local or use Vercel environment settings. Configure both public Supabase values together and keep the service role key server-side. Rebuild after changing public values. Validate RLS with two separate users including storage read, replace and deletion. The server authenticates the bearer token before any privileged account action. The private bucket holds only the latest JPEG when opted in. Download or clear it separately via Account. Disabling retention stops future uploads. Account deletion removes this image and cascades journal and usage rows.
3. Set USDA_KEY from FoodData Central. Search returns the first Foundation or SR Legacy match for review. Barcode lookup sends the code to Open Food Facts (https://world.openfoodfacts.org, ODbL). Verify product quantity and preparation. Photos from images.unsplash.com are illustrative. Built-in portions including Indian dishes are illustrative estimates, with sparse nutrient coverage. Replace with a curated licensed catalogue before clinical or commercial use.
4. VISION_URL accepts an OpenAI-compatible JSON chat completions endpoint. Set VISION_MODEL and VISION_KEY for vision and AI text. Both send catalogue names plus the chosen input to that provider. Check its data use terms and consent requirements. Responses only select items and portions. The server enforces 20 calls per account per UTC database day. Voice recognition may send audio to the browser vendor. English OCR runs locally. Ordinary diary entries and reports require no model.
5. Generate a VAPID pair with `npx web-push generate-vapid-keys`. Set NEXT_PUBLIC_VAPID, VAPID_PRIVATE, VAPID_CONTACT and a random CRON_SECRET. Deploy the project root on Vercel with a plan supporting 15-minute cron, or schedule authenticated GET /api/cron externally every 15 minutes with Authorization Bearer CRON_SECRET and omit vercel.json. Only run one scheduler. Push requires HTTPS, browser support and permission. On iOS use the installed web app. Select categories and register the device. One device per profile. Each category has one delivery time on eligible days, within the following 15 minutes. Equal quiet times disable quiet hours. Re-register after a time-zone change. In-app notices last an hour while the app is open. Test delivery, quiet hours, permissions and account removal before launch.

## Interpretation and release limits

Totals are estimates. Unknown entries are omitted from known subtotals and marked in View all. Energy numbers use kcal. Label scanning looks for a leading numeric column, normalizes units and flags low-confidence reads. Verify headers, reference size, percentages and every field. It cannot reliably separate arbitrary columns, infer missing values, flatten curved surfaces or correct severe perspective. Never rely on OCR for allergy safety. Browser speech and limited Tamil/Tanglish aliases depend on device and input. The interface is English.

Adult defaults use Mifflin–St Jeor (PMID 2305711), activity multipliers, 0.8 g/kg protein, illustrative macro allocations and US dietary reference intakes. See https://ods.od.nih.gov/HealthInformation/nutrientrecommendations.aspx and https://www.who.int/news-room/fact-sheets/detail/healthy-diet. Limits and pattern thresholds are educational summaries of logs. Three out-of-range days at 60% or more and fourteen at 70% or more distinguish recurring and sustained observations. These thresholds have no clinical meaning. History is evaluated against current settings. Consult qualified professionals for restricted diets. Food suggestions are suppressed for free-text restrictions and allergies. Budget, cuisine and several goals are recorded for reference only.

Before public launch, clinically review content, validate providers and account flows, test accessibility and representative camera devices, implement appropriate privacy notices and retention rules, and rate-limit public endpoints. The journal is a single RLS-protected JSON document per user with an 8 MB cap, serialized writes per tab and last-writer-wins across devices. Normalize daily rows and add concurrency protection for larger deployments. Push currently scans journals sequentially and lacks retry deduplication. The manifest and service worker support installation and notifications. Offline page caching is not implemented.
