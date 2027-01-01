import { SHAPE_SIZES } from "@/lib/image-shapes";
import type { ImageShape } from "@/types/journal.type";

const MARGIN = 40;
// Chrome drops, without saying so, what is over ten downloads in a moment.
const AT_ONCE = 8;
const PAUSE_MS = 1500;
// The app's own background, dark even for a reader with the light theme.
const BACKGROUND = "#0b1d2d";

// Puts a page's image on the app's dark blue, in the shape of a post or a story.
export async function shareImage(page: Blob, shape: ImageShape): Promise<Blob> {
  const { width, height } = SHAPE_SIZES[shape];
  const image = await createImageBitmap(page);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas to draw on");
  context.fillStyle = BACKGROUND;
  context.fillRect(0, 0, width, height);
  const scale = Math.min((width - 2 * MARGIN) / image.width, (height - 2 * MARGIN) / image.height);
  const [drawnWidth, drawnHeight] = [image.width * scale, image.height * scale];
  context.shadowColor = "#00000080";
  context.shadowBlur = 30;
  context.shadowOffsetY = 8;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The image is empty");
  return blob;
}

// "/journal/2026/mosaic/2" is "inkwell-2026-mosaic-2.png".
export const imageName = (path: string, shape: ImageShape) =>
  `inkwell-${path.split("/").slice(2).join("-")}-${shape}.png`;

const download = (file: File) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // The browser has started reading it by then.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
};

// Opens the phone's own way to share or save pictures, where there is one, and downloads them
// elsewhere. False when the reader closed it without choosing.
export async function saveFiles(files: File[]): Promise<boolean> {
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return false;
      // Such as too long after the tap: downloading still works.
    }
  }
  for (const [index, file] of files.entries()) {
    if (index > 0 && index % AT_ONCE === 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    download(file);
  }
  return true;
}
