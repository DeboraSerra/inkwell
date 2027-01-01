import { areShadowsUpsideDown } from "@/lib/page-shadows";
import { createContext, destroyContext, domToForeignObjectSvg } from "modern-screenshot";

// Draws a page of the notebook as an image, in the reader's browser (F10).

// Sharp enough to fill the width of a post or a story.
const SCALE = 2;
const WAIT_MS = 10_000;
const COVER_WIDTH = 256;
const MOST_REDRAWS = 10;
const REDRAW_MS = 100;

// Buttons that do something to the page, rather than being written on it.
const CONTROLS = "[data-slot=button], [data-not-in-image]";

const soon = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const isLoaded = (image: HTMLImageElement) =>
  image.complete
    ? undefined
    : new Promise<void>((resolve) => {
        const done = () => resolve();
        image.addEventListener("load", done, { once: true });
        image.addEventListener("error", done, { once: true });
      });

const asDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const isElsewhere = (src: string) => {
  const url = new URL(src, location.href);
  return url.protocol === "https:" && url.origin !== location.origin;
};

// Amazon doesn't let another site read its covers, so they come through the app's image
// optimizer. Must match next.config.ts.
const readableAddress = (src: string) =>
  new URL(src).hostname === "m.media-amazon.com" ? `/_next/image?url=${encodeURIComponent(src)}&w=${COVER_WIDTH}&q=75` : src;

// Each cover once, whichever pages it's on. Null for one that can't be read.
const covers = new Map<string, Promise<string | null>>();
const readCover = (src: string) => {
  const known = covers.get(src);
  if (known) return known;
  const read = fetch(readableAddress(src), { referrerPolicy: "no-referrer", signal: AbortSignal.timeout(WAIT_MS) })
    .then(async (response) => {
      const blob = await response.blob();
      return response.ok && blob.type.startsWith("image/") ? await asDataUrl(blob) : null;
    })
    .catch(() => null);
  covers.set(src, read);
  return read;
};

// A cover that can't be read is shown as one that didn't load: BookCover then has its title.
async function settleImages(page: HTMLElement) {
  const images = [...page.querySelectorAll("img")];
  for (const image of images) image.loading = "eager";
  await Promise.race([Promise.all(images.map(isLoaded)), soon(WAIT_MS)]);
  const read = await Promise.all(
    images.map(async (image) => ({ image, isMissing: isElsewhere(image.src) && (await readCover(image.src)) === null })),
  );
  const missing = read.filter(({ isMissing }) => isMissing);
  for (const { image } of missing) image.dispatchEvent(new Event("error"));
  if (missing.length === 0) return;
  // React has put the placeholders in by now, with an image of their own.
  await soon(50);
  await Promise.race([Promise.all([...page.querySelectorAll("img")].map(isLoaded)), soon(WAIT_MS)]);
}

// XML has no control characters, but a scraped title can.
const svgAddress = (svg: SVGElement) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg).replaceAll(/[^\P{Cc}\t\n\r]/gu, ""))}`;

export async function drawPage(page: HTMLElement): Promise<Blob> {
  const [needsBitmap] = await Promise.all([areShadowsUpsideDown(), settleImages(page), document.fonts.ready]);
  const context = await createContext(page, {
    // Laid out bigger rather than enlarged: Safari misplaces the shadows of an enlarged page.
    width: page.offsetWidth * SCALE,
    height: page.offsetHeight * SCALE,
    style: { zoom: String(SCALE) },
    filter: (node) => !(node instanceof Element && node.matches(CONTROLS)),
    fetchFn: async (src) => (isElsewhere(src) ? ((await readCover(src)) ?? false) : false),
  });
  const image = new Image();
  image.src = svgAddress(await domToForeignObjectSvg(context));
  await image.decode();
  // Safari can leave pictures out of the first drawings, so it's drawn again a few times. The
  // library counts one for each address in the page, which would take ten seconds.
  const redraws = Math.min(context.drawImageCount, MOST_REDRAWS);
  destroyContext(context);
  const canvas = document.createElement("canvas");
  canvas.width = page.offsetWidth * SCALE;
  canvas.height = page.offsetHeight * SCALE;
  const surface = canvas.getContext("2d");
  for (let drawn = 0; drawn <= redraws; drawn++) {
    if (drawn > 0) await soon(REDRAW_MS);
    // Shadows are right in a bitmap where they aren't on a canvas (Safari). Not everywhere:
    // Chrome doesn't let a canvas with one be saved.
    const drawing = needsBitmap ? await createImageBitmap(image) : image;
    surface?.clearRect(0, 0, canvas.width, canvas.height);
    surface?.drawImage(drawing, 0, 0, canvas.width, canvas.height);
    // Several megabytes each, which a phone runs out of.
    if ("close" in drawing) drawing.close();
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The page's image is empty");
  return blob;
}
