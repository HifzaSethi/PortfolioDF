# Digital Field. — Redesign Prompts v2 (fresh start)

Seven short prompts for Google AI Studio. Paste ONE at a time, in order. Each ends with a verify list; wait for lint and build to pass before the next, and push to GitHub after each part.

---

## 0. WHAT THE REFERENCE TEACHES (iklipseworld.com, read 15 Dec 2026)

Analysed from your three screenshots and the live pages (Home, About, a service page). Structure and technique only; nothing is copied.

| Observation | What makes it feel premium | DF. translation |
|---|---|---|
| Pure black canvas, white display type, ONE hot colour used on a single word and on the main button | Restraint. Black dominates every screen | Black #0A0A0F leads; accents only on one headline word, the primary CTA, the dot, and thin light strands |
| Hero is a WebGL light field of thin vertical strands (orange on black), not a blob | Crisp lines read as engineered, not "AI gradient" | Strands leaning on the DF. slant (about 12°), in purple, blue and pink, converging on one focal point: the dot |
| Giant 3-line headline, very tight tracking, one accent word; a smaller sub-line; three CTAs (filled pill, outlined pill, underlined text link) | Hierarchy in three sizes only | Same hierarchy, DF. copy |
| Floating nav: emblem on its own, links inside a dark blurred rounded pill, theme toggle as a separate square button | Chrome is quiet and detached from content | Same anatomy, plus a language button and a pink CTA pill |
| Serif italic for section titles and accent words ("Featured Works", "sort the *stories*") against a bold sans | Editorial contrast | Bold grotesque plus an italic serif accent |
| Curved 3D carousel: cards bend on a cylinder, the centre card is flat, the sides recede | Depth without clutter | Same for DF. Studio works, hidden until real work exists |
| Topic pills with round thumbnails and counts in two staggered, draggable rows | Navigation that is also visual | Same for the Industries index |
| Repeated devices: looping phrase marquees, numbered statements, FAQ, logo walls, testimonial walls, a round cookie button at bottom-left | Consistent rhythm and proof | Same devices; proof components render only with approved real data |
| Heavy scripts (jQuery plus about 50) | The weakness | DF. must load lighter (client budget: LCP under 2.5s) |

**What your current screenshot shows against that bar:** the hero is a large saturated purple and pink wash, so black no longer leads and the text sits on a busy field; the 3D mark is flat dark grey with a washed-out pale pink dot, not the saturated #FF2E9E; the headline weight is right but the sub-copy is low contrast over the colour. The fix is subtraction: black base, thin crisp strands, one focal glow, a properly lit mark.

**Signature idea ("Nothing performs in isolation"):** convergence. Isolated fragments drift apart, then connect with fine lines and assemble into the DF. mark; the pink dot arrives last. The same visual language (strands converging on a focal point) becomes the hero background, so the intro and the website are one system, not a loading gimmick.

---

## 0.1 DEPENDENCIES (verified on the npm registry, 15 Dec 2026)

**Already installed and needed:** react 19, react-dom, react-router-dom 7, vite 8, @vitejs/plugin-react, tailwindcss and @tailwindcss/vite 4, typescript, **three 0.187 and @types/three**, **gsap 3.15.1**, **lenis 1.3.30**, @supabase/supabase-js, lucide-react.

**GSAP:** the npm package already contains ScrollTrigger, SplitText, Draggable, InertiaPlugin, Observer, Flip, CustomEase and MotionPathPlugin (confirmed by listing the package). It is released under GSAP's "no charge" Standard License, which allows commercial use; the main restriction is building tools that compete with GSAP's own animation products.

**Add (self-hosted fonts, all OFL-1.1, no Google requests):**
- `@fontsource-variable/bricolage-grotesque` (5.3.2): headlines and body
- `@fontsource/instrument-serif` (5.3.1): italic accent words and section titles
- `@fontsource/ibm-plex-sans-arabic` (5.3.1): Arabic
These are PLACEHOLDERS: the MD has not chosen the final English and Arabic faces. Everything is behind font tokens so they can be swapped in one place.

**Remove (nothing imports them):** `@google/genai`, `express`, `dotenv`, `tsx`, `@types/express`. `react-icons` is used in one file (`BrandLogo.tsx`, for placeholder monograms that the client wants deleted) so it can go too. `motion` is used in 4 files: keep for now, migrate to GSAP only if convenient.

**Do not add:** React Three Fiber, drei, postprocessing, Spline, Lottie, or any animation or UI kit. All custom shaders use three's ShaderMaterial.

---

=====
# PART 1 of 7: FOUNDATION, FONTS, TOKENS, CRAFT RULES
=====

CONTEXT: You are improving the existing Digital Field. (DF.) website in this project (React 19, TypeScript strict with noUnusedLocals, Vite 8, Tailwind v4, react-router-dom 7, three 0.187, gsap 3.15.1, lenis, Supabase admin and AI chat). DF. is a digital & intelligence consultancy (Dubai and Riyadh) whose idea is "Nothing performs in isolation"; the site exists to present that approach and convert business visitors into enquiries. The client wants a black-led, studio-grade site in the manner of iklipseworld.com, in the DF. Identity v1.1, that never looks like a generic AI-built template. PART 1 of 7. RULES: first inspect the repository and report what already exists (the local state may be newer than GitHub): pill navigation, WebGL hero, i18n, consent, real URLs; do not redo working items. Change incrementally; reuse components; keep `npm run lint` and `npm run build` passing; expose no secrets; do not break Supabase, admin, AI chat, auth or the contact logic; no placeholder, AI-stock or "coming soon" text in the UI; no invented clients, logos, quotes, numbers or people.

TASK 1.1 DEPENDENCIES. Install `@fontsource-variable/bricolage-grotesque`, `@fontsource/instrument-serif`, `@fontsource/ibm-plex-sans-arabic`. Remove `@google/genai`, `express`, `dotenv`, `tsx`, `@types/express` and `react-icons` (after removing its single use). Add nothing else. Keep GSAP plugins registered only where used (ScrollTrigger, SplitText, Draggable, InertiaPlugin) and imported lazily after first paint.

TASK 1.2 FONT TOKENS. Remove Sora and every Google Fonts link. Import the Fontsource CSS (variable Bricolage Grotesque; Instrument Serif 400 and 400 italic; IBM Plex Sans Arabic 400 and 600). Define --font-display and --font-body (Bricolage Grotesque, tight tracking on display), --font-accent (Instrument Serif, italic, used for single accent words and section titles), --font-arabic (IBM Plex Sans Arabic). Arabic text uses --font-arabic everywhere, with no italics, no letter-spacing, no uppercase. Document in a code comment that these are placeholders pending the MD's choice.

TASK 1.3 PALETTE (Identity v1.1; keep if already applied). Tokens: black #0A0A0F, white #F4F4F4, light gray #C1C1C1, electric blue #0057FF and #1A73FF, neon purple #9D00FF and #A855F7, cyber pink #FF2E9E and #FF3D9A, digital green #00FF9D and #39FF6A. Night is the default theme (page #0A0A0F, text #F4F4F4, secondary #C1C1C1, links #1A73FF); Day is #F4F4F4 with #0A0A0F text and links #0057FF. Contrast facts to obey: on white, light gray text is 1.64:1, pink 3.11:1 and green 1.21:1, so on Day gray is never body text, pink is only for large display words, green is never text; a pink button always has BLACK text (5.77:1). These colours must NOT exist anywhere in the repo: #F6F5F1, #ECEAE3, #1A4CE8, #B34FFF, #E23389, #010102, #F4F1EA.

TASK 1.4 LOGO AND DOT. Use only the official logo SVGs in `src/assets/brand`; the dot is #FF2E9E in every file and context (nav, footer, favicon, 3D mark, intro, skeletons, share image). One constant BRAND_DOT.

TASK 1.5 CRAFT RULES (the difference between "studio" and "vibe-coded"). Apply across the whole site and enforce in review:
- Black leads: on the hero and every dark section at least 70% of pixels are the black base. Accents are small, deliberate and never large flat fills or wide blurry washes.
- At most three accent hues visible on any one screen; at most one accent word per headline; one primary CTA per screen.
- Three type sizes per section (display, lead, body); no uppercase micro-labels above headings; no numbered eyebrow labels.
- One radius system (panels 28px, pills fully round, inputs 14px); hairline borders only; no drop shadows on cards; glows only on the primary CTA, the focal dot and focus states.
- No gratuitous effects: no neon outlines, no random floating shapes, no bouncing, no rainbow gradients, no emoji icons, no stock or AI imagery. If an effect cannot be justified by the brand idea (convergence, connection, one focal point), delete it.
- Every animation has a reason, a reduced-motion variant and a touch equivalent.

TASK 1.6 REMOVE LEFTOVERS. Delete the AI stock images and any chrome rings, orbs, wireframe sculpture and floating shards (the client rejected them), the "TB"/"OB" monograms, "AI-generated sample" labels and "to be added" text.

VERIFY: report of existing vs missing items; fonts load locally (no request to Google); retired-colour grep returns nothing; dot colour is identical everywhere; no AI stock imagery; lint and build pass.

---

=====
# PART 2 of 7: THE SIGNATURE HERO AND INTRO ("CONVERGENCE")
=====

CONTEXT: Improving the existing Digital Field. (DF.) site (React 19, TypeScript strict, Vite 8, three 0.187, gsap 3.15.1 with ScrollTrigger and SplitText, lenis). PART 2 of 7; Part 1 is done, so verify first. RULES: inspect before editing; incremental; lint and build pass; tokens only; never block content; one WebGL context at a time; keep Supabase, admin, chat and contact untouched.

CONCEPT. "Nothing performs in isolation." Isolated fragments drift apart in the dark, then connect with fine lines and assemble into the DF. mark; the pink dot arrives last and lights the scene. The hero background uses the same language afterwards: thin light strands leaning at the DF. slant (about 12 degrees) in purple, blue and pink, bending toward one focal point near the dot. The intro IS the hero, not a separate screen.

TASK 2.1 ONE STAGE. Build `HeroStage` (lazy-loaded, one canvas, one WebGL context) containing: (a) a full-screen background quad with a custom ShaderMaterial for the strands; (b) `THREE.Points` fragments; (c) `LineSegments` for connections; (d) the extruded DF. mark built with the existing dfMark3D geometry builder; (e) a pink dot glow. Remove the old sculpture, rings and wireframe. Dispose everything on unmount.

TASK 2.2 STRAND SHADER. Fragment shader, black base #0A0A0F. Rotate UV by the slant angle; draw 3 layers of thin strands (width about 0.6 to 1.2 px, softly antialiased) with different frequencies; displace them with slow domain-warped noise (time * 0.05); bend strands toward the focal point `uFocal` (screen position of the dot) with a quadratic falloff so they converge; colour each layer from palette (purple #9D00FF/#A855F7, blue #0057FF/#1A73FF, pink #FF2E9E), additive blending, strongest near the focal point, fading to pure black toward the page edges and behind the text column (keep the left 45% of the hero dark enough for 4.5:1 text contrast). Uniforms: uTime, uRes, uPointer (eased), uScroll, uFocal, uIntro (0 to 1), uTheme. Strands react subtly to the cursor (a gentle local bend) and to scroll (the focal point drifts). Render the quad at 0.6 to 0.75 resolution scale, cap at 60 fps (30 on software GL). Day theme: background #F4F4F4, strands darker, thinner and multiplied, lower opacity.

TASK 2.3 INTRO TIMELINE (total about 3.2s, driven by one GSAP timeline that animates uIntro; the headline is visible from the first paint, see 2.5):
- 0.0 to 0.9s ISOLATION: about 150 thin slanted fragments and dots (white at 35% opacity, a few faint blue and purple) drift independently at different depths and speeds; no lines yet.
- 0.9 to 2.1s CONNECTION: the pink dot appears as a small point of light at the focal position; fragments are pulled toward target positions sampled from the DF. mark outline (about 70% along the contours, 30% in the interior; sample from the official path with SVGLoader and ShapeUtils triangulation) with per-fragment stagger from a seed, easing power3.inOut, a small curl-noise swirl that decays as they arrive. Fine lines appear between precomputed neighbours (each target links to its 3 nearest targets); a line's opacity rises as its two endpoints approach and as colour shifts from white toward blue and purple.
- 2.1 to 2.7s ASSEMBLY: fragments lock into the silhouette; the real extruded mark fades in over them (0.4s) while fragments and lines fade out; the dot pulses once with a soft ring; a single light sweep crosses the mark (animate a key-light position left to right so the specular highlight travels across; no shader hacks).
- 2.7 to 3.2s SETTLE: the mark eases (expo.out) from the centre to its hero position and scale; strands fade in around the focal point; the page text brightens (2.5).
Skip: a small "Skip animation" button (bottom-left, visible from the first frame, keyboard accessible; Escape also skips) jumps the timeline to its end in 180ms.

TASK 2.4 THE MARK. Draggable DF. mark in the hero: dark glass or chrome body lit by an environment map (RoomEnvironment through PMREMGenerator) plus a pink rim light and a blue back light; the dot is saturated #FF2E9E with an emissive glow and a soft halo sprite (never a pale pink). Floats slowly; Pointer Events drag rotates yaw and pitch with inertia, pitch clamped, returning to idle 1.5s after release; arrow keys nudge it; Enter spins it. The canvas is pointer-active only over the mark.

TASK 2.5 LCP AND "NEVER A GATE". The hero headline, sub-line and CTAs are plain DOM text painted at once at 35% opacity (never opacity 0) and brighten to full over 2.7 to 3.2s with a SplitText line-by-line colour lift. The nav is visible immediately. Nothing waits for WebGL: while the stage loads show the static official mark on the black poster. This keeps LCP under 2.5s.

TASK 2.6 WHEN THE INTRO RUNS. Play the full sequence only when ALL are true: homepage; first visit this session; the visitor did not arrive from search or ads (no utm_*, gclid, fbclid, ttclid, msclkid, li_fat_id, ScCid parameters; referrer is not google, bing, duckduckgo, yahoo, yandex, baidu or ecosia); prefers-reduced-motion is not set. Otherwise show the finished hero immediately. Never on inner pages. Remove any Explore click and any full-screen overlay; set the session flag when the sequence starts.

TASK 2.7 MOBILE AND FALLBACKS. Under 768px, coarse pointers, save-data, low memory or WebGL unavailable: no WebGL. Show the mesh poster (pre-rendered black with strands) with a lightweight Canvas 2D version of the same assembly (80 particles, no lines) when deviceMemory is 4 or more; otherwise the poster plus the static official mark. The hero fills the viewport height (`100svh` minus the measured header) with no blank gap (the current build leaves about 700px empty on mobile). Reduced motion: final frame only.

VERIFY: black dominates the hero; strands are thin and crisp (no wash); the sequence plays once for a direct first visit and never for search, ads or inner pages; Skip works at any moment; text is legible at 4.5:1 throughout; LCP element is the headline; one WebGL context; lint and build pass.

---

=====
# PART 3 of 7: SHELL AND COMPONENT LIBRARY
=====

CONTEXT: Improving the existing Digital Field. (DF.) site (React 19, TypeScript strict, Tailwind v4, gsap, lenis, three). PART 3 of 7; Parts 1–2 done: verify first. Same RULES (inspect first, incremental, tokens only, hide-when-empty for proof, lint and build pass). DF. is a consultancy, never an "agency"; its people are the "Squad".

TASK 3.1 NAVIGATION (match the reference anatomy). Floating, centred: [DF. icon on its own at the start] [a dark blurred rounded pill containing About, Services (mega-menu with the five practices and DF. Studio), Studio, Industries, Hospitality] [language button] [theme toggle as a separate square button] [pink "Start a conversation" pill, black text]. The pill gains blur and condenses after 80px of scroll. Mobile: the header is truly fixed to the top (move it out of any ancestor with transform or overflow; use safe-area padding), the lockup shrinks to the icon, a menu button opens a full-screen menu that contains the language and Day/Night toggles; targets are at least 44px.

TASK 3.2 FLOATING UTILITIES. A small round cookie-settings button fixed at the bottom-left (opens the preference centre); the chat launcher bottom-right (small on mobile, hidden while the final CTA is in view so it never covers a button).

TASK 3.3 SECTION ANATOMY. Titles are plain nouns in the display font with at most one accent word set in the italic serif accent font ("Practices", "Selected *work*", "Questions"). Order: title, one-line descriptor, content, one quiet link. Headline at most 12 words; lead at most 40 words. No eyebrow labels.

TASK 3.4 COMPONENTS (typed, themed for Night and Day, RTL-safe with logical CSS properties):
- AccentWord (italic serif or pink display word).
- StatementBlock (oversized sentence, one accent word).
- MarqueeDivider (CSS-only loop of "Nothing performs in isolation." with the pink dot between repeats; pauses on hover; static under reduced motion; at most two per page; constant SHOW_MARQUEE_DIVIDERS).
- PanelStack (rounded panels sliding over each other; desktop only).
- PracticeCard (mesh visual, one-line descriptor, name, "Learn more").
- CapabilityRow (lucide line icon at 1.5px plus one sentence).
- OutcomeList (numbered 01–03, real outcomes from existing copy).
- TopicPill rows for the Industries index (two staggered, draggable rows of pills with a small round mesh thumbnail and the name; no counts unless real).
- FaqAccordion (answer-first, numbered, FAQPage JSON-LD; drafted only from existing site facts and flagged approved:false, shown in development and hidden in production until the client approves).
- CaseCard, LogoWall (monochrome white, two rows moving in opposite directions), TestimonialCard and Wall (full name, title, company, quote, permission:true required): every proof component renders NOTHING when its data is empty.
- CtaPanel (statement plus one button, used once per page).
- Footer: wordmark, tagline "Performance in context.", links, both offices (Dubai: Boulevard Plaza Tower 1, Downtown Dubai; Riyadh: IBDAA Tower, Al Olaya), socials only for URLs that exist, legal row (copyright with SITE_CONFIG.legalEntityName, Privacy, Cookie Policy, Cookie settings) linking only to pages that exist.
- ConsentBanner and PreferenceCentre styling: compact card bottom-left, "We use cookies to improve your experience", Accept, Deny and Preferences with equal weight; centre lists Essential (always on), Analytics, Marketing, Functional with Reject all, Allow all and Confirm.
- Buttons: primary pink with black text; outlined; text link with an arrow.

VERIFY: nav anatomy matches; mobile header stays pinned; utilities do not overlap CTAs; every proof component is invisible without data; components render correctly in Night, Day and RTL; lint and build pass.

---

=====
# PART 4 of 7: PAGE COMPOSITIONS
=====

CONTEXT: Improving the existing Digital Field. (DF.) site. PART 4 of 7; Parts 1–3 done: verify first. Same RULES. Use only existing DF. content from `src/data/*`, tightened by about 30% (sentences, not offerings), UK spelling, "Squad" not "team", one constant POSITIONING_LINE = "digital & intelligence consultancy".

HOME in this order:
1. Hero (Part 2): "See the whole *field.*", one supporting line, filled pink CTA "Start the conversation", outlined "See how we think", text link "About us".
2. Problem: StatementBlock ("Specialists optimise channels. Businesses inherit the gaps between them.") beside the Siloed Channels diagram.
3. MarqueeDivider.
4. Alternative: StatementBlock plus the Signal Alignment Model, pinned and built by scroll.
5. Practices: horizontal pinned suite (Intelligence first, four practices, then DF. Studio as the creative arm), each card links to its page.
6. DF. Studio: statement, ShowreelBlock (lazy Vimeo with poster, hidden until SITE_CONFIG.showreelVimeoId is set) and the curved 3D WorksCarousel (hidden under 3 works).
7. Hospitality: one full-width panel teasing the 14 touchpoints.
8. Proof: LogoWall, CaseCards, TestimonialsWall, each hidden when empty; if all are empty the section is absent.
9. CtaPanel with "What is the business trying to achieve?".
10. Footer.

ABOUT: headline "Intelligence that [Connects / Explains / Directs / Grows]" with the last word cycling in pink (static under reduced motion and in Arabic); the name story (Technical, Vantage point, Physics, The Dot) as short editorial blocks; the five core values as numbered statements 01–05 on mesh panels; both offices; leadership only with approved data; a short teaser of the Intelligence Framework; CtaPanel.

SERVICES: title, the horizontal pinned suite, DF. Studio, CtaPanel.

PRACTICE PAGE TEMPLATE (Intelligence, Performance Marketing, Search Intelligence, Growth Marketing, Digital Transformation, DF. Studio, Hospitality): (1) hero with the practice name and descriptor on its tinted strand field (Intelligence purple, Search blue, Growth with sparing green, Performance pink accents, Transformation blue and purple); (2) "what this is, and how" in two short paragraphs; (3) five CapabilityRows with icons; (4) the page's signature explainer, pinned (Intelligence: Data → Context → Intelligence → Action; Search: the Search Surface Explorer as the page hero; Growth: the five-stage loop; Transformation: the systems map; Performance: channel groups; Hospitality: 14-touchpoint ecosystem); (5) related work, hidden if none; (6) "What you get" 01–03 from existing copy; (7) the full service list folded into collapsible panels (never a long flat list); (8) Questions (approved only); (9) CtaPanel. Intelligence shows its nine capabilities as a 3×3 icon grid. Performance Marketing groups its roughly 60 channels into six collapsible panels (text only). Search Intelligence leads with three outcomes (be found in search, be cited by AI, be bookable by AI agents), the six acronyms sitting under them; page title "Search Intelligence: Be found in search and AI | DF.".

STUDIO: statement, the six disciplines as a pinned sequence, ShowreelBlock and WorksCarousel hidden until real work exists, CtaPanel.
INDUSTRIES: Hospitality largest and first, then the TopicPill rows; no placeholder case-study line; "Discuss this sector" instead of "Inquire".
CONTACT: split layout: statement and "what happens next" on the left with both offices and WhatsApp (only when configured); form on the right with the button "Start the conversation" and an in-page success state.

CURVED WORKS CAROUSEL: cards on an arc (perspective 1400px; rotateY steps of 14 degrees; translateZ about 1100px; card width about 22vw, minimum 260px); the centre card is flat and full size, the sides recede in scale and opacity; drag with GSAP Draggable and InertiaPlugin on a proxy, snap to the nearest card; arrow keys and buttons also work; "View case" shows on the active card; static scrollable row on touch with reduced motion.

VERIFY: page order matches; hidden components leave no gaps; every practice page follows the template; headline and lead limits are respected; lint and build pass.

---

=====
# PART 5 of 7: MOTION SYSTEM
=====

CONTEXT: Improving the existing Digital Field. (DF.) site (React 19, TypeScript strict, gsap 3.15.1 with ScrollTrigger, SplitText, Draggable, InertiaPlugin, Observer, lenis). PART 5 of 7; Parts 1–4 done: verify first. RULES: inspect first; incremental; animate only transform, opacity, clip-path; every effect has a reduced-motion variant and a touch equivalent; lint and build pass.

1. SCROLL FOUNDATION. Lenis: lerp 0.09, smoothWheel on, syncTouch off, driven by gsap.ticker (`gsap.ticker.add(t => lenis.raf(t * 1000))`, `gsap.ticker.lagSmoothing(0)`, `lenis.on('scroll', ScrollTrigger.update)`). Load Lenis and GSAP plugins after first paint. `data-lenis-prevent` on the chat, menus and consent dialogs. On route change reset scroll immediately, kill old triggers, refresh after fonts and images.
2. EASING AND TIMING TOKENS. --ease-out cubic-bezier(0.22, 1, 0.36, 1); --ease-in-out cubic-bezier(0.65, 0, 0.35, 1); micro 0.18s, hover 0.35s, text 0.9s, image 1.1s, panel 0.7s.
3. HEADLINES. SplitText by lines and words only (never characters: Arabic letters connect); masked rise, once per section, h1 and h2 only, never body copy; revert on resize; wait for fonts.
4. IMAGES AND PANELS. clip-path inset reveal with an inner scale from 1.12 to 1 over 1.1s. Lists and cards get no per-item fade.
5. PANEL STACK. Each panel slides over the previous one while the previous scales to 0.96 and dims to 70% (scrubbed); desktop only.
6. HORIZONTAL PIN (practices). Pin, translate the track by (track width minus viewport) with scrub 0.6, thin progress bar, active card at scale 1 with neighbours at 0.92 and 60% opacity, snap to the nearest card; reverse in RTL; vertical stack below 768px.
7. PINNED EXPLAINERS (Signal Alignment, Ecosystem, Intelligence Framework, Growth loop): pin for about 3 viewport heights and drive one scrubbed timeline (nodes travel along curved paths, links draw with strokeDashoffset, the active step's label appears, a progress rail advances). Keyboard users get Previous and Next buttons driving the same timeline; mobile and reduced motion get stacked static steps or the existing accessible list view.
8. MICRO-INTERACTIONS (desktop fine pointers; touch gets a press state). Links: underline wipes from the start edge (0.35s). Primary button: 3D tilt toward the pointer (6 degrees max), a sheen sweep, press moves 2px back. Cards: border brightens, content shifts 4px; image scale 1.04 and an SVG displacement distortion only on real photography. Magnetic pull (6px max) only on the hero and final CTAs.
9. THEME AND LANGUAGE SWITCH. Day/Night uses the View Transitions API with a circular reveal from the toggle (about 600ms), crossfade fallback, instant under reduced motion; canvases swap palette without a flash. The language switch cross-fades the page.
10. PAGE TRANSITIONS. A rounded black panel wipes up over the page with a faint purple-blue edge, the route swaps at the midpoint, then it wipes away (about 700ms); the destination hero starts at the midpoint. Reduced motion: 150ms fade.
11. CURSOR. Keep any existing liquid cursor only if subtle (white, faint blue and purple, low alpha, desktop fine pointers, never over interactive elements); otherwise remove it. Never hide the native cursor.
12. PERFORMANCE. No idle will-change; pause WebGL and marquees off-screen; one WebGL context; main-thread tasks under 50ms during scroll; verify at 320, 768 and 1440px and in RTL.
REDUCED MOTION: Lenis off; pinning off (stacked content); scrubs off; SplitText becomes 150ms fades; marquees static; hero shows its final frame; carousel becomes a scrollable row; theme toggle instant.

VERIFY: scroll feels smooth and weighty; pinned scenes build and release cleanly on route change; reduced-motion matrix works; no console errors; lint and build pass.

---

=====
# PART 6 of 7: CONTENT, COPY AND THE CLIENT'S REMAINING PAGE RULES
=====

CONTEXT: Improving the existing Digital Field. (DF.) site. PART 6 of 7; Parts 1–5 done: verify first. RULES: inspect first; incremental; never invent clients, logos, quotes, case studies, numbers or legal text; anything awaiting client content is hidden, not faked; lint and build pass; keep Supabase, admin, AI chat and contact logic intact.

COPY RULES (across src/data, pages, config, and the defaults used by the admin/CMS):
- UK spelling. "team"/"teams" in DF.'s voice becomes "Squad"; for client functions use "department". "agency/agencies": at most one contrast per page, never applied to DF.
- Name is always "Digital Field." with the dot, short "DF."; never "DigitalField.".
- Positioning: constant POSITIONING_LINE = "digital & intelligence consultancy" in meta, footer, schema, Home, About and Services. Founding year constant FOUNDING_YEAR = 2021 (MD to confirm).
- Remove "™" after "DF. Intelligence Framework" behind SHOW_TM = false (legal check pending).
- Replace: "Prepare conversation" → "Start the conversation"; "Studio location & inquiries" → "Offices & enquiries"; "Corporate & Team Portraits" → "Corporate & Leadership Portraits"; "listed below" → "listed on this page"; "Digital Transformation" copy "every platform, data source, and team" → "department" or "Squad". Delete the stray "TB"/"OB" logo monograms. Hide "Portfolio: client work to be added" and every "AI-generated sample" label.
- The Dot copy becomes "the pink block at the foot of the F".
- "The DF. Value" list appears on About only, as three or four outcomes. The full Intelligence Framework and Reporting-vs-Intelligence live on Intelligence; About carries a short teaser.
- Cut each page by about 30%; lists over seven items fold into collapsible panels.
- Emails: code defaults hello@digitalfield.co (general) and business@digitalfield.co (new business). OWNER NOTE for the final report: the personal Gmail the client saw is stored in the Supabase site settings, not in code; change it in Admin → Site Settings.
- Offices in SITE_CONFIG, footer, Contact, About and structured data: Dubai (Boulevard Plaza Tower 1, Downtown Dubai) and Riyadh (IBDAA Tower, Al Olaya). WhatsApp: SITE_CONFIG.contact.whatsappNumber (empty until supplied); when set, a button linking to wa.me with utm_source=website and utm_medium=whatsapp_button; hidden when empty.
- Industries: keep all nine behind SHOW_ALL_INDUSTRIES = true (MD undecided); the "Nine industries" block moves to the Industries page; Hospitality is lead and largest.
- Keep the 404 copy "This path is outside the field.", restyled.

CONTACT FORM: button "Start the conversation"; in-page success state; keep the honeypot; optional reCAPTCHA via VITE_RECAPTCHA_SITE_KEY loaded only when the form is focused (does nothing without a key); both offices and both email addresses with purposes. Notification routing and the auto-reply email are backend duties: state this in the report and do not fake delivery.

"ASK DF." CHAT: the client keeps it OFF until the MD decides. Do not change the backend. Render the widget only when the admin mode is Public AND the visitor consented to Functional storage; show a short AI disclosure before the first message; offer a hand-off to the contact form or WhatsApp; keep approved answers only (no prices, promises or client names).

DOCS: create `docs/CLIENT_CONFIRMATIONS.md` listing, without changing the site: MD decisions (final English and Arabic typefaces, positioning line, Arabic at launch, client names and logos, case studies, industries to show, leadership on About, whether to keep the chat, founding year, photography and showreel dates, Webflow plan and Localization add-on) and room-owner confirmations (Performance Marketing channels especially GDS, Amadeus, Sabre, Travelport, CTV, DOOH and Apple Search Ads; Search deliverables such as Wikipedia and Wikidata edits and AI-agent conversion measurement; "Product-Led Growth" and "Product Onboarding Campaigns"; "Cybersecurity & Compliance Support" and "Cloud & Platform Migration"; the trademark on the framework name; the internal-traffic cookie name; approved privacy and cookie text in English and Arabic; WhatsApp number; social profile URLs; legal entity name).

VERIFY: grep finds none of the replaced strings; hidden components leave no gaps; lint and build pass.

---

=====
# PART 7 of 7: REAL URLS, SEO, CONSENT, TRACKING, ARABIC AND FINAL QA
=====

CONTEXT: Improving the existing Digital Field. (DF.) site (React 19, TypeScript strict, Vite 8, react-router-dom 7). PART 7 of 7 (final); Parts 1–6 done: verify first, and skip whatever is already implemented. RULES: inspect first; incremental; lint and build pass; no secrets; do not change the Supabase schema, edge functions or admin logic.

7.1 REAL PATHS AND PER-PAGE HEAD. Use BrowserRouter (no hashes). Add `public/_redirects` with the single-page fallback and 301s: /contact-us and /contact/ → /contact, /privacy-policy/ → /privacy, /privacy-policy-ar/ → /ar/privacy, /coming-soon/ → /. Create `src/config/routes.ts` (path, title under 60 characters, description under 155, og image, structured data) and a post-build script `scripts/build-static-routes.mjs` (no new dependencies) that writes `dist/<path>/index.html` for every English and Arabic route with that route's title, description, canonical, og and twitter tags, hreflang, JSON-LD and a short noscript summary, plus `dist/404.html`; run it after `vite build`. State clearly that true server-side rendering would be stronger.
7.2 SITE FILES. robots.txt (Allow /, Disallow /admin, sitemap https://digitalfield.co/sitemap.xml), a sitemap listing every English URL (Arabic URLs only once flagged complete, with hreflang alternates), a real llms.txt (DF., the five practices, DF. Studio, Hospitality, both offices, key URLs, using only facts already on the site). Remove every PLACEHOLDER-DOMAIN. og:image is an absolute URL to a v1.1 branded 1200×630 image.
7.3 STRUCTURED DATA. Keep ProfessionalService; add Organization (absolute logo URL, both offices, social profiles only if configured), BreadcrumbList on inner pages, Service on practice pages, FAQPage only for approved FAQs.
7.4 GTM AND CONSENT MODE V2. In index.html before anything else: initialise dataLayer and set consent defaults to denied for ad_storage, ad_user_data, ad_personalization, analytics_storage, functionality_storage and personalization_storage (security_storage granted, wait_for_update 500), then the Google Tag Manager container GTM-WV2KR6ZL exactly once (head script and body noscript). GTM is the only tag. Banner with Accept, Deny and Preferences (equal prominence); choice stored in a first-party cookie df_consent (12 months, SameSite=Lax) and sent with gtag('consent','update'); nothing non-essential (including chat storage) before consent; the cookie button and footer link reopen it. `src/lib/analytics.ts` with track(event, params) and these events firing once each: generate_lead, click_email, click_whatsapp, chat_open, chat_handoff, cta_click (with label and location, via data-cta), theme_toggle. Support `?df_internal=1` to set the internal-traffic cookie (constant { name: 'df_internal', value: '1', days: 365 }, flagged "confirm exact cookie name") and strip the parameter from the URL.
7.5 PRIVACY PAGES. Routes /privacy, /ar/privacy and /cookies render content from `src/content/*`. The approved legal text has NOT been supplied: do not write legal wording; leave marked content files and show a "pending legal approval" notice only in development.
7.6 ARABIC AND RTL. A typed i18n layer without new dependencies (`src/i18n/en.ts`, `ar.ts`, `useT`), /ar routes, language switcher, lang and dir per language, hreflang. Arabic copy must be written natively by DF. Studio: do NOT generate Arabic. The `ar` dictionary has the same keys with English values and an AR_COPY_PENDING marker; `src/i18n/status.ts` flags each page complete or pending; pending Arabic pages are noindex and excluded from the sitemap and hreflang. Use logical CSS properties everywhere (ms-, me-, ps-, pe-, start-, end-, text-start); mirror directional icons; reverse horizontal pins and carousels; never skew, letter-space, uppercase or character-split Arabic. Provide a development-only pseudo-locale (`?lang=ar-test`) rendering English with dir="rtl" to test layout.
7.7 PERFORMANCE. Lazy-load every page including Home; manualChunks for react, gsap, three and supabase; load GSAP plugins, Lenis, WebGL, the intro and the chat after first paint or on demand; no third-party fonts; images AVIF and WebP responsive and lazy; external scripts about 10 at most (GTM and lazy Vimeo). Budget on mobile 4G: LCP under 2.5s, INP under 200ms, CLS under 0.1. Report real bundle sizes before and after; do not quote a Lighthouse score unless you ran it.
7.8 FINAL QA. A headless-browser audit (kept out of the app bundle and git-ignored) at widths 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440 and 1920 on every route in English and the pseudo-RTL mode: no horizontal overflow, targets at least 44px on mobile, text at least 12px, no console errors or failed requests. Contrast check of Night and Day (4.5:1 text, 3:1 UI). One h1 per page, skip link, visible focus, reduced-motion mode, keyboard navigation. Grep checks: retired colours, Sora, Google Fonts, "TB"/"OB", "AI-generated", "to be added", personal email, PLACEHOLDER. Reply with files changed, the audit table before and after, bundle sizes, contrast results, and anything you could not verify (real devices, live Supabase, live GTM, Lighthouse).
