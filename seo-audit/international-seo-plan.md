# International SEO & Localization Architecture Plan

- **Current Production Language:** `en` (`<html lang="en">`, Global English priority targeting US, UK, CA, AU, IN, PH, NL).
- **Hreflang Readiness (`src/lib/i18n.ts`):** Registry defines planned locale prefixes (`/es`, `/pt-br`, `/de`, `/fr`, `/ja`, `/it`, `/id`) paired with `buildHreflangMap()` (`x-default` -> English canonical).
- **Spam Prevention Guardrail:** All non-English locales remain `enabled: false` until native speaker localization of official Pokémon names (e.g., German *Glurak*, French *Dracaufeu*, Japanese Katakana) and UI copy is completed. Zero thin or automated machine-translated duplicate routes are published.
- **No Forced Geo-Redirects:** Visitors are never IP-redirected; future language selection will use explicit user-controlled navigation.
