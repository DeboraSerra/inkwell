// The languages an edition can be in (F8): a two-letter code, its name, and the three-letter
// codes Open Library uses for it.
const LANGUAGES = [
  ["ar", "Arabic", "ara"],
  ["bg", "Bulgarian", "bul"],
  ["ca", "Catalan", "cat"],
  ["cs", "Czech", "cze", "ces"],
  ["da", "Danish", "dan"],
  ["de", "German", "ger", "deu"],
  ["el", "Greek", "gre", "ell"],
  ["en", "English", "eng"],
  ["es", "Spanish", "spa"],
  ["et", "Estonian", "est"],
  ["fi", "Finnish", "fin"],
  ["fr", "French", "fre", "fra"],
  ["gl", "Galician", "glg"],
  ["he", "Hebrew", "heb"],
  ["hi", "Hindi", "hin"],
  ["hr", "Croatian", "hrv", "scr"],
  ["hu", "Hungarian", "hun"],
  ["id", "Indonesian", "ind"],
  ["it", "Italian", "ita"],
  ["ja", "Japanese", "jpn"],
  ["ko", "Korean", "kor"],
  ["la", "Latin", "lat"],
  ["lt", "Lithuanian", "lit"],
  ["lv", "Latvian", "lav"],
  ["nl", "Dutch", "dut", "nld"],
  ["no", "Norwegian", "nor", "nob", "nno", "nb", "nn"],
  ["pl", "Polish", "pol"],
  ["pt", "Portuguese", "por"],
  ["ro", "Romanian", "rum", "ron"],
  ["ru", "Russian", "rus"],
  ["sk", "Slovak", "slo", "slk"],
  ["sl", "Slovenian", "slv"],
  ["sr", "Serbian", "srp", "scc"],
  ["sv", "Swedish", "swe"],
  ["th", "Thai", "tha"],
  ["tr", "Turkish", "tur"],
  ["uk", "Ukrainian", "ukr"],
  ["vi", "Vietnamese", "vie"],
  ["zh", "Chinese", "chi", "zho"],
] as const;

export const LANGUAGE_NAMES: ReadonlyMap<string, string> = new Map(
  LANGUAGES.map(([code, name]) => [code, name]),
);

const CODES = new Map<string, string>(
  LANGUAGES.flatMap(([code, _name, ...others]) =>
    [code, ...others].map((other) => [other, code] as const),
  ),
);

// A provider's language ("pt-BR", "por") as one of ours; undefined for any other value.
export function cleanLanguage(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 20) return undefined;
  return CODES.get(value.toLowerCase().split(/[-_]/)[0]);
}
