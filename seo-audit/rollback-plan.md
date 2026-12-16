# Production Rollback Plan

If any post-deploy regression occurs on `https://randompokemongenerator.info/` after deploying `seo/intl-architecture-v2`:

1. Revert repository immediately using the pre-v2 Git checkpoint tag created before this release:
   ```bash
   git checkout pre-intl-v2-2026-12-16
   npm install
   npm run build
   npx wrangler pages deploy out --project-name pokemon-generator-hub --branch main
   ```
   (Baseline Phase-1 tag `pre-intl-seo-audit-2026-12-16` and prior production Cloudflare Pages deployment `5ca68450` / `f0cdf087` remain preserved as fallback targets.)
2. Verify post-rollback production HTTP `200` on `/`, `/robots.txt`, `/sitemap.xml`, and HTTP `404` on an invalid slug before ending incident response.
