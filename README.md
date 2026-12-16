# Digital Field. (DF.) — Corporate Website

Multi-page web application for **Digital Field. (DF.)**, a digital & intelligence consultancy founded in 2021 by Islam Helal, operating across Dubai (Boulevard Plaza Tower 1) and Riyadh (IBDAA Tower).

## Stack
- React 19 + TypeScript (`strict: true`, `noUnusedLocals`) + Vite 8 + Tailwind CSS v4
- `react-router-dom` v7 (`BrowserRouter` clean paths)
- Three.js (WebGL flowing gradient mesh + interactive 3D DF. mark, loaded lazily on desktop)
- GSAP 3.15 (`ScrollTrigger`, `SplitText`, `Draggable`, `InertiaPlugin`) + Lenis smooth scroll
- Supabase CMS & AI Chat integration (`supabase/` edge functions & client queries)

## Development
```bash
npm install
npm run dev
```

Build, per-route static HTML injection, and typecheck:
```bash
npm run lint
npm run build
```

`npm run build` runs `vite build` followed by `node scripts/build-static-routes.mjs`, generating dedicated static HTML files (`dist/<route>/index.html` and `dist/404.html`) with per-route `<title>`, `<meta name="description">`, canonical URLs, Open Graph / Twitter cards, JSON-LD structured data (`Organization`, `ProfessionalService`, `BreadcrumbList`, `Service`), and `<noscript>` summaries.

> **SEO Note:** Because this prototype ships as a Vite client-rendered SPA with static head injection, true Server-Side Rendering (SSR) on the eventual production platform (or Webflow migration) would be stronger for full initial body indexing across every crawler.

## Hosting & SPA Fallback Requirements
All public URLs use real pathnames (`/about`, `/services/intelligence`, `/studio`, etc.). Your static web host or CDN **must** configure an SPA fallback rewrite to `/index.html` for paths without matching static HTML files (e.g. query-parameter deep links or unknown routes):

- **Netlify / Cloudflare Pages**: Handled automatically via `public/_redirects` (including 301 redirects for legacy paths such as `/contact-us`, `/contact/`, `/privacy-policy/`, `/privacy-policy-ar/`, and `/coming-soon/`).
- **Nginx**: `try_files $uri $uri/index.html /index.html;`
- **Vercel / Apache**: Rewrite unmatched routes to `/index.html` with 301s matching `public/_redirects`.

## Admin & Content Management
- Public route: `/admin` (`noindex, nofollow, noarchive`) manages site settings, DF. Studio portfolio entries, copy modules, and the optional visitor chatbot.
