# Digital Field. — Identity v1.1 Redesign: Prompts for Google AI Studio (7 parts)

**How to use:** paste ONE part at a time into AI Studio, in order, and wait for lint and build to pass before the next. Everything under a part's heading (up to the next `=====` line) is the prompt. After each part, push to GitHub so progress cannot be lost.

**Before Part 1:** unzip `df-v11-assets.zip` into the project root (keeping folders).

**Source of these prompts:** the client's "Prototype Review & Developer Brief" (12 Dec 2026) plus a review of the GitHub code at commit `a148cf3`.

**Scope note:** the client's production build will later move to Webflow. This React site is the high-fidelity prototype, so these prompts implement every front-end item that can live here (identity, motion, pages, real paths, SEO files, consent, tracking, Arabic/RTL structure). Items that need the client's decisions or content are listed in Part 7 as hand-off notes. They are not invented.

---

=====
# PART 1 of 7 — IDENTITY v1.1: COLOURS, THEMES, TYPE, LOGO, REMOVE AI IMAGES
=====

CONTEXT: You are updating the existing Digital Field. (DF.) website in this project (Vite 8, React 19, TypeScript strict with noUnusedLocals, Tailwind v4, react-router-dom v7, GSAP 3.15 and Lenis, motion, three, Supabase admin and AI chat). The client's brief (DF. Identity v1.1, 12 Dec 2026) wants a black-led, premium consultancy site in the style of iklipseworld.com. This is PART 1 of 7. RULES: inspect before editing; change incrementally and reuse components; keep `npm run lint` and `npm run build` passing; expose no secrets; do not break Supabase, admin, AI assistant, auth or contact logic; no placeholder, AI-stock or "coming soon" text in the UI; every colour, font and copy constant lives in tokens or config, not hard-coded; finish with the files changed and anything you could not verify.

TASK 1.1 COLOUR TOKENS. In `src/styles/tokens.css` replace the current palette with the Identity v1.1 raw tokens: --black #0A0A0F (near-black, never pure black); --white #F4F4F4; --gray #C1C1C1; --blue #0057FF and --blue-hi #1A73FF; --purple #9D00FF and --purple-soft #A855F7; --pink #FF2E9E and --pink-hi #FF3D9A; --green #00FF9D and --green-hi #39FF6A. Rename every `--violet`, `--magenta` and `--electric-blue` use (about 200 in .tsx/.ts) to the new names; do not leave aliases. RETIRED colours must disappear from the whole repository (src, index.html, public, docs, supabase seeds, SVG files): #F6F5F1, #ECEAE3, #1A4CE8, #B34FFF, #E23389, #010102, #F4F1EA. When you finish, a case-insensitive grep for these seven values must return nothing. Canvas, SVG and WebGL code must read colours from CSS variables at runtime, not hard-coded hex.

TASK 1.2 SEMANTIC TOKENS FOR BOTH THEMES (keep the existing semantic names such as --bg-page, --text-primary, --border-subtle, --link-accent, --focus-color).
- NIGHT (default): page #0A0A0F; raised surfaces a 5–8% white tint over it; text #F4F4F4; secondary text #C1C1C1; borders rgba(244,244,244,0.14); links and focus #1A73FF.
- DAY: page #F4F4F4; text #0A0A0F; secondary text rgba(10,10,15,0.68); borders rgba(10,10,15,0.14); links and focus #0057FF.
- CONTRAST FACTS (measured; obey them): on black, white is 17.96:1, gray 10.97:1, #1A73FF 4.65:1, #A855F7 4.99:1, pink 5.77:1, green 14.85:1. On white (#F4F4F4), #0057FF is 5.01:1 and #9D00FF 4.92:1, but #C1C1C1 text is only 1.64:1, pink only 3.11:1 and green only 1.21:1. Therefore: gray is never body or small text on Day (use the secondary text token); pink as text only for large display words (24px or more, or 19px bold) on Day; green is never text or a thin UI line on Day (green fills with black text only); a pink button always has BLACK text (5.77:1), never white (3.11:1).
- ACCENT ROLES: Electric Blue = links, focus states, data highlights. Neon Purple = gradient mesh and the Intelligence practice. Cyber Pink = the logo dot, key highlights, the primary CTA. Digital Green = Growth, positive data, success states. RULE: black leads, accents punctuate; accents are small deliberate moments and the mesh, never large flat areas.
- Status messages must not rely on colour alone (icon plus words).

TASK 1.3 DEFAULT THEME. Night is the default: DEFAULT_THEME = 'night' in `src/hooks/useTheme.tsx`; `index.html` has data-theme="night", meta theme-color #0A0A0F (updated to #F4F4F4 for Day when the theme changes) and the synchronous pre-paint script falls back to 'night'. Day remains available and the choice is remembered per visitor (stored when the visitor toggles). Audit header, footer, cards, forms, chat, admin screens, diagrams and every canvas in BOTH themes and fix anything that is not token-driven (for example the hero orbit and diagram lines that do not follow the theme).

TASK 1.4 GRADIENT MESH (CSS utility). Create `.df-mesh` in `globals.css`: base #0A0A0F, neon purple light pool bottom-left, cyber pink bottom-right, electric blue top-right, centre kept dark; Day variant at lower intensity on #F4F4F4. Use it only for hero areas, final CTA and footer accents, never as a page-wide flat fill.

TASK 1.5 TYPOGRAPHY. Sora is dropped and the final typeface is NOT decided. Remove Sora and every Google Fonts link/preconnect from `index.html` and CSS (nothing may load from Google before consent). Define --font-sans, --font-display and --font-arabic tokens with a neutral system stack for now; add `src/styles/fonts.css` containing a commented @font-face template (self-hosted from `public/fonts/`, font-display: swap) so the chosen face can be swapped in one place. Headlines become larger with fewer words. Create a small `AccentWord` component (one highlighted word per headline, pink, display sizes only on Day).

TASK 1.6 LOGO. Replace the eight `src/assets/brand/logo-*.svg` files with the v1.1 set from `df-v11-assets.zip` (identical geometry; dot #FF2E9E; ink #0A0A0F on light, #F4F4F4 on dark). Never recolour or edit the geometry. Create one constant BRAND_DOT = '#FF2E9E' and use it everywhere the dot appears: logo files, favicon.svg, df-mark-3d.svg, tridi-mark files, the 3D mark materials, the intro, loading skeletons, OG image. The dot must be exactly one colour everywhere (today it is pink in one place and blue in the 3D intro).

TASK 1.7 REMOVE AI STOCK IMAGERY. The client rejected the chrome rings, orbs and AI images. Delete the ten AI image sets in `public/images/` (hero-interlocking-rings, intelligence-wave-sphere, performance-hotel-lobby, search-geodesic-sphere, growth-spiral-rings, transformation-glass-cubes, hospitality-tower-pool, studio-fine-dining, studio-chrome-product-ai, cta-network-graph, and any cta-chrome-coil files) and their entries in `src/data/dfImages.ts`. Remove every use in HomePage, IntelligencePage, SearchIntelligencePage, PerformanceMarketingPage, GrowthMarketingPage, DigitalTransformationPage, StudioPage, IndustriesPage and HospitalityPage; replace each with a `.df-mesh` surface or remove the slot and re-flow the layout (no empty boxes, no "placeholder" labels). Keep the ResponsiveImage component for future real photography. Add from the zip: `public/images/hero-mesh-desktop.webp`, `hero-mesh-mobile.webp`, `public/og-df.jpg`; point og:image and twitter:image at the absolute URL of og-df.jpg (use a SITE_CONFIG.siteUrl constant, https://digitalfield.co).

VERIFY: retired-colour grep is empty; Night and Day both look correct and consistent; no Sora or Google Fonts request in the network tab; one dot colour across logo, favicon, intro and hero mark; no AI stock image remains; lint and build pass.

---

=====
# PART 2 of 7 — HERO (WEBGL MESH + 3D DF. MARK) AND INTRO
=====

CONTEXT: Updating the existing Digital Field. (DF.) site (Vite 8, React 19, TypeScript strict, Tailwind v4, GSAP and Lenis, three, Supabase). This is PART 2 of 7; Part 1 (Identity v1.1 tokens, logo, no AI images) is done, so verify first. Same RULES as Part 1: inspect before editing; incremental; lint and build pass; no secrets; do not break Supabase/admin/chat/contact; everything tokenised.

GOAL: the hero visual is the WebGL gradient mesh in DF. colours plus the 3D DF. mark, with no gate in front. The chrome rings, orbit and wireframe sculpture go away.

TASK 2.1 REMOVE THE OLD SCULPTURE. In `src/components/scene/` (DfSculptureScene.ts, PersistentCanvas.tsx, sculptureChoreography.ts, SceneContext.tsx) and `HeroEcosystemCanvas.tsx` / `Hero3DSlot.tsx`: remove the rings, orbit lines, wireframe core and floating shards. Reuse the scene infrastructure only if it fits; otherwise delete what becomes unused.

TASK 2.2 WEBGL MESH SHADER. Create `HeroMeshCanvas.tsx` (lazy-loaded) with one canvas, one WebGL context. Render a full-screen quad with a custom fragment shader: near-black base #0A0A0F, domain-warped fbm noise producing slow flowing light strands (thin bright lines) in neon purple, electric blue and cyber pink, with a dark centre so text stays readable. Uniforms: time, resolution, pointer (eased), scroll progress, theme palette read from CSS variables. It reacts subtly to cursor and scroll. Render the shader at 0.6 to 0.75 of the canvas resolution, cap frame rate at 60 (30 on low-power or software GL), pause when off-screen or the tab is hidden. Day theme uses a lighter variant on #F4F4F4.

TASK 2.3 3D DF. MARK. In the same scene (render the background quad first with an orthographic pass, clear depth, then the mark with a perspective camera) show the extruded DF. mark built by the existing `dfMark3D.ts` (reuse the geometry builder): chrome or black-glass body, the dot in exactly #FF2E9E (BRAND_DOT) with a soft pink glow, purple and blue rim lights. It floats slowly and is draggable with Pointer Events (drag rotates yaw and pitch with inertia, pitch clamped, returns smoothly to the idle float 1.5s after release). Keyboard: arrow keys nudge rotation, Enter triggers a spin. The mark must not block text or buttons: the canvas has pointer-events only over the mark's area.

TASK 2.4 MOBILE AND FALLBACKS. On widths under 768px, coarse pointers, prefers-reduced-motion, WebGL unavailable or save-data: do NOT run WebGL. Show `public/images/hero-mesh-mobile.webp` (desktop poster on larger screens) with the static official icon (logo-icon-dark.svg) centred, filling the hero with no blank space. The hero height is `100svh` minus a measured header height (CSS variable), not a hard-coded 84px. The current build leaves about 700px of empty space under the hero on mobile; this must be fixed.

TASK 2.5 HERO LAYOUT. Keep the existing H1 "See the whole field." with "field." in cyber pink (AccentWord), one supporting line and the two CTAs. Primary CTA: pink background with black text; secondary: outlined. Headline is large; no eyebrow labels.

TASK 2.6 INTRO REDESIGN (must match the website exactly and must never be a gate). Rework `src/components/intro/*`:
- Show the intro only when ALL are true: the path is the homepage; first visit this session (sessionStorage); the visitor did not arrive from search or ads (no utm_*, gclid, fbclid, ttclid, msclkid, li_fat_id params and document.referrer is not a search engine such as google, bing, duckduckgo, yahoo, yandex, baidu, ecosia); prefers-reduced-motion is not set. It never appears on inner pages or deep links.
- It does not wait for a click: play a short cinematic sequence of at most 3.5 seconds (3D mark settles, soft shine across it, curtains open) and then dismiss itself. The real homepage is rendered underneath from the start; the intro never delays content loading.
- "Skip" is visible from the first frame, first in the tab order; Escape skips; skip is instant.
- Use the same tokens, mesh colours, type and DF. mark materials as the hero. The dot is #FF2E9E. No blue dot. Curtains are #0A0A0F with a faint purple and blue edge light.
- Release the intro WebGL context before the hero canvas mounts (one context at a time).
- Keep a config constant INTRO_REQUIRES_CLICK = false (set to true only if the MD asks for an Explore button).

VERIFY: hero shows mesh plus a draggable pink-dot mark on desktop; mobile shows poster plus static icon with no blank gap; intro appears once, only on the homepage for direct visits, auto-dismisses, never on /contact or deep links, Skip works at every moment; only one WebGL context ever exists; lint and build pass.

---

=====
# PART 3 of 7 — NAVIGATION, MOTION SYSTEM, TRANSITIONS, BUTTONS, LOGO SHINE
=====

CONTEXT: Updating the existing Digital Field. (DF.) site (Vite 8, React 19, TypeScript strict, Tailwind v4, GSAP 3.15 and Lenis, three, Supabase). This is PART 3 of 7; Parts 1–2 are done, so verify first. Same RULES: inspect before editing; incremental; lint and build pass; no secrets; do not break Supabase/admin/chat/contact; tokenised; every effect has a reduced-motion variant and a touch equivalent.

TASK 3.1 FLOATING PILL NAVIGATION. Replace the full-width header (`src/components/layout/Header.tsx`, `MobileNav.tsx`, `MegaMenu.tsx`) with a floating pill centred at the top: logo on the left, links in the centre, theme toggle on the right (desktop). Services opens a mega-menu with the five practices and DF. Studio. The pill uses black glass (blur) and condenses after scrolling. MOBILE: the header stays pinned to the top of the viewport (the current build floats mid-screen while scrolling: move the header out of any ancestor that has transform or overflow, use position fixed with safe-area top padding); the logo shows the icon only; the Day/Night toggle moves INTO the menu; menu items are at least 44px tall.

TASK 3.2 SMOOTH SCROLL AND GSAP. Reuse the existing Lenis and ScrollTrigger integration. Load GSAP plugins and Lenis after first paint (dynamic imports). Disable Lenis, pinning, scrubbing and the WebGL animation under prefers-reduced-motion. Add `data-lenis-prevent` to the chat panel, menus and any inner scroll area. On route change reset scroll immediately and refresh ScrollTrigger.

TASK 3.3 HEADLINE REVEALS. With GSAP SplitText, reveal headlines (h1 and h2 only) line by line, once per section, never on body copy. Split by lines and words only; NEVER by characters (Arabic letters connect). Revert SplitText on resize and wait for fonts to be ready.

TASK 3.4 PINNED SCROLL STORIES (desktop only; below 768px or reduced motion use stacked cards or the existing accessible list view, never shrunken diagrams). Pin and scrub: SignalAlignmentModel (builds from scattered to aligned as the visitor scrolls), EcosystemDiagram (nodes light up along the chain), IntelligenceFramework / IntelligenceTransform (Data → Context → Intelligence → Action driven by scroll instead of Previous/Next buttons). Keep the keyboard controls and accessible list views working.

TASK 3.5 STACKED PANELS. On Home, make consecutive sections rounded panels (24–32px top radius) that slide over the previous one as you scroll (sticky stacking with increasing z-index). A panel taller than the viewport must not stick. On mobile use normal flow with the rounded corners.

TASK 3.6 PAGE TRANSITIONS. On route change a black rounded panel with a faint purple-blue edge light slides up over the page (route swaps at the midpoint) and slides away, about 700ms total with the existing easing tokens. Reduced motion: 150ms fade. Preserve scroll reset and focus management.

TASK 3.7 BUTTONS AND TOGGLE. Primary buttons (pink, black text): subtle 3D tilt toward the pointer (max 6 degrees, desktop), a sheen sweep on hover, a pressed state that moves 2px back with a compressed shadow, blue focus ring. Magnetic pull (6px or less) only on the hero CTA and final CTA. Day/Night toggle: use the View Transitions API (document.startViewTransition) so the new theme expands as a circle from the toggle (about 600ms), with a 250ms crossfade fallback and instant under reduced motion; the sun/moon icon flips in 3D. Push no analytics here (Part 6 adds events).

TASK 3.8 LOGO SHINE. In the logo component (`Logo.tsx`, `BrandLogo.tsx`) add a shine that travels through the whole logo (icon and the "Digital Field." text) once about 600ms after load and again on hover and keyboard focus. Implement it with a pseudo-element whose CSS mask-image is the logo SVG itself, so the highlight appears only inside the letters, with a slanted white-to-transparent gradient moving across in about 900ms. The logo's colours and geometry are never altered. No shine under reduced motion.

TASK 3.9 CURSOR AND HOVER. Keep the existing LiquidCursor but make it subtle and recolour it to v1.1 (white, faint blue and purple, low alpha); desktop fine pointers only. Add a subtle image hover distortion (SVG feDisplacementMap, animated on hover) on cards that contain real imagery, desktop only. Static cards need no heavy hover.

VERIFY: nav pill works on desktop and mobile, header stays pinned on a real mobile viewport; pinned stories scrub and fall back correctly; transitions look consistent on every route; Day/Night toggle plays the circular reveal; logo shine runs on load and hover; reduced-motion turns off pinning, shine, transitions and cursor effects; lint and build pass.

---

=====
# PART 4 of 7 — PAGE-BY-PAGE CHANGES AND COPY
=====

CONTEXT: Updating the existing Digital Field. (DF.) site (Vite 8, React 19, TypeScript strict, Tailwind v4, GSAP and Lenis, Supabase). This is PART 4 of 7; Parts 1–3 are done, so verify first. Same RULES: inspect before editing; incremental; lint and build pass; no secrets; do not break Supabase/admin/chat; never invent clients, logos, quotes, case studies, results or contact data; anything awaiting client content must be hidden, not faked.

GLOBAL COPY RULES (apply across `src/data/*`, `src/pages/*`, `src/config/*`, and the defaults used by the admin/CMS):
- Spelling: UK English everywhere (optimise, behaviour, summarises, favourably).
- Replace "team"/"teams" in DF.'s own voice with "Squad"; for client functions use "department". Limit "agency/agencies" to one contrast per page and never apply it to DF. (Home, About, Intelligence).
- Positioning line: one constant POSITIONING_LINE = "digital & intelligence consultancy" (the approved line today; the MD may switch back to "Digital Performance & Intelligence Consultancy") used in meta, footer, schema, About and Home.
- Name: always "Digital Field." with the dot, short "DF."; never "DigitalField.".
- Remove the "™" after "DF. Intelligence Framework" behind a constant SHOW_TM = false (the legal check is pending).
- "Prepare conversation" becomes "Start the conversation". "Studio location & inquiries" becomes "Offices & enquiries". "Corporate & Team Portraits" becomes "Corporate & Leadership Portraits". "listed below" becomes "listed on this page". Delete the stray "TB" and "OB" monograms (`BrandLogo.tsx` monograms and `performanceMarketing.ts` logo mapping): no placeholder logos anywhere.
- Hide, do not fake: "Portfolio: client work to be added" and every "AI-generated sample" label (7 uses).
- Tone: cut each page by about 30% by tightening sentences, not by deleting offerings; one idea per screen; any list of more than seven items folds into collapsible panels.
- Emails: use hello@digitalfield.co (general) and business@digitalfield.co (new business) as the code defaults. NOTE FOR THE OWNER: the personal Gmail the client saw is stored in the Supabase site settings, not in code; it must be changed in Admin → Site Settings. Show this in the final report.
- Offices: Dubai (Boulevard Plaza Tower 1, Downtown Dubai) and Riyadh (IBDAA Tower, Al Olaya) in SITE_CONFIG, footer, Contact, About and structured data. WhatsApp: SITE_CONFIG.contact.whatsappNumber (empty until supplied); when set, show a button linking to wa.me with UTM tags (utm_source=website, utm_medium=whatsapp_button); when empty, hide it.
- Every headline: fewer words, bigger type, one accent word (for example "See the whole *field.*").

HOME. Order: Hero → Problem → Alternative (pinned Signal Alignment) → Five practices → DF. Studio → Hospitality → Proof → CTA. Keep "See the whole field", the fragmentation problem, "Claim, then reframe", the Signal Alignment Model and the closing question. Move the "Nine industries" block to the Industries page. Proof: build `ProofStrip` (client logos) and `CaseStudyCards` that render only when real approved data exists (data files with empty arrays, hidden when empty). Studio block: no sample image label.

ABOUT. Keep the name story (Technical, Vantage point, Physics, The Dot) and the five core values. Align the Dot copy with the final dot colour ("the pink block at the foot of the F"). Keep "The DF. Value" on About only as three or four outcomes. Show a short teaser of the Intelligence Framework and Reporting-vs-Intelligence (the full version lives on Intelligence). Add both offices. Leadership section only when approved data exists (hidden otherwise). Founding year stays 2021 behind a constant FOUNDING_YEAR.

SERVICES. Make the five practice cards a horizontal scroll-pinned sequence (Intelligence first), each linking to its page, then DF. Studio after them styled as the creative arm. Mobile: vertical stack.

INTELLIGENCE. Pin the four-stage sequence (done in Part 3). Show the nine capabilities as a 3×3 grid with icons (lucide-react), not a long list.

PERFORMANCE MARKETING. Group the roughly 60 channels into the six channel practices as collapsible panels with the full lists inside (text only; no brand logos without permission). Keep every listed item but record the ones needing confirmation in the hand-off doc (Part 7).

SEARCH INTELLIGENCE. Make the Search Surface Explorer the page hero. Lead with three plain outcomes: be found in search, be cited by AI, be bookable by AI agents; the six acronyms (SEO, AEO, AIO, GEO, GAIO, AXO) sit under each. Page title: "Search Intelligence: Be found in search and AI | DF.".

GROWTH MARKETING. Animate the five stages (Acquire, Convert, Engage, Retain, Learn) as a loop on scroll, using Digital Green for growth and success moments.

DIGITAL TRANSFORMATION. Keep the interactive systems map; fix "team" wording.

DF. STUDIO. Hide the portfolio block until real work exists. Build `WorksCarousel` (curved, draggable 3D carousel using GSAP Draggable and Inertia, fed from published portfolio items) that renders only with three or more items, and `ShowreelBlock` (lazy Vimeo with a poster facade, hidden unless SITE_CONFIG.showreelVimeoId is set). Keep the native English and Arabic promise only if the Arabic site exists (Part 7).

INDUSTRIES. Hospitality first. Eight of nine cards have no page: keep all nine for now behind SHOW_ALL_INDUSTRIES = true, change "Inquire" to "Discuss this sector" (contact with the sector preselected), and hide the "case studies available upon request" line until real case studies exist.

HOSPITALITY. Keep the 14 touchpoints and the Occupancy, ADR and RevPAR content as the model for sector pages. Add proof (hotel logos or anonymised results) only from approved data.

CONTACT. Show both offices, the WhatsApp button (when configured), the "what happens next" timeline, a clear in-page success state, and the button "Start the conversation".

404. Keep ("This path is outside the field."), restyled to v1.1.

VERIFY: grep finds none of: "Prepare conversation", "Studio location", "Corporate & Team", "TB"/"OB" monograms, "AI-generated sample", "client work to be added", "listed below", "™" (while SHOW_TM is false); page order matches; hidden components stay hidden with no data; lint and build pass.

---

=====
# PART 5 of 7 — REAL URLS, SEO, AI SEARCH AND PERFORMANCE
=====

CONTEXT: Updating the existing Digital Field. (DF.) site (Vite 8, React 19, TypeScript strict, react-router-dom v7, Supabase). This is PART 5 of 7; Parts 1–4 are done, so verify first. Same RULES: inspect before editing; incremental; lint and build pass; no secrets; do not break Supabase/admin/chat/contact.

TASK 5.1 REAL PATHS. Replace HashRouter with BrowserRouter in `src/app/App.tsx` so URLs are /about, /services/intelligence, /studio and so on (and later /ar/...). Update every in-app anchor, sitemap entry and intro/route check that assumed hashes (for example the intro test in `introStorage.ts`). Add `public/_redirects` with a single-page fallback (`/*  /index.html  200`) and explain in the README that the host must provide a fallback rewrite. Client-side redirects for old WordPress paths: /contact-us → /contact, /contact/ → /contact, /privacy-policy/ → /privacy, /privacy-policy-ar/ → /ar/privacy, /coming-soon/ → /; also list them as 301s in `_redirects`.

TASK 5.2 PER-PAGE HEAD AND STATIC HTML. The client's biggest complaint: Google receives the same title and canonical for every page. Create `src/config/routes.ts` (path, title under 60 characters, description under 155 characters, og image, structured data) and a post-build script `scripts/build-static-routes.mjs` (no new dependencies) that, for every route, writes `dist/<path>/index.html` from `dist/index.html` with that route's title, description, canonical, og:title, og:description, og:image (absolute URL), twitter tags, hreflang and JSON-LD injected, plus a short `<noscript>` summary; also writes `dist/404.html`. Change the `build` script to run it after `vite build`. Keep the runtime `usePageMeta` hook consistent with the same data. If Playwright is available, add an OPTIONAL script that snapshots fully rendered HTML; do not make it required. Report clearly that true server-side rendering would be stronger.

TASK 5.3 SITE FILES. Rewrite `public/robots.txt` (Allow /, Disallow /admin, Sitemap https://digitalfield.co/sitemap.xml) and generate `public/sitemap.xml` for https://digitalfield.co with every English URL (and every Arabic URL only once its translation is flagged complete in Part 7, using xhtml:link alternates). Remove every PLACEHOLDER-DOMAIN. Write a real `public/llms.txt` describing DF., the five practices, DF. Studio, Hospitality, the offices and the key page URLs, using only facts already on the site.

TASK 5.4 STRUCTURED DATA. Keep ProfessionalService. Add Organization (logo as an absolute URL, both offices as PostalAddress, social profiles only if SITE_CONFIG.socialProfiles is non-empty), BreadcrumbList on inner pages, and Service on each practice page. No invented ratings, reviews or addresses.

TASK 5.5 PERFORMANCE (mobile 4G budget: LCP under 2.5s, INP under 200ms, CLS under 0.1; target Lighthouse 90+). The main bundle is 1.44 MB (about 410 KB gzipped). (a) Make every page lazy, including Home; add manualChunks for react, gsap, three and supabase. (b) Load GSAP plugins, Lenis, the WebGL hero, the 3D intro, the liquid cursor and the chat only after first paint or on demand. (c) No Google Fonts or other third-party fonts (fonts are self-hosted; system stack for now). (d) Images AVIF/WebP with responsive sizes and lazy loading; the hero poster is the LCP element and is preloaded. (e) Keep external scripts to about 10: only GTM (Part 6) plus lazy Vimeo. (f) Remove dependencies that nothing imports after the earlier parts (check `motion`). Report real bundle sizes before and after; do not quote a Lighthouse score unless you actually ran it.

VERIFY: every route has its own title, description, canonical and og:image in the built HTML; refreshing /services/intelligence works with the fallback; robots, sitemap and llms.txt reference https://digitalfield.co; JSON-LD validates; main bundle is split; lint and build pass.

---

=====
# PART 6 of 7 — CONSENT, TRACKING, PRIVACY, FORMS AND THE "ASK DF." CHAT
=====

CONTEXT: Updating the existing Digital Field. (DF.) site (Vite 8, React 19, TypeScript strict, react-router-dom v7, Supabase AI chat). This is PART 6 of 7; Parts 1–5 are done, so verify first. Same RULES: inspect before editing; incremental; lint and build pass; no secrets; do not change Supabase schema, edge functions, provider routing or admin logic.

TASK 6.1 GTM AND CONSENT MODE v2. In `index.html`, before anything else, add an inline script that initialises window.dataLayer and sets consent defaults to DENIED for ad_storage, ad_user_data, ad_personalization, analytics_storage, functionality_storage and personalization_storage (security_storage granted, wait_for_update 500). Then add the Google Tag Manager container GTM-WV2KR6ZL exactly once (head script plus body noscript). GTM is the ONLY tag: no separate GA4 or ad-pixel code anywhere.

TASK 6.2 CONSENT BANNER. Build an accessible banner with Accept, Deny and Preferences (equal prominence for Accept and Deny; no dark patterns) and a Preferences dialog with categories: Strictly necessary (locked), Analytics, Advertising, Functional (includes the chat). Store the choice in a first-party cookie df_consent (12 months, SameSite=Lax); on load restore it and send gtag('consent','update',...). A "Cookie settings" link in the footer reopens it. Until consent, block all non-essential storage and requests, including the chat's session storage. The banner must not cover CTAs or the chat launcher on mobile. The theme preference is stored only after the visitor toggles it (a user-requested setting).

TASK 6.3 DATALAYER EVENTS. Create `src/lib/analytics.ts` with track(event, params) pushing to window.dataLayer. Implement: generate_lead (successful form submit), click_email (hello@ and business@ links, with the address), click_whatsapp, chat_open, chat_handoff, cta_click (with cta_label and location, via a data-cta attribute and one delegated listener), theme_toggle (with the new theme). Each fires once per action.

TASK 6.4 INTERNAL TRAFFIC. Support `?df_internal=1`: set the internal-traffic cookie the client's GTM reads, then remove the parameter from the URL. Use a constant INTERNAL_TRAFFIC_COOKIE = { name: 'df_internal', value: '1', days: 365 } and mark it "CONFIRM exact cookie name with the tracking team" in the report.

TASK 6.5 PRIVACY AND COOKIE PAGES. Create `/privacy`, `/ar/privacy` and `/cookies` routes rendering content from `src/content/privacy.en.ts`, `privacy.ar.ts` and `cookies.en.ts`. The approved legal text has NOT been supplied: do not write or invent legal wording. Leave a clearly marked content file for the owner to paste the approved text, show a visible "Content pending legal approval" notice ONLY in development builds, and link these pages from the footer on every page together with Cookie settings.

TASK 6.6 CONTACT FORM. Use the existing endpoint/config path. Button label "Start the conversation". Show a clear in-page success state, fire generate_lead on success, keep the honeypot, and add an optional reCAPTCHA hook configured by VITE_RECAPTCHA_SITE_KEY that loads lazily only when the form is focused (if no key is set it does nothing). Show both offices and both email addresses with their purposes. Notification routing and the auto-reply email are backend duties (state this in the report); do not fake delivery.

TASK 6.7 "ASK DF." CHAT. The client keeps it switched OFF until the MD decides. Do not change the backend. In the widget: render only when the admin mode is Public AND the visitor has consented to Functional; show a short AI disclosure line before the first message; offer a hand-off to the contact form or WhatsApp (fire chat_handoff); fire chat_open when it opens; keep it clear of CTAs (smaller on mobile, hidden while the final CTA band is in view). In the knowledge text and system rules keep: approved answers only, no prices, no promises, no client names. Note in the report that conversation logging for review is set in the admin (logging mode), and that the privacy policy must mention the chat.

VERIFY: no GA4 or pixel request fires before Accept; consent defaults appear in the dataLayer before the GTM script; all seven events fire once with the right parameters; the banner is keyboard accessible; chat stays hidden without consent; lint and build pass.

---

=====
# PART 7 of 7 — ARABIC / RTL, HAND-OFF DOCS AND FINAL QA
=====

CONTEXT: Updating the existing Digital Field. (DF.) site (Vite 8, React 19, TypeScript strict, Tailwind v4, GSAP, react-router-dom v7). This is PART 7 of 7 (final); Parts 1–6 are done, so verify first. Same RULES: inspect before editing; incremental; lint and build pass; no secrets; do not break Supabase/admin/chat/contact.

TASK 7.1 I18N STRUCTURE. Add a lightweight typed i18n layer without new dependencies: `src/i18n/en.ts`, `src/i18n/ar.ts`, a `useT` hook, a language switcher in the header and menu, `/ar/...` mirror routes, and document lang and dir updated per language. Move UI strings (navigation, buttons, form labels, footer, consent banner) into the dictionaries; long page copy can stay in `src/data` for now with an `ar` slot.

TASK 7.2 ARABIC COPY IS NOT MACHINE-TRANSLATED. The client requires Arabic written natively by DF. Studio. Do NOT generate Arabic copy. Create the `ar` dictionary with the same keys, English values and an `// AR_COPY_PENDING` marker. Add `src/i18n/status.ts` flagging each page's Arabic as complete or pending; pending Arabic pages render with `noindex` and are excluded from the sitemap and hreflang. When a page is flagged complete, add hreflang en, ar and x-default.

TASK 7.3 RTL LAYOUT. Switch layout CSS to logical properties (margin-inline-start, padding-inline-end, inset-inline-start, text-align: start; in Tailwind use ms-, me-, ps-, pe-, start-, end-, text-start). Mirror directional icons and arrows. The italic/skewed look applies to Latin only: in Arabic do not skew text, do not use letter-spacing or uppercase, and never split text by characters. Set --font-arabic (system stack until the MD chooses). Reverse horizontal pinned sequences and carousels in RTL and check every GSAP animation, the mega-menu, the consent banner and the chat in RTL. Provide a development-only pseudo-locale (`?lang=ar-test`) that renders the English text with dir="rtl" so layout can be verified before real Arabic copy arrives.

TASK 7.4 HAND-OFF DOCUMENT. Create `docs/CLIENT_CONFIRMATIONS.md` listing, without changing the site: decisions needed from the MD (final typeface for English and Arabic, positioning line, Webflow plan and Localization add-on, Arabic at launch, client names and logos, case studies, which industries to show, leadership on About, whether to keep the "Ask DF." chat, founding year, photography and showreel dates); items for room owners to confirm (Performance Marketing channels, especially GDS, Amadeus, Sabre, Travelport, CTV, DOOH and Apple Search Ads; Search Intelligence deliverables such as Wikipedia and Wikidata edits and AI-agent conversion measurement; "Product-Led Growth" and "Product Onboarding Campaigns"; "Cybersecurity & Compliance Support" and "Cloud & Platform Migration"; the "DF. Intelligence Framework" trademark; the internal-traffic cookie name; approved privacy and cookie text in English and Arabic; the WhatsApp number; social profile URLs); and a note that the Supabase admin (/admin) is retired once the Webflow site goes live.

TASK 7.5 FINAL QA. (a) Run a headless-browser audit at widths 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440 and 1920 on every route in English, and in the pseudo-RTL mode: no horizontal overflow, interactive targets at least 44px on mobile, text at least 12px, no console errors, no failed requests; keep the script out of the app bundle and git-ignored. (b) Contrast check of both themes (4.5:1 text, 3:1 UI and focus). (c) One h1 per page, logical headings, all images with alt text, skip link, keyboard navigation and visible focus, reduced-motion mode. (d) Confirm nothing under `supabase/` changed unexpectedly. (e) Grep checks: retired colours, Sora, Google Fonts, "TB"/"OB", "AI-generated", "to be added", personal email, PLACEHOLDER. Reply with: files created, modified and deleted; the audit table before and after; real bundle sizes; contrast results; anything you could not verify (real devices, live Supabase, live GTM, Lighthouse).
