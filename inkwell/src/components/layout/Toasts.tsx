"use client";

import {
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  toast,
  useToastManager,
} from "@/components/ui/toast";
import { OctagonXIcon } from "lucide-react";

// shadcn's Toaster, but with a name for screen readers: most toasts are only a
// description, and theirs would be dialogs without one.
const ToastList = () => {
  const { toasts } = useToastManager();
  return toasts.map((one) => (
    <Toast key={one.id} toast={one} aria-label={one.title ? undefined : "Notification"}>
      <ToastContent>
        {one.type === "error" && <OctagonXIcon aria-hidden className='size-4 shrink-0 text-destructive' />}
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
          <ToastTitle />
          <ToastDescription />
        </div>
        <ToastAction />
        <ToastClose />
      </ToastContent>
    </Toast>
  ));
};

export const Toasts = () => (
  <ToastProvider toastManager={toast}>
    <ToastPortal>
      <ToastViewport>
        <ToastList />
      </ToastViewport>
    </ToastPortal>
  </ToastProvider>
);
