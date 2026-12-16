import type { Metadata } from "next";
import { FUSION_SPECIES, type FusionSpecies } from "./fusion-engine";

export const PRODUCTION_ORIGIN = "https://randompokemongenerator.info";
export const SITE_NAME = "Random Pokemon Generator";

export const NATIONAL_DEX_COUNT = 1025;
export const IF_VAULT_BASE_SPECIES = 494;
export const ORDERED_FUSIONS_INCLUDING_SELF = NATIONAL_DEX_COUNT * NATIONAL_DEX_COUNT; // 1,050,625
export const ORDERED_FUSIONS_CROSS_SPECIES = NATIONAL_DEX_COUNT * (NATIONAL_DEX_COUNT - 1); // 1,049,600
export const UNORDERED_FUSION_PAIRS = (NATIONAL_DEX_COUNT * (NATIONAL_DEX_COUNT - 1)) / 2; // 524,800

/**
 * Centralized canonical URL generator.
 * Always resolves to the verified production origin without query params, hashes, or double slashes.
 */
export function canonicalUrl(routePath: string): string {
  const cleaned = routePath.split("?")[0].split("#")[0].replace(/\/{2,}/g, "/");
  if (!cleaned || cleaned === "/") {
    return `${PRODUCTION_ORIGIN}/`;
  }
  const withLeading = cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
  const withoutTrailing = withLeading.replace(/\/+$/, "");
  return `${PRODUCTION_ORIGIN}${withoutTrailing}`;
}

/**
 * Grammar helper ensuring proper indefinite article ("a" vs "an") across
 * generated types, tiers, and descriptions (preventing errors like "an Dark / Psychic fusion").
 */
export function indefiniteArticle(phrase: string): "a" | "an" {
  const clean = phrase.trim();
  if (!clean) return "a";
  const firstToken = clean.split(/[\s/\-]+/)[0] || clean;
  const lower = firstToken.toLowerCase();

  // Phonetic exceptions where consonant starts with vowel sound or vice-versa
  if (/^(uni|use|user|usu|eu|one|once)/.test(lower)) return "a";
  if (/^(hour|honest|honor|heir|herb)/.test(lower)) return "an";

  // Initialisms / stat abbreviations pronounced with leading vowel sound
  if (/^(hp|iv|ev|s\+?|st|x|f|h|l|m|n|r)$/i.test(firstToken)) return "an";

  return /^[aeiou]/i.test(lower) ? "an" : "a";
}

export function withArticle(phrase: string): string {
  return `${indefiniteArticle(phrase)} ${phrase.trim()}`;
}

/**
 * Deterministic URL slug converter handling special-character Pokémon names
 * (Mr. Mime, Mime Jr., Farfetch'd, Sirfetch'd, Type: Null, Ho-Oh, Porygon-Z, Nidoran♀/♂, Flabébé).
 */
export function toPokemonSlug(name: string): string {
  return name
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’.`:]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const SLUG_TO_SPECIES = new Map<string, FusionSpecies>();
const ID_TO_SLUG = new Map<number, string>();

for (const species of FUSION_SPECIES) {
  const slug = toPokemonSlug(species.name);
  SLUG_TO_SPECIES.set(slug, species);
  ID_TO_SLUG.set(species.id, slug);
}

export function getSpeciesBySlug(slug: string): FusionSpecies | undefined {
  return SLUG_TO_SPECIES.get(slug.toLowerCase().trim());
}

export function getSlugBySpeciesId(id: number): string | undefined {
  return ID_TO_SLUG.get(id);
}

/**
 * Builds consistent, non-double-branded metadata with explicit self-referencing canonicals.
 */
export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  ogTitle?: string;
  ogImage?: string;
  keywords?: string[];
  noindex?: boolean;
}): Metadata {
  const canonical = canonicalUrl(input.path);
  const fullOgTitle = input.ogTitle ?? input.title;
  const ogImage = input.ogImage ?? `${PRODUCTION_ORIGIN}/og-image.png`;

  return {
    title: { absolute: input.title },
    description: input.description,
    keywords: input.keywords,
    alternates: { canonical },
    robots: input.noindex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph: {
      title: fullOgTitle,
      description: input.description,
      url: canonical,
      siteName: SITE_NAME,
      type: "website",
      images: [{ url: ogImage, width: 1200, height: 630, alt: fullOgTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullOgTitle,
      description: input.description,
      images: [ogImage],
    },
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  };
}

export function buildImageObjectJsonLd(input: {
  url: string;
  name: string;
  caption: string;
  representativeOfPage?: boolean;
  creditText?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "ImageObject",
    contentUrl: input.url,
    url: input.url,
    name: input.name,
    caption: input.caption,
    representativeOfPage: input.representativeOfPage ?? true,
    ...(input.creditText ? { creditText: input.creditText } : {}),
  };
}
