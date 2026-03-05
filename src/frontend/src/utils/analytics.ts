// GA4 Analytics utility
declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

const GA4_MEASUREMENT_ID = "G-TAPADDON-PE"; // Replace with actual GA4 ID

export function initGA4(): void {
  if (typeof window === "undefined") return;
  // GA4 script injection (placeholder - replace with real measurement ID)
  window.dataLayer = window.dataLayer || [];
  window.gtag = (...args: unknown[]) => {
    window.dataLayer?.push(args);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA4_MEASUREMENT_ID);
}

function trackEvent(eventName: string, params?: Record<string, unknown>): void {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("event", eventName, params);
  }
}

export function trackAddonDownload(addonId: string | bigint): void {
  trackEvent("addon_download", { addon_id: addonId.toString() });
}

export function trackInstallGuideClick(addonId: string | bigint): void {
  trackEvent("install_guide_click", { addon_id: addonId.toString() });
}

export function trackAuthorFollow(authorId: string | bigint): void {
  trackEvent("author_follow", { author_id: authorId.toString() });
}

export function trackAddonUploadSubmit(): void {
  trackEvent("addon_upload_submit");
}

export function trackAddonPageView(addonSlug: string): void {
  trackEvent("addon_page_view", { addon_slug: addonSlug });
}
