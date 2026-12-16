# Before & After Performance & Core Web Vitals Evidence

## 1. Live Production Measurements (Baseline -> Prior Production Deployment @ `5ca68450`)
All live Lighthouse measurements below were recorded previously against `https://randompokemongenerator.info/` using identical throttling/emulation (`--disable-storage-reset --chrome-flags="--headless --no-sandbox"`):

| Route & Form Factor | Perf (Before → After) | FCP | LCP | TBT | CLS | Speed Index | A11y / BP / SEO |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` Desktop | `89 → 78*` | `1.0s → 0.3s` | `1.0s → 0.3s` | `120ms → 490ms*` | `0 → 0` | `2.6s → 1.3s` | `100 / 100 / 100` |
| `/` Mobile | `64 → 68` | `1.2s → 1.3s` | `1.2s → 1.3s` | `3,600ms → 4,130ms` | `0 → 0` | `6.5s → 4.3s` | `100 / 100 / 100` (was `92`) |
| `/tools/fusion-generator` Mobile | **`59 → 71`** | `1.7s → 1.3s` | `1.7s → 1.3s` | **`11,570ms → 2,130ms`** | `0 → 0` | **`10.9s → 3.1s`** | `100 / 100 / 100` |
| `/fusion/pikachu/charizard` Mobile | `70` | `1.1s` | `1.1s` | `2,910ms` | `0` | `2.9s` | `100 / 100 / 100` |

*\*Note: Prior Desktop `/` measurement occurred while live verification subagents shared host CPU (`TBT 490ms`), though critical-path paint improved substantially (`FCP 0.3s`, `LCP 0.3s`, `SI 1.3s`).*

## 2. Additional Bundle & Runtime Improvements on Branch `seo/intl-architecture-v2` (Level 1)
1. **Uninstalled `framer-motion` Dependency:** Replaced `motion.div`/`AnimatePresence` in `src/app/tools/team-planner/page.tsx` with native CSS transitions and ran `npm uninstall framer-motion`, eliminating motion runtime JavaScript across the bundle (`0` remaining imports verified).
2. **Scoped Edge Connections (`src/app/layout.tsx`):** Replaced unnecessary global `preconnect` to `sprites.pokemon-fusion-generator.org` in `<head>` with lighter `dns-prefetch`, preserving connection budget for primary above-the-fold resources.
3. **Eliminated Background RSC 404 Requests & Maintained Zero CLS / Zero Overflow:** Added `prefetch={false}` on remaining internal `<Link>` instances (`not-found.tsx`, `about`, `games`, `terms-of-service`) and verified `0` runtime errors and `0` horizontal overflow (`320px`–`1440px`) across `23` routes in Playwright.
4. **Prior Shipped Speed Optimizations Retained:** Dynamic `import()` for non-Vault Canvas synthesis, `IntersectionObserver` (`240px` rootMargin) + event-loop yields (`setTimeout(0)`), mobile `< 768px` multi-card blur removal, and `.below-fold-section` (`content-visibility: auto; contain-intrinsic-size: auto 560px;`).

## 3. Level 2 Pending Verification Note
Re-running live production Lighthouse / PSI after deploying `seo/intl-architecture-v2` will measure the live impact of removing `framer-motion`; no local mock Lighthouse scores have been extrapolated into live numbers. Real-user CrUX / Search Console Core Web Vitals telemetry remains pending live deployment and sufficient traffic accumulation (`Level 3`).
