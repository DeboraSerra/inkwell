import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SPICE_GUIDE, spiceWords } from "@/lib/rating-words";
import { Peppers } from "./Peppers";

// Chooses the spice by what each pepper means, as the table in the user's journal, over the
// rating's dialog. Choosing closes it (asked by the user), so these are buttons: arrow keys
// would choose a radio on the way to another.
export const SpiceDialog = ({
  open,
  spice: chosen,
  onChosen,
  onClose,
  finalFocus,
}: Readonly<{
  open: boolean;
  spice: number | null;
  onChosen: (spice: number) => void;
  onClose: () => void;
  finalFocus: () => HTMLElement | true;
}>) => (
  <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <DialogContent
      className='max-h-[90dvh] overflow-y-auto sm:max-w-lg'
      finalFocus={finalFocus}
    >
      <DialogHeader>
        <DialogTitle>Spice rating</DialogTitle>
      </DialogHeader>
      <div className='flex flex-col gap-1.5'>
        {SPICE_GUIDE.map((meaning, spice) => (
          <Button
            key={meaning}
            type='button'
            variant='outline'
            aria-pressed={spice === chosen}
            onClick={() => {
              onChosen(spice);
              onClose();
            }}
            className='h-auto min-h-11 justify-start gap-3 py-1.5 text-left leading-snug font-normal whitespace-normal aria-pressed:border-primary aria-pressed:bg-muted dark:aria-pressed:border-primary dark:aria-pressed:bg-muted'
          >
            <Peppers spice={spice} size='size-4.5' />
            <span className='sr-only'>{spiceWords(spice)}: </span>
            {meaning}
          </Button>
        ))}
      </div>
    </DialogContent>
  </Dialog>
);
