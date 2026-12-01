# Image & Editorial Media Guide

This guide explains how every visual slot in the **Digital Field. (`DF.`)** application works and the two supported ways to fill slots with real photography or campaign stills.

---

## How `<ImageSlot />` Works

- **Aspect-locked containers**: Every `<ImageSlot />` reserves its exact aspect ratio (`4/3`, `4/5`, `21/9`, `16/9`, or `1/1`), so adding a real photograph never shifts surrounding typography or page layout.
- **Zero-placeholder production polish**:
  - In **local development** (`npm run dev`), `SITE_CONFIG.showPlaceholderLabels` (`!import.meta.env.PROD`) displays `"EDITORIAL SLOT"` / `"PHOTO PLACEHOLDER"` badges and internal `shotDescription` art-direction briefs.
  - In **production builds** (`npm run build`), internal badges and brief descriptions are hidden automatically. Empty slots display bespoke Night/Day abstract geometric brand artwork (`src/components/brand/slotArtwork.tsx`) paired with the brand pattern and clean title labels.
- **Automatic fallback**: When `src` is provided, `<ImageSlot />` renders a lazy-loaded, `object-cover` `<img>`. If an image URL fails to load (`onError`), it falls back seamlessly to the abstract brand artwork.

---

## Inventory of Visual Slots

| Route / Section | Slot Count & Aspect Ratio | Data Source / Artwork Key |
| --- | --- | --- |
| **Home (`/`) — DF. Studio Preview** | 3 slots (`4/3`, `4/3`, `21/9`) | `src/pages/HomePage.tsx` (`studio-collaboration`, `videography`, `studio-bilingual`) |
| **Home (`/`) — Hospitality Feature** | 1 slot (`4/3`, desktop) | `src/pages/HomePage.tsx` (`home-hospitality`) |
| **DF. Studio (`/studio`) — Cinema Reel** | 6 discipline slides (`21/9` desktop, `16/9` mobile) | `src/data/studio.ts` + published work items matching discipline in `#/admin` |
| **DF. Studio (`/studio`) — Discipline Rows** | 6 discipline frames (`16/9`, `4/3`, `3/4`, `1/1`) | `src/data/studio.ts` or `#/admin` (`Studio` module + `Portfolio Work`) |
| **DF. Studio (`/studio`) — Selected Work Grid** | Dynamic grid (`4/3`) | Shown automatically when published items exist in `#/admin` -> **Portfolio Work** |
| **Industries (`/industries`) — Sector Stage** | 9 sectors (`4/5` desktop sticky stage + mobile `16/9` when photo exists) | `src/data/industries.ts` or `#/admin` -> **Industries** -> `Sector Photography` |

> Note: Brand Characters (`<CharacterSlot name="Di" | "Fi" />`) remain hidden on `/studio` until verified SVG/PNG assets are assigned in `src/config/site.ts` (`SITE_CONFIG.assets.characters`).

---

## Option 1 — Via the Admin Panel (`#/admin`)

Use this workflow when Supabase is configured (no code edits or rebuild required):

1. Sign in at **`/#/admin`** with an authorized admin account.
2. **To add DF. Studio projects**:
   - Open the **Portfolio Work** tab.
   - Add an entry with Title, Discipline (matching one of the 6 disciplines so it also populates the Studio reel/discipline slot when no manual Studio image overrides it), optional Client, Description, External Link, and upload a **JPEG, PNG, or WebP** image (`<= 5 MB`).
   - Save with **Published** checked to show it immediately on `/studio`.
3. **To set photography for Industries (`/industries`) or Studio disciplines (`/studio`)**:
   - Open the **Industries** (or **DF. Studio**) module in the sidebar.
   - Expand the sector/discipline card you want to update.
   - Click **Upload Photo** inside **Sector Photography (Optional)** / **Discipline Image (Optional)** and enter a concise **Alt Description**.
   - Click **Save Draft** to preview privately or **Publish Live** to update the live site.
   - Click **Remove Photo** at any time to revert cleanly to the bespoke brand composition.

Uploads are stored in the Supabase **`portfolio-media`** bucket (public read, admin-only write via RLS).

---

## Option 2 — Directly in Code (`src/data/*.ts` + `public/images/`)

Use this workflow if deploying purely statically or storing approved campaign photography in the repository:

1. Optimize images cleanly (**JPEG, PNG, or WebP**; keep file sizes compact, e.g., `< 400 KB` for cards, matching `4:5` for vertical Industry cards or `21:9` / `16:9` for Studio cinema slides) and place them in `public/images/...`.
   - For example: `public/images/industries/hospitality.webp`, `public/images/studio/videography.webp`.
2. Reference the root-relative path in `src/data/industries.ts` or `src/data/studio.ts`:
   ```ts
   image: {
     src: '/images/industries/hospitality.webp',
     alt: 'Warm modern hotel lobby interior bathed in late-afternoon daylight',
   }
   ```
3. Run `npm run lint && npm run build` and verify in both **Day** and **Night** themes across desktop (`1280px`) and mobile (`390px`).
