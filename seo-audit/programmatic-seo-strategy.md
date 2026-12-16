# Programmatic SEO Strategy & Quality Governance

## 1. Anti-Bloat Philosophy
Generating 1,050,625 empty static HTML pages blindly causes crawl budget exhaustion, duplicate thin content penalties, and infeasible static build times. Instead, `src/lib/seo-registry.ts` enforces a typed `PublicationStatus` state machine (`DRAFT`, `REVIEW_REQUIRED`, `INDEXABLE`, `NOINDEX`, `MERGED`, `RETIRED`) covering only genuinely valuable, distinct, mathematically verified routes.

## 2. Six-Level URL Architecture
- **Level 1 (Core Hubs):** `/`, `/pokemon`, `/fusions`, `/types`, `/generations`, `/tools`, `/games`
- **Level 2 (Pilot Parent Hubs):** `/pokemon/[slug]/fusions` (24 high-demand pilot parents across Kanto–Paldea including edge-case slug `mr-mime`). Shows Head vs Body stat split, highest BST partners, fastest speed partners, custom IF coverage, and defensive chart.
- **Level 3 (Pilot Directional Pair Pages):** `/fusion/[head]/[body]` (~42 curated bidirectional + showcase + regression pairs). Preserves distinct directional canonicals (`pikachu/charizard` vs `charizard/pikachu`, `umbreon/espeon` vs `espeon/umbreon`) whenever typing, stats, and sprite variants differ cleanly, cross-linked bidirectionally.
- **Level 4 (Generation Hubs):** `/generations/gen-1-kanto` through `gen-9-paldea`.
- **Level 5 (Type Hubs):** All 18 `/types/[type]` hubs.
- **Level 6 (Tools, Calculators & Trust Docs):** 9 `/tools/*`, 3 `/games/*`, plus `/how-it-works`, `/credits`, `/contact`, `/about`, `/privacy-policy`, `/terms-of-service`.
