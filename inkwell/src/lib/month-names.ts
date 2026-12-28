// January to December.
export const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Date(Date.UTC(2026, index)).toLocaleDateString("en-US", {
    month: "long",
    timeZone: "UTC",
  }),
);

// Those of up to five letters stay whole.
export const shortMonth = (name: string) => (name.length > 5 ? name.slice(0, 3) : name);
