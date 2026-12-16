# Google Search Console Verification & Telemetry Status

- **Credential Status in Current Workspace:** Google Search Console (`GSC_SERVICE_ACCOUNT_PATH` / OAuth2) and GA4 reporting credentials are **not configured** in the workspace environment.
- **Reporting Integrity:** Zero Search Console clicks, impressions, average position, or URL Inspection indexation states have been fabricated.
- **Verified Live Technical Controls Ready for GSC Submission Upon Production Release:**
  1. Master Sitemap Index: `https://randompokemongenerator.info/sitemap.xml`
  2. Modular Sub-Sitemaps: `/sitemaps/core.xml`, `/sitemaps/tools-games.xml`, `/sitemaps/hubs.xml`, `/sitemaps/fusions.xml`, `/sitemaps/images.xml`
  3. GA4 Custom Funnel Events (`src/lib/analytics.ts`): `fusion_completed`, `reverse_fusion`, `image_downloaded`, `share_link_copied`, `calculator_used`, `game_started`, wired cleanly without blocking initial TBT.
- **Owner Action After Release:** Submit `https://randompokemongenerator.info/sitemap.xml` in Search Console and monitor URL Inspection + Index Coverage across the 24 pilot Parent Hubs and 42 directional Fusion pages over 14–28 days before scaling to Wave 2 pairs.
