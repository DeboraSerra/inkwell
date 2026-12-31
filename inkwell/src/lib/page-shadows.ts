// A black square whose red shadow should be under it.
const TRIAL = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="36"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="position:absolute;left:0;top:12px;width:12px;height:12px;background:#000;box-shadow:0 12px 0 red"></div></foreignObject></svg>',
)}`;

async function tryShadow() {
  const image = new Image();
  image.src = TRIAL;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d");
  context?.drawImage(image, 0, 0);
  // Red over the square.
  return (context?.getImageData(6, 6, 1, 1).data[0] ?? 0) > 128;
}

let isUpsideDown: Promise<boolean> | undefined;
// Whether this browser turns a page's shadows upside down on a canvas, as Safari does. Found
// out by trying once, rather than by its name.
export const areShadowsUpsideDown = () => {
  isUpsideDown ??= tryShadow().catch(() => false);
  return isUpsideDown;
};
