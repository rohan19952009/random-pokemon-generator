# 30 / 60 / 90-Day Organic Growth Roadmap

## Days 1–30: Technical Stabilization & Pilot Validation
- Submit modular sitemap index (`https://randompokemongenerator.info/sitemap.xml`) in Google Search Console & Bing Webmaster Tools.
- Verify canonical indexing of fixed `/tools/type-weakness`, `/pokemon`, `/how-it-works`, `/credits`, and 24 pilot `/pokemon/[slug]/fusions` + directional `/fusion/[head]/[body]` pages.
- Monitor Search Console Core Web Vitals field data (LCP, INP, CLS) & GA4 custom funnel events (`fusion_completed`, `reverse_fusion`).

## Days 31–60: Data-Driven Pilot Expansion
- Export 28-day GSC query & landing-page impressions; identify top queried Pokémon parents and pairs lacking dedicated hubs.
- Promote Wave 2 parent hubs (`+50` top queried Pokémon) and Wave 2 directional fusion pairs (`+100` verified pairs with IF Vault art or high-demand Gen 8/9 combos) through `src/lib/seo-registry.ts`.
- Publish data-driven original guides (e.g., defensive single-weakness combinations, fastest speed tiers) linked directly into `/fusions`.

## Days 61–90: Image Search, Digital PR & International Readiness
- Audit Google Images Search Console impressions against `/sitemaps/images.xml` entries and expand `ImageObject` metadata cleanly.
- Execute owner-approved outreach to Pokémon community resource roundups and Nuzlocke directories referencing `/how-it-works` and `/tools/team-planner`.
- Review international query impression share (`MX`, `BR`, `DE`, `FR`, `JP`) before enabling native-reviewed `/es/` or `/pt-br/` localization pilots.
