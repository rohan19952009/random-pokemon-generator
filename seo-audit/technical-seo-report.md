# Technical SEO Architecture & Implementation Report

## 1. Host, HTTPS, Trailing Slash & Status Integrity
- Canonical origin: `https://randompokemongenerator.info/`
- HTTP -> HTTPS (`301`) and `www` -> apex (`301` via `public/_redirects` & Cloudflare Edge).
- Non-existent routes return HTTP `404` via static `out/404.html` (`src/app/not-found.tsx`), preventing soft-404 homepage redirects.
- Zero `noindex` tags or headers on indexable static exports.

## 2. Canonicalization & Metadata Factory (`src/lib/seo-utils.ts`)
- Centralized `canonicalUrl(routePath)` strips queries/hashes/duplicate slashes and resolves `/` -> `https://randompokemongenerator.info/`, inner pages -> `https://randompokemongenerator.info/<path>`.
- `buildPageMetadata(...)` enforces `title: { absolute }` (preventing double branding from root layout templates), Open Graph, Twitter cards, and explicit self-referencing `alternates.canonical` on every single route.
- `indefiniteArticle(phrase)` / `withArticle(phrase)` guarantees grammatically accurate `"a"` vs `"an"` usage across dynamic type phrases (eliminating `"an Dark / Psychic fusion"` defects).
- `toPokemonSlug(name)` maps all 1,025 species cleanly with zero collisions (`Nidoran♀ -> nidoran-f`, `Mr. Mime -> mr-mime`, `Type: Null -> type-null`, `Flabébé -> flabebe`, `Farfetch'd -> farfetchd`).

## 3. Core Web Vitals & JS Bundle Optimization
- Added `@media (max-width: 767px)` `.glass-card` compositor bypass and `.below-fold-section` (`content-visibility: auto; contain-intrinsic-size: auto 560px;`) in `src/app/globals.css`.
- Dynamically imported `@/lib/canvas-fusion` in `/tools/fusion-generator` only when non-Vault Canvas synthesis is required, deferred compact batch cards offscreen via `IntersectionObserver`, and added cooperative event-loop yields (`setTimeout(0)`) inside K-Means / anatomical synthesis passes.
