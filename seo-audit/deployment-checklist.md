# Pre-Deployment & Release Verification Checklist (`seo/intl-architecture-v2`)

- [x] Isolated working branch (`seo/intl-architecture-v2`) & baseline tag (`pre-intl-v2-2026-12-16`) created
- [x] User saved localStorage keys preserved (`lab_team`, `poke_gen_results`, `lab_fusion_history_v3`)
- [x] `npx tsc --noEmit` exits `0` (`0` errors)
- [x] `eslint` exits `0` (`0` errors)
- [x] `node scripts/unit-math-tests.mjs` exits `0` (`1,025` species, Gen 1–9 counts, directional fusion, IV, and Shiny math verified)
- [x] `npm run build` exits `0` (`126/126` static routes built in `out/`, unified `public/sitemap.xml` with `123` URLs + `llms.txt`)
- [x] `node scripts/seo-cli.mjs test` exits `0` across all `123` indexable static pages (`0` issues, `8,755` links checked, `1,075` static `<img>` tags, `0` orphans)
- [x] `node scripts/e2e-axe-verify.mjs` exits `0` (`23` routes, `320px–1440px`, `0` WCAG 2.2 AA violations, `0` overflow, `0` runtime/404 errors)
- [ ] **Owner Approval Required (Phase 9 Gate):** Merge/push to `main` and deploy `out/` via Cloudflare Pages (`npx wrangler pages deploy out --project-name pokemon-generator-hub --branch main`)
- [ ] **Level 2 Post-Deploy Live Verification:** Confirm HTTP `200`/`301`/`404`, `*.pages.dev` `X-Robots-Tag: noindex, nofollow`, CSP-Report-Only headers, and live Lighthouse Desktop/Mobile on production
- [ ] **Level 3 Google Search Console:** Submit `https://randompokemongenerator.info/sitemap.xml` and run URL Inspection
