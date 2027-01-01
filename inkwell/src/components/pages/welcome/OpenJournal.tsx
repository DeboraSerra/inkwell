import { Button } from "@/components/ui/button";
import { caveat } from "@/config/journal-font";
import { useJournalFlight } from "@/hooks/use-journal-flight";
import { COVER_PATH } from "@/lib/example-journal";
import type { JournalPlace } from "@/types/welcome.type";
import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import type { MouseEvent } from "react";
import { ExampleNotebook } from "./ExampleNotebook";
import { JournalSides } from "./JournalSides";

// The journal taken from its place by the window (F32e): the app's own notebook, with a
// made-up year to turn through. Escape, the button or a click beside it puts it back.
const OpenJournal = ({ picture, place, onBack }: Readonly<{ picture: HTMLElement; place: JournalPlace; onBack: () => void }>) => {
  const { path, setNotebook, isClosing, close } = useJournalFlight(picture, place.foot, onBack);
  const closeBeside = ({ target, currentTarget }: MouseEvent) => {
    // Its popups are elsewhere in the page, but their clicks come here too.
    if (target instanceof Element && currentTarget.contains(target) && !target.closest("[data-journal]")) close();
  };
  return (
    <Dialog.Root open onOpenChange={(isOpen) => !isOpen && close()}>
      <Dialog.Portal>
        <Dialog.Backdrop className={cn("fixed inset-0 z-50 bg-black/70 transition-opacity duration-700 animate-in fade-in-0", isClosing && "opacity-0 delay-500")} />
        <Dialog.Popup aria-label='An example reading journal' className={cn(caveat.variable, "fixed inset-0 z-50 overflow-x-hidden overflow-y-auto outline-none")} onClick={closeBeside}>
          <Dialog.Close render={<Button className={cn("absolute top-4 right-4 z-10 transition-opacity", isClosing && "opacity-0")} />}>Put it back</Dialog.Close>
          <div className='flex min-h-full flex-col justify-center px-3 pt-15 pb-3 sm:px-6'>
            <div ref={setNotebook} data-journal className={cn("dark mx-auto w-full max-w-6xl text-foreground data-flying:transform-3d data-flying:[&_section]:shadow-none [&_nav]:transition-opacity", path === COVER_PATH && "[&_nav]:opacity-0")}>
              <ExampleNotebook path={path} />
              <JournalSides />
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default OpenJournal;
