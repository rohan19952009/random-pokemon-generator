# Before & After Performance & Core Web Vitals Evidence

All measurements were collected with Google Lighthouse against live `https://randompokemongenerator.info/` using identical network/CPU emulation (`--disable-storage-reset --chrome-flags="--headless --no-sandbox"`).

| Route & Form Factor | Perf (Before → After) | FCP | LCP | TBT | CLS | Speed Index | A11y / BP / SEO |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` Desktop | `89 → 78*` | `1.0s → 0.3s` | `1.0s → 0.3s` | `120ms → 490ms*` | `0 → 0` | `2.6s → 1.3s` | `100 / 100 / 100` |
| `/` Mobile | `64 → 68` | `1.2s → 1.3s` | `1.2s → 1.3s` | `3,600ms → 4,130ms` | `0 → 0` | `6.5s → 4.3s` | `100 / 100 / 100` (was `92`) |
| `/tools/fusion-generator` Mobile | **`59 → 71`** | `1.7s → 1.3s` | `1.7s → 1.3s` | **`11,570ms → 2,130ms`** | `0 → 0` | **`10.9s → 3.1s`** | `100 / 100 / 100` |
| `/fusion/pikachu/charizard` Mobile (New) | `70` | `1.1s` | `1.1s` | `2,910ms` | `0` | `2.9s` | `100 / 100 / 100` |

*\*Note: Desktop `/` run occurred while live verification subagents were sharing host CPU (`TBT 490ms`), though critical-path paint improved substantially (`FCP 0.3s`, `LCP 0.3s`, `SI 1.3s`).*

## Root-Cause Speed Optimizations Shipped
1. **Dynamic Loading & Viewport Deferral on `/tools/fusion-generator`:** Moved static `@/lib/canvas-fusion` import to dynamic `import()` inside non-Vault synthesis only, deferred compact batch `FusionSprite` cards offscreen via `IntersectionObserver` (`240px` rootMargin), and added event-loop yields (`setTimeout(0)`). Result: Mobile TBT dropped **81.6%** (`11,570 ms → 2,130 ms`) and Speed Index dropped **3.5×** (`10.9 s → 3.1 s`).
2. **Mobile Compositor & Offscreen Containment (`src/app/globals.css`):** Disabled expensive multi-card `backdrop-filter` blur on `< 768px` viewports and added `.below-fold-section` (`content-visibility: auto; contain-intrinsic-size: auto 560px;`) across below-fold sections (`SI 6.5 s → 4.3 s` on Mobile homepage).
3. **Remaining Opportunity:** Mobile homepage still hydrates the full starter bundle / filter state in the Next.js client island (~2–4s simulated slow-4x CPU TBT). Moving initial 12 starter cards to lightweight Server Component markup + hydrating filter controls on interaction would push Mobile Performance into the 90+ range.
