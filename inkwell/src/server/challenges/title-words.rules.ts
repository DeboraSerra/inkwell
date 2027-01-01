// What the challenges read from a title, in English and Portuguese (F31). Pure functions
// with no I/O. Only for the challenges: the dedupe key and the search have their own rules.
import { mainTitle } from "@/server/books/dedupe";

// Without accents, so "coração" and "coracao" are the same.
const plain = (text: string) => text.normalize("NFKD").replaceAll(/\p{M}/gu, "").toLowerCase();

export const titleWords = (title: string) => plain(mainTitle(title)).match(/[\p{L}\p{N}'’]+/gu) ?? [];

const hasWord = (...patterns: string[]) => {
  const whole = new RegExp(`^(?:${patterns.join("|")})$`);
  return (title: string) => titleWords(title).some((word) => whole.test(word));
};

// Numbers are put together from a few parts, so these are all of them: "forty-two" is two
// words. Left out, as they're other words more often: "um" and "uma" (a), "quarto" (room),
// and "segunda", "quarta", "quinta" and "sexta" (days).
const hasNumberWord = hasWord(
  "zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve",
  "(?:thir|four|fif|six|seven|eigh|nine)teen(?:th)?",
  "(?:twen|thir|for|fif|six|seven|eigh|nine)t(?:y|ies|ieth)",
  "(?:hundred|thousand|million|billion)(?:s|th)?",
  "first|second|third|(?:four|fif|six|seven|eigh|nin|ten|eleven|twelf)th",
  "dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze",
  "dez[ae]sseis|dez[ae]ssete|dezoito|dez[ae]nove",
  "vinte|trinta|(?:quar|cinqu|sess|set|oit|nov)enta",
  "cem|cento|(?:duz|trez)ent[oa]s|(?:quatroc|quinh|seisc|setec|oitoc|novec)ent[oa]s",
  "mil|milhar|milhares|(?:mi|bi)lhao|(?:mi|bi)lhoes",
  "(?:primeir|terceir|setim|oitav|non|decim|vigesim|trigesim|centesim|milesim)[oa]s?|segundos?|quintos?|sextos?",
);

export const hasNumber = (title: string) => /\p{N}/u.test(mainTitle(title)) || hasNumberWord(title);

// Not "rosa", also the flower and a name.
export const hasColor = hasWord(
  "black|white|red|blue|green|yellow|gold|golden|silver|pink|purple|orange|brown|gray|grey|scarlet|crimson|violet",
  "(?:pret|negr|branc|vermelh|amarel|dourad|pratead|rox|castanh|cinzent)[oa]s?",
  "azul|azuis|verdes?|ouro|prata|laranjas?|marrom|marrons|cinza|escarlates?|carmesim|violetas?",
);

export const hasLove = hasWord(
  "love|loves|loved|lover|lovers|heart|hearts|kiss",
  "amor|amores|amar|amo|ama|amad[oa]s?|amantes?|apaixon[a-z]+|coracao|coracoes|beij(?:os?|ar|ad[oa]s?)",
);

export const hasDeath = hasWord(
  "death|deaths|dead|deadly|die|dies|dying|murder|murders|kill|killer|killing",
  "mortes?|mort[oa]s?|mortal|mortais|morrer|morrem?|morreu|matar|matou|assassin[oa]s?|assassinatos?",
);

export const hasNight = hasWord(
  "night|nights|midnight|dark|darkness|moon|moonlight|star|stars|starlight",
  "noites?|escur[oa]s?|escuridao|trevas|luas?|luar|estrelas?",
);

// "A" isn't here, since it can't be told from the English one.
export const startsWithThe = (title: string) => /^(?:the|os?|as)\s/i.test(mainTitle(title));

// The letter a title counts for: its first, without accents, skipping an article in either
// language. No book's language is kept, so "As I Lay Dying" counts for I. Null for one
// starting with a number, or with a letter that isn't A to Z.
export function titleLetter(title: string): string | null {
  const first = plain(title)
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .replace(/^(?:the|an?|os?|as|uma?)\s+(?=\S)/, "")
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .charAt(0);
  return /^[a-z]$/.test(first) ? first.toUpperCase() : null;
}
