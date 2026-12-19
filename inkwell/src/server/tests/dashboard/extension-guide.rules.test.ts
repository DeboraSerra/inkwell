import { describe, expect, it } from "vitest";
import { extensionStoreUrl, showsExtensionGuide } from "@/server/dashboard/extension-guide.rules";

describe("showsExtensionGuide", () => {
  it("shows the guide unless the reader hid it", () => {
    expect(showsExtensionGuide(undefined)).toBe(true);
    expect(showsExtensionGuide("other")).toBe(true);
    expect(showsExtensionGuide("hidden")).toBe(false);
  });
});

describe("extensionStoreUrl", () => {
  it("keeps only an https address", () => {
    expect(extensionStoreUrl("https://chromewebstore.google.com/detail/x")).toBe("https://chromewebstore.google.com/detail/x");
    expect(extensionStoreUrl("")).toBeUndefined();
    expect(extensionStoreUrl(undefined)).toBeUndefined();
    expect(extensionStoreUrl("javascript:alert(1)")).toBeUndefined();
    expect(extensionStoreUrl("http://example.com")).toBeUndefined();
  });
});
