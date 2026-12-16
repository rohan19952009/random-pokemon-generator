# Baseline SEO & Performance Report — https://randompokemongenerator.info

- **Audit Date:** 2026-12-16
- **Reversible Git Checkpoint:** Tag `pre-intl-seo-audit-2026-12-16` (branch `main` @ `b157f12`)
- **Production Architecture:** Next.js 16.1.6 (`output: "export"` pure static generation), React 19.2.3, TypeScript, Tailwind CSS v4, hosted on Cloudflare Pages (`pokemon-generator-hub`), plus CORS custom sprite R2 vault (`sprites.pokemon-fusion-generator.org`).

## 1. Live HTTP & Canonical Baseline (48 Sitemap URLs + Edge Probes)
- `http://randompokemongenerator.info/` -> `301` -> `https://randompokemongenerator.info/`
- `https://www.randompokemongenerator.info/` -> `301` -> `https://randompokemongenerator.info/`
- `https://randompokemongenerator.info/nonexistent-slug-test-404` -> `404` (genuine 404 preserved)
- `https://randompokemongenerator.info/robots.txt` -> `200 OK`
- `https://randompokemongenerator.info/sitemap.xml` -> `200 OK` (flat single `<urlset>` with 48 URLs, all stamped identically to daily build date)

### Confirmed Pre-Fix Defects Discovered
| Issue ID | Severity | Affected Route(s) | Verified Evidence | Root Cause |
| :--- | :---: | :--- | :--- | :--- |
| SEO-01 | **P0** | `/tools/type-weakness` | `<link rel="canonical" href="https://randompokemongenerator.info">` | `src/app/tools/type-weakness/layout.tsx` omitted `alternates.canonical`, inheriting root layout canonical. |
| SEO-02 | **P0** | `/tools`, `/games`, `/about`, `/privacy-policy`, `/terms-of-service` | Title rendered double suffix `"| Random Pokemon Generator | Random Pokemon Generator"` | Child route titles appended `"| Random Pokemon Generator"` inside root `layout.tsx` template. |
| SEO-03 | **P1** | `/types/*`, `/generations/*`, `/fusions`, `/tools/fusion-generator` | Page `<title>` lengths `89–115` chars; meta descriptions up to `220` chars | Overlong templated titles combined with root title suffix and unclipped descriptions. |
| SEO-04 | **P1** | `/games/whos-that-pokemon` | Meta description and `ALL_IDS` stated `898` Pokémon instead of `1,025` | Hardcoded legacy Gen 8 array length (`898`). |
| SEO-05 | **P1** | `/sitemap.xml`, `/sitemap_index.xml` | Single flat `<urlset>` without Image Sitemap; every `<lastmod>` reset daily | `scripts/generate-seo-assets.mjs` stamped `new Date()` across all entries unconditionally. |
| SEO-06 | **P1** | `/tools/shiny-odds`, `/tools/nickname-generator`, `/tools/favorite-picker` | Missing `SoftwareApplication`/`WebApplication` JSON-LD; Shiny Charm toggle button lacked accessible label | Interactive tool pages lacked dedicated structured data and ARIA button label. |
| SEO-07 | **P1** | Architecture / Missing Hubs | `/pokemon`, `/pokemon/[slug]/fusions`, `/fusion/[head]/[body]`, `/how-it-works`, `/credits`, `/contact` returned `404` | Platform had type/gen hubs only; lacked 1,025 directory, parent hubs, directional pair pages, and trust docs. |
| CWV-01 | **P1** | `/tools/fusion-generator` Mobile | Baseline Lighthouse Mobile Perf `59`, `TBT = 11,570 ms`, `281 KiB` unused JS | Static `canvas-fusion` import + 6 below-fold batch `FusionSprite` cards running eager K-Means synthesis on mount. |
| CWV-02 | **P1** | `/` Mobile | Baseline Lighthouse Mobile Perf `64`, `TBT = 3,600 ms`, `styleLayout = 1,310 ms` | Multiple `backdrop-filter` glass layers + eagerly painted offscreen sections on mobile initial frame. |

## 2. Verified Section 04 Hypothesis Checks
- Hypothesized routes `/gallery`, `/compare`, `/sitemap/0.xml`, `/fusion/umbreon/espeon`, `/pokemon/pikachu/fusions`, and Cloudways Velocity infrastructure did NOT exist on `randompokemongenerator.info`; this site runs Cloudflare Pages static Next.js (`48` pre-audit sitemap URLs).
- Combination math verification across `src/lib/fusion-species.json`: **1,025 National Dex species** produce **`1,050,625`** ordered combinations *including* `1,025` self-fusions (`1,025 × 1,025`) and **`1,049,600`** distinct cross-species ordered combinations (`1,025 × 1,024`).
