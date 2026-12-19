// The dashboard's extension guide shows until the reader hides it, and a link
// in settings brings it back. Remembered in a cookie: a display preference.
export const EXTENSION_GUIDE_COOKIE = "extensionGuide";

export const showsExtensionGuide = (cookie?: string) => cookie !== "hidden";

// The store listing, once the extension is published (Phase 12). Anything but
// an https address is ignored, so the card falls back to loading it unpacked.
export const extensionStoreUrl = (value?: string) => (value?.startsWith("https://") ? value : undefined);
