import { useEffect, useRef } from "react";

// While there's something unsaved, the browser asks before a reload or closing the tab, and
// going back or forward (as a phone's back gesture does) stays and calls `ask`. What's on the
// page itself asks by its own means: here it's under a dialog.
export function useLeaveWarning(isUnsaved: boolean, ask: () => void) {
  const latest = useRef(ask);
  useEffect(() => {
    latest.current = ask;
  });

  useEffect(() => {
    if (!isUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    const stay = (event: NavigateEvent) => {
      if (event.navigationType !== "traverse" || !event.cancelable) return;
      event.preventDefault();
      latest.current();
    };
    // Missing in older browsers, where going back isn't asked about.
    const navigation: Navigation | undefined = globalThis.navigation;
    globalThis.addEventListener("beforeunload", warn);
    navigation?.addEventListener("navigate", stay);
    return () => {
      globalThis.removeEventListener("beforeunload", warn);
      navigation?.removeEventListener("navigate", stay);
    };
  }, [isUnsaved]);
}
