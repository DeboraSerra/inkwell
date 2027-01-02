import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type React from "react";
import { useRef } from "react";

// With `formId`, the confirm button submits that form (passed in as
// children) and the form decides when to close, so a rejected save keeps the
// dialog open with what was typed. Without it, the button closes the dialog
// and calls `onConfirm`.
export const BookDialog = ({
  open,
  onOpenChange,
  heading,
  description,
  onConfirm,
  confirmText,
  cancelText = "Cancel",
  btnVariant = "default",
  children,
  formId,
  btnDisabled = false,
  finalFocus,
}: Readonly<{
  open: boolean;
  onOpenChange: (val: boolean) => void;
  heading: React.ReactNode;
  description?: React.ReactNode;
  onConfirm?: () => void;
  confirmText: string;
  cancelText?: string;
  btnVariant?: "default" | "outline" | "ghost" | "destructive" | "link";
  children?: React.ReactNode;
  formId?: string;
  btnDisabled?: boolean;
  // What gets the focus on closing, when it isn't what opened the dialog.
  finalFocus?: () => HTMLElement | true;
}>) => {
  // Something that can't be undone is an alert dialog, opening on Cancel so
  // pressing Enter twice doesn't confirm it.
  const destructive = btnVariant === "destructive";
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        // Dimmed under a dialog opened from it, which has no backdrop of its own.
        className="max-h-[90dvh] overflow-y-auto transition-[filter] data-nested-dialog-open:brightness-75 sm:max-w-lg"
        finalFocus={finalFocus}
        // Spread only when needed: an undefined role would remove the dialog's.
        {...(destructive && { role: "alertdialog", initialFocus: cancelRef })}
      >
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        {/* The go-ahead button comes first, then Cancel: on the left on
            desktop and on top on phones, where shadcn's footer would reverse it. */}
        <DialogFooter className="sticky -bottom-4 flex-col bg-popover sm:flex-row">
          {/* The footer is outside the form, so the `form` attribute ties
              the button to it. */}
          <Button
            variant={btnVariant}
            type={formId ? "submit" : "button"}
            form={formId}
            onClick={
              formId
                ? undefined
                : () => {
                    onOpenChange(false);
                    onConfirm?.();
                  }
            }
            disabled={btnDisabled}
          >
            {confirmText}
          </Button>
          <DialogClose
            ref={cancelRef}
            render={<Button variant='outline'>{cancelText}</Button>}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
