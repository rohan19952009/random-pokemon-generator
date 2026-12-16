# Pre-Deployment & Release Verification Checklist (`seo/intl-architecture-v2`)

- [x] Isolated working branch (`seo/intl-architecture-v2`) & baseline tag (`pre-intl-v2-2026-12-16`) created
- [x] User saved localStorage keys preserved (`lab_team`, `poke_gen_results`, `lab_fusion_history_v3`)
- [x] `npx tsc --noEmit` exits `0` (`0` errors)
- [x] `eslint` exits `0` (`0` errors)
- [x] `node scripts/unit-math-tests.mjs` exits `0` (`1,025` species, Gen 1–9 counts, directional fusion, IV, and Shiny math verified)
- [x] `npm run build` exits `0` (`126/126` static routes built in `out/`, unified `public/sitemap.xml` with `123` URLs + `llms.txt`)
- [x] `node scripts/seo-cli.mjs test` exits `0` across all `123` indexable static pages (`0` issues, `8,755` links checked, `1,075` static `<img>` tags, `0` orphans)
- [x] `node scripts/e2e-axe-verify.mjs` exits `0` (`23` routes, `320px–1440px`, `0` WCAG 2.2 AA violations, `0` overflow, `0` runtime/404 errors)
- [x] **Owner Approval Received (Phase 9 Gate):** Merged `seo/intl-architecture-v2` into `main` (`e52e561`), pushed `origin/main`, and deployed `out/` + `functions/` via Cloudflare Pages (`https://65c109e2.pokemon-generator-hub.pages.dev`)
- [x] **Level 2 Post-Deploy Live Verification:** Verified `123/123` canonical URLs HTTP `200` (`0` issues), `404` on invalid slug, 1-hop `301` redirects from `http://` & `www.`, `application/xml; charset=utf-8` on `/sitemap.xml`, `Content-Security-Policy-Report-Only`, and `X-Robots-Tag: noindex, nofollow` on `*.pages.dev`
- [ ] **Level 3 Google Search Console:** Submit `https://randompokemongenerator.info/sitemap.xml` and run URL Inspection in Search Console (GSC API not configured locally)
