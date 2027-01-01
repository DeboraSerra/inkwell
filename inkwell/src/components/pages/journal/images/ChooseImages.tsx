import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { usePageImages } from "@/hooks/use-page-images";
import { IMAGE_SHAPES } from "@/lib/image-shapes";
import { imageName, saveFiles, shareImage } from "@/lib/share-image";
import type { ImageShape, PageImage } from "@/types/journal.type";
import { cn } from "cn";
import { useId, useState } from "react";

// A page's miniature, which is the image itself. Picked ones have a thick frame.
const Miniature = ({
  image: { title, url, isFailed },
  isPicked,
  onToggle,
}: Readonly<{ image: PageImage; isPicked: boolean; onToggle: () => void }>) => (
  <li>
    <button
      type='button'
      aria-pressed={isPicked}
      aria-disabled={isFailed}
      onClick={() => !isFailed && onToggle()}
      className='group/page flex w-full cursor-pointer flex-col gap-1.5 rounded-md p-1.5 text-center text-xs focus-ring aria-disabled:cursor-default'
    >
      <span
        className={cn(
          "flex aspect-3/4 w-full items-center justify-center overflow-hidden rounded-sm ring-ring ring-offset-2 ring-offset-popover group-hover/page:ring-1",
          isPicked && "ring-3 group-hover/page:ring-3",
        )}
      >
        {url && (
          // biome-ignore lint/performance/noImgElement: made in this browser, so there's nothing to optimize
          <img src={url} alt='' className='size-full object-contain' />
        )}
        {!url && !isFailed && <Skeleton className='size-full rounded-none' />}
        {isFailed && <span className='p-2 text-muted-foreground'>This page couldn’t be drawn.</span>}
      </span>
      <span className={cn("wrap-anywhere", isPicked && "font-bold")}>{title}</span>
    </button>
  </li>
);

// The pages to pick from, starting with the open one picked. They're drawn one by one, in a
// hidden copy of the notebook that is the same size on every screen.
export const ChooseImages = ({ year, path, onSaved }: Readonly<{ year: number; path: string; onSaved: () => void }>) => {
  const id = useId();
  const { frame, images, isLost } = usePageImages();
  const [picked, setPicked] = useState([path]);
  const [shape, setShape] = useState<ImageShape>("post");
  const [isSaving, setIsSaving] = useState(false);
  const chosen = images.filter((image) => picked.includes(image.path) && !image.isFailed);
  const drawn = images.filter(({ url, isFailed }) => url || isFailed).length;
  const isWaiting = chosen.some(({ blob }) => !blob);
  const canSave = chosen.length > 0 && !isWaiting && !isSaving;
  const areAllPicked = images.length > 0 && images.every((image) => image.isFailed || picked.includes(image.path));

  const toggle = (one: string) =>
    setPicked((now) => (now.includes(one) ? now.filter((other) => other !== one) : [...now, one]));

  const save = async () => {
    if (!canSave) return;
    setIsSaving(true);
    try {
      const files: File[] = [];
      // One at a time: a whole year at once would be too much for a phone.
      for (const { path: page, blob } of chosen) {
        if (blob) files.push(new File([await shareImage(blob, shape)], imageName(page, shape), { type: "image/png" }));
      }
      if (await saveFiles(files)) onSaved();
    } catch (error) {
      console.warn("Saving the pages as images failed", error);
      toast.add({ description: "The images couldn’t be saved. Try again with fewer pages.", type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  const status = () => {
    if (isLost) return "";
    if (images.length === 0) return "Opening your notebook…";
    return drawn < images.length ? `${drawn} of ${images.length} pages ready` : "Every page is ready";
  };

  return (
    <>
      {/* Out of sight but still laid out, or there would be nothing to draw. */}
      <div aria-hidden className='absolute size-0 overflow-hidden'>
        <iframe
          ref={frame}
          src={`/journal-images/${year}#${encodeURIComponent(path)}`}
          title='The pages being drawn'
          tabIndex={-1}
          className='h-250 w-2xl max-w-none'
        />
      </div>
      <RadioGroup
        aria-label='Shape'
        value={shape}
        onValueChange={(value) => setShape(value as ImageShape)}
        className='flex flex-wrap gap-x-5'
      >
        {IMAGE_SHAPES.map((option) => (
          <div key={option.shape} className='flex items-center gap-2'>
            <RadioGroupItem id={`${id}-${option.shape}`} value={option.shape} />
            <Label htmlFor={`${id}-${option.shape}`}>{option.label}</Label>
          </div>
        ))}
      </RadioGroup>
      {isLost && (
        <p role='alert' className='py-8 text-center'>
          Your pages couldn’t be opened. Close this and try again.
        </p>
      )}
      {!isLost && (
        <ul aria-label='Pages' className='grid min-h-0 grow grid-cols-2 gap-2 overflow-y-auto p-1 min-[26rem]:grid-cols-3 sm:grid-cols-4'>
          {images.map((image) => (
            <Miniature
              key={image.path}
              image={image}
              isPicked={picked.includes(image.path) && !image.isFailed}
              onToggle={() => toggle(image.path)}
            />
          ))}
        </ul>
      )}
      <div className='flex flex-wrap items-center justify-end gap-2'>
        <p role='status' className='mr-auto text-xs text-muted-foreground'>
          {status()}
        </p>
        {images.length > 0 && (
          <Button type='button' variant='ghost' onClick={() => setPicked(areAllPicked ? [] : images.map((image) => image.path))}>
            {areAllPicked ? "Pick none" : "Pick all"}
          </Button>
        )}
        <Button type='button' aria-disabled={!canSave} onClick={save}>
          {isSaving || (isWaiting && chosen.length > 0) ? "Preparing…" : `Save ${chosen.length === 1 ? "1 image" : `${chosen.length} images`}`}
        </Button>
      </div>
    </>
  );
};
