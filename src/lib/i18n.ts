import { PRODUCTION_ORIGIN } from "./seo-utils";

export interface LocaleConfig {
  code: string;
  hreflang: string;
  label: string;
  nativeName: string;
  pathPrefix: string;
  enabled: boolean;
  rationale: string;
}

/**
 * International SEO architecture readiness registry.
 * Currently serving Global English ("en") as primary canonical experience.
 * Additional locale routes remain disabled until human-verified translations
 * and localized Pokémon names are authored — preventing scaled machine-translation risk.
 */
export const INTERNATIONAL_LOCALES: LocaleConfig[] = [
  {
    code: "en",
    hreflang: "x-default",
    label: "English (Global)",
    nativeName: "English",
    pathPrefix: "",
    enabled: true,
    rationale: "Primary global English search edition (US, UK, CA, AU, IN, PH, NL).",
  },
  {
    code: "es",
    hreflang: "es",
    label: "Spanish",
    nativeName: "Español",
    pathPrefix: "/es",
    enabled: false,
    rationale: "Planned Wave 2 market (Mexico, Spain, Latin America) once localized UI & Dex strings pass native review.",
  },
  {
    code: "pt-BR",
    hreflang: "pt-BR",
    label: "Portuguese (Brazil)",
    nativeName: "Português (Brasil)",
    pathPrefix: "/pt-br",
    enabled: false,
    rationale: "Planned Wave 2 market (Brazil) once localized calculator guides are reviewed.",
  },
  {
    code: "de",
    hreflang: "de",
    label: "German",
    nativeName: "Deutsch",
    pathPrefix: "/de",
    enabled: false,
    rationale: "Planned Wave 3 market with official German Pokémon names (Bisasam, Glurak, etc.).",
  },
  {
    code: "fr",
    hreflang: "fr",
    label: "French",
    nativeName: "Français",
    pathPrefix: "/fr",
    enabled: false,
    rationale: "Planned Wave 3 market with official French Pokémon names (Bulbizarre, Dracaufeu, etc.).",
  },
  {
    code: "ja",
    hreflang: "ja",
    label: "Japanese",
    nativeName: "日本語",
    pathPrefix: "/ja",
    enabled: false,
    rationale: "Planned Wave 4 market with official Katakana Pokémon names.",
  },
  {
    code: "it",
    hreflang: "it",
    label: "Italian",
    nativeName: "Italiano",
    pathPrefix: "/it",
    enabled: false,
    rationale: "Planned Wave 4 EU market.",
  },
  {
    code: "id",
    hreflang: "id",
    label: "Indonesian",
    nativeName: "Bahasa Indonesia",
    pathPrefix: "/id",
    enabled: false,
    rationale: "Planned Wave 4 SEA market.",
  },
];

export function getActiveLocales(): LocaleConfig[] {
  return INTERNATIONAL_LOCALES.filter((l) => l.enabled);
}

/**
 * Generates reciprocal hreflang annotations ONLY for live, translated locales.
 */
export function buildHreflangMap(routePath: string): Record<string, string> {
  const clean = routePath === "/" ? "" : routePath.replace(/\/+$/, "");
  const out: Record<string, string> = {};
  for (const loc of getActiveLocales()) {
    const url = `${PRODUCTION_ORIGIN}${loc.pathPrefix}${clean || "/"}`;
    out[loc.code] = url;
    if (loc.code === "en") {
      out["x-default"] = url;
    }
  }
  return out;
}
