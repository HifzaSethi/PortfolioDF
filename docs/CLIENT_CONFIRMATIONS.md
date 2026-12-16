# Digital Field. (`DF.`) — Client Confirmations & Production Hand-Off

**Website:** `https://digitalfield.co`  
**Identity Release:** v1.1 (Parts 1–7 Complete)  
**Target Migration Note:** The `/admin` Supabase CMS is a transitional management tool for this build and is **retired once the production Webflow site goes live**.

---

## 1. Managing Director (MD) Decisions Required

1. **Final Typography (English & Arabic)**
   - **Current state:** Self-hosted system UI stack (`--font-sans`, `--font-display`, `--font-arabic` defined in `src/styles/tokens.css` and `src/styles/fonts.css`). External Google Fonts (including `Sora`) have been completely removed per client instruction.
   - **Action needed:** Select the final licensed WOFF2 display/body typeface for English and the final licensed Arabic typeface for `--font-arabic`, then drop the self-hosted `.woff2` files into `src/styles/fonts.css`.
2. **Primary Positioning Line**
   - **Current state:** `"digital & intelligence consultancy"` (`POSITIONING_LINE` in `src/config/brand.ts`).
   - **Alternative under review:** `"Digital Performance & Intelligence Consultancy"`. Confirm final approved wording.
3. **Webflow Plan & Localization Add-On**
   - Confirm target Webflow hosting tier and whether Webflow Localization will be licensed prior to migrating static routes and `/ar/...` mirror pages.
4. **Arabic Launch Timing (`src/i18n/status.json`)**
   - **Current state:** All 14 `/ar/...` mirror routes are wired, render `dir="rtl"` + RTL logical layout, carry `noindex, nofollow, noarchive` (`ARABIC_ROUTE_STATUS`), and are excluded from `public/sitemap.xml` and `hreflang`. Zero machine-translated copy has been added (`// AR_COPY_PENDING`).
   - **Action needed:** Decide whether native Arabic copy by DF. Studio launches Day 1 or post-launch. Mark each route `"complete"` in `src/i18n/status.json` as native copy is approved to enable indexing, `hreflang="en"|"ar"|"x-default"`, and inclusion in `public/sitemap.xml`.
   - *Layout preview:* Append `?lang=ar-test` on development builds to test RTL layout before native Arabic copy arrives.
5. **Client Names & Logos Authorization**
   - Confirm written permission for every client brand name and logo before adding them to the site. Zero unapproved client names, metrics, or quotes are published in this build.
6. **Approved Case Studies**
   - Provide approved case studies with verified metrics, client attribution, quotes, and publication permissions for Work/Industries sections.
7. **Featured Industries Scope (`SHOW_ALL_INDUSTRIES`)**
   - **Current state:** 9 industries displayed (`SHOW_ALL_INDUSTRIES = true` in `src/config/brand.ts`), with Hospitality featuring a dedicated deep-dive page (`/hospitality`).
   - **Action needed:** Confirm whether all 9 sectors remain live at launch or whether to restrict to Hospitality initially (`SHOW_ALL_INDUSTRIES = false`).
8. **Leadership Visibility on About (`/about`)**
   - Confirm founder/leadership bio text, role titles, and approved portrait photography visibility on the About page.
9. **"Ask DF." AI Chat Launch Decision**
   - **Current state:** Switched **OFF** by default on public pages (`fetchPublicChatConfig()` requires Admin mode = Public AND visitor Functional consent).
   - **Action needed:** MD to decide whether to enable "Ask DF." publicly at launch or keep it disabled.
   - **Compliance notes:** Conversation logging mode is configured inside **Admin -> AI Assistant**. When enabled publicly, the approved **Privacy Policy MUST explicitly disclose the "Ask DF." AI assistant** and any conversation logging performed for quality review.
10. **Founding Year Confirmation**
    - **Current state:** `FOUNDING_YEAR = '2021'` (`src/config/brand.ts`). Confirm final corporate founding year.
11. **Real Photography & DF. Studio Showreel Dates**
    - Provide delivery dates and final assets (AVIF/WebP sets + Vimeo ID for `SITE_CONFIG.showreelVimeoId`) to replace placeholder/ambient surfaces and shot briefs.

---

## 2. Practice & Room Owners — Technical & Scope Confirmations

1. **Performance Marketing (`/services/performance-marketing`)**
   - Confirm exact active channel scope—specifically **GDS, Amadeus, Sabre, Travelport, CTV, DOOH, and Apple Search Ads**.
2. **Search Intelligence (`/services/search-intelligence`)**
   - Confirm deliverable boundaries across **SEO, AEO, AIO, GEO, GAIO, and AXO**—specifically whether **Wikipedia and Wikidata entity management/edits** and **AI-agent conversion measurement** are included in standard scopes.
3. **Growth Marketing (`/services/growth-marketing`)**
   - Confirm inclusion and exact naming of **"Product-Led Growth"** and **"Product Onboarding Campaigns"** within the lifecycle loop.
4. **Digital Transformation (`/services/digital-transformation`)**
   - Confirm capability boundaries for **"Cybersecurity & Compliance Support"** and **"Cloud & Platform Migration"**.
5. **"DF. Intelligence Framework" Trademark Status (`SHOW_TM`)**
   - **Current state:** `SHOW_TM = false` in `src/config/brand.ts` (all `™` symbols suppressed). Set to `true` only once trademark registration/filing is legally cleared.
6. **Internal-Traffic Cookie Name (`INTERNAL_TRAFFIC_COOKIE`)**
   - **Current state:** `df_internal=1` (365 days, `SameSite=Lax`) set on `?df_internal=1`, then stripped via `history.replaceState`.
   - **ACTION REQUIRED — CONFIRM exact cookie name with the tracking team** (`INTERNAL_TRAFFIC_COOKIE` in `src/config/brand.ts`) to ensure GTM container `GTM-WV2KR6ZL` filters internal visits accurately.
7. **Approved Legal Copy: Privacy Policy & Cookie Policy (EN & AR)**
   - **Current state:** `/privacy`, `/ar/privacy`, and `/cookies` render directly from `src/content/privacy.en.ts`, `src/content/privacy.ar.ts`, and `src/content/cookies.en.ts`. A dev-only banner displays `"Content pending legal approval"` while placeholder text remains. No legal wording was invented.
   - **Action needed:** Legal team to supply approved English and Arabic text (explicitly mentioning Google Consent Mode v2 categories, `df_consent`, `df_internal`, and **"Ask DF." AI chat** if enabled).
8. **WhatsApp Business Number (`SITE_CONFIG.contact.whatsappNumber`)**
   - **Current state:** Empty (`''`); WhatsApp buttons and chat hand-off links stay hidden until populated. Supply official E.164 WhatsApp number.
9. **Social Profile URLs (`SITE_CONFIG.socialProfiles`)**
   - **Current state:** Empty (`[]`); Organization JSON-LD `sameAs` and footer links omit unconfirmed profiles. Supply official LinkedIn, Instagram, X, and Vimeo URLs.
10. **Contact Form Delivery, Notifications & Auto-Reply**
    - Configure `SITE_CONFIG.contact.contactEndpoint` (and optional `VITE_RECAPTCHA_SITE_KEY` in `.env` if reCAPTCHA v3/bot protection is enabled).
    - **Backend responsibility:** Lead storage, email notification routing to practice owners (`hello@digitalfield.co` / `business@digitalfield.co`), and automated confirmation auto-reply emails are **backend responsibilities** handled by the configured endpoint/Edge Function—not simulated client-side.
    - Also review **Admin -> Site Settings** before any transitional use to replace any personal Gmail test recipient with corporate `hello@digitalfield.co` / `business@digitalfield.co`.

---

## 3. Infrastructure & Deployment Reminders (from Parts 5–7)

- **SPA Fallback & Redirects:** `public/_redirects` configures legacy WordPress `301` redirects (`/contact-us/`, `/privacy-policy/`, `/privacy-policy-ar/`, `/coming-soon/`) and `/* /index.html 200`. Ensure the production host (Cloudflare Pages / Netlify / Nginx / Webflow) enforces equivalent HTTP redirects and fallback routing.
- **Static Head HTML vs True SSR:** `scripts/build-static-routes.mjs` writes per-route `dist/<path>/index.html` with unique `<title>`, `<meta name="description">`, `canonical`, OpenGraph, Twitter, and JSON-LD tags. For full crawlable body HTML before client hydration, migrating to true SSR or Webflow native rendering in production is recommended.
- **Google Tag Manager (`GTM-WV2KR6ZL`):** All 6 Consent Mode v2 storage types default to `denied` (`security_storage: 'granted'`) before the single GTM script loads, restoring from the 12-month `df_consent` cookie if present. No standalone GA4 or pixel scripts exist in the codebase.
