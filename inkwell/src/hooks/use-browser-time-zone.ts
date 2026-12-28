import { useSyncExternalStore } from "react";

const never = () => () => {};
const read = () => Intl.DateTimeFormat().resolvedOptions().timeZone || null;

// The browser's timezone, or null while rendering on the server, whose own
// would be wrong.
export const useBrowserTimeZone = () => useSyncExternalStore(never, read, () => null);
