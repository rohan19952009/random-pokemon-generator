# Pre-Deployment & Release Verification Checklist

- [x] Git tag checkpoint created (`pre-intl-seo-audit-2026-12-16`)
- [x] User saved state keys preserved (`lab_team`, `poke_gen_results`, `lab_fusion_history_v3`)
- [x] `npx tsc --noEmit` exits 0
- [x] `npm run lint` exits 0 (0 errors, 0 warnings)
- [x] `npm run build` exits 0 and generates modular sitemaps (122/122 static routes, 119 indexable URLs)
- [x] `npm run seo:test` exits 0 across all 119 static pages (`0` broken links, `0` orphans)
- [x] Authorized production deploy via `wrangler pages deploy out --project-name pokemon-generator-hub` (`https://5ca68450.pokemon-generator-hub.pages.dev`)
- [x] Post-deploy live HTTP (`119/119`), canonical, sitemap, `404` status, Lighthouse Desktop/Mobile, and live Chromium E2E verification completed
