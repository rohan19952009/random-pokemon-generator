# Production Rollback Plan

If any post-deploy regression occurs on `https://randompokemongenerator.info/`:

1. Revert repository immediately using Git checkpoint tag:
   ```bash
   git checkout pre-intl-seo-audit-2026-12-16
   npm run build
   npx wrangler pages deploy out --project-name pokemon-generator-hub --branch main
   ```
2. Alternatively, promote the prior known-good Cloudflare Pages deployment (`f0cdf087` @ `b157f12`) directly via Cloudflare Pages dashboard or CLI.
