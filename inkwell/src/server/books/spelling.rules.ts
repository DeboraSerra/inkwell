// Of the spellings of one name, the one most used, then the shortest.
export function commonSpelling(names: readonly string[]) {
  const spellings = new Map<string, number>();
  for (const name of names) spellings.set(name, (spellings.get(name) ?? 0) + 1);
  const [[common]] = [...spellings].sort(([a, of], [b, other]) => other - of || a.length - b.length || a.localeCompare(b, "en"));
  return common;
}
