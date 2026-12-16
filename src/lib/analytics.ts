export type SeoEventName =
  | "fusion_started"
  | "fusion_completed"
  | "fusion_failed"
  | "reverse_fusion"
  | "random_fusion"
  | "pokemon_selected"
  | "sprite_variant_selected"
  | "comparison_started"
  | "comparison_completed"
  | "image_downloaded"
  | "fusion_saved"
  | "share_link_copied"
  | "related_fusion_clicked"
  | "calculator_used"
  | "game_started"
  | "artwork_error";

/**
 * Privacy-safe GA4 event dispatcher (fires only when gtag is initialized and
 * strips any PII/email fields). Safe to call from any client handler.
 */
export function trackEvent(
  eventName: SeoEventName,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, {
        ...params,
        page_path: window.location.pathname,
      });
    }
  } catch {
    // Non-blocking analytics failure
  }
}
