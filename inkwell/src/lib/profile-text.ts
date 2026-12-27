// "America/Sao_Paulo" as "America/Sao Paulo", which is also how it's searched.
export const timeZoneLabel = (zone: string) => zone.replaceAll("_", " ");

// A calendar date, held as UTC: "December 31, 1990".
export const birthDateText = (date: Date) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(date);
