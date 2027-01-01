import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Download } from "lucide-react";
import { useState } from "react";
import { ChooseImages } from "./ChooseImages";

// Saves pages of the notebook as images to share (F10).
export const ImagesDialog = ({
  year,
  path,
}: Readonly<{ year: number; path: string }>) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        render={
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label='Save pages as images'
            className='shrink-0'
          />
        }
      >
        <Download aria-hidden />
      </DialogTrigger>
      <DialogContent className='flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle>Save pages as images</DialogTitle>
          <DialogDescription>
            Pick the pages of {year} to save or share.
          </DialogDescription>
        </DialogHeader>
        <ChooseImages
          year={year}
          path={path}
          onSaved={() => setIsOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
};
