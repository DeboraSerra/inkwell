import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
});

const tryIn = async (red: number, decode = async () => {}) => {
  vi.resetModules();
  HTMLImageElement.prototype.decode = vi.fn(decode);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: vi.fn(), getImageData: () => ({ data: [red, 0, 0, 255] }) } as never);
  const { areShadowsUpsideDown } = await import("@/lib/page-shadows");
  return areShadowsUpsideDown();
};

it("finds out whether the browser turns shadows upside down", async () => {
  await expect(tryIn(255)).resolves.toBe(true);
  await expect(tryIn(0)).resolves.toBe(false);
});

it("takes them as right when it can't tell", async () => {
  await expect(tryIn(255, async () => Promise.reject(new Error("no")))).resolves.toBe(false);
});
