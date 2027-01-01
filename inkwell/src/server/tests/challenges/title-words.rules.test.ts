import { describe, expect, it } from "vitest";
import { hasColor, hasDeath, hasLove, hasNight, hasNumber, startsWithThe, titleLetter } from "@/server/challenges/title-words.rules";

describe("titleLetter", () => {
  it.each([
    ["Dune", "D"],
    ["the Hobbit", "H"],
    ["A Court of Thorns and Roses", "C"],
    ["An Ember in the Ashes", "E"],
    ["Anathem", "A"],
    ["Theo", "T"],
    ["A", "A"],
    ["Élan", "E"],
    ["“The Raven”", "R"],
    ["The 'Salem Witch", "S"],
    ["'Salem's Lot", "S"],
    ["1984", null],
    ["The 100", null],
    ["Война и мир", null],
    ["", null],
    // In Portuguese.
    ["O Amor nos Tempos do Cólera", "A"],
    ["Os Sete Maridos de Evelyn Hugo", "S"],
    ["As Crônicas de Nárnia", "C"],
    ["Um Teto Todo Seu", "T"],
    ["Uma Boa Garota", "B"],
    ["A três", "T"],
    ["Osmose", "O"],
    ["Umbanda", "U"],
    ["Asas", "A"],
    ["O", "O"],
    // Known, since no language is kept.
    ["As I Lay Dying", "I"],
  ])("%s counts for %s", (title, letter) => expect(titleLetter(title)).toBe(letter));
});

describe("hasNumber", () => {
  it.each([
    "1984", "Os 7 Maridos de Evelyn Hugo", "The Seven Husbands of Evelyn Hugo", "Fifty Shades of Grey", "The Forty Rules of Love", "Twenty Thousand Leagues", "Forty-Two", "Ninth House",
    "The Thirteenth Tale", "Seventeen", "The Twentieth Wife", "The Roaring Twenties", "Fourth Wing", "Twelfth Night", "A Hundred Summers", "The Eighth Life",
    "Os Sete Maridos de Evelyn Hugo", "Cem Anos de Solidão", "Os Três Mosqueteiros", "Duas Vidas", "Dezesseis Luas", "Quarenta Dias", "Mil Beijos", "O Milésimo Andar", "Quinhentos Dias",
    "Primeiro Amor", "A Terceira Vida", "O Sétimo Selo", "O Segundo Sexo", "Vinte Mil Léguas Submarinas", "Um Milhão de Finais Felizes",
  ])("finds one in %s", (title) => expect(hasNumber(title)).toBe(true));

  it.each(["Dune", "Someone Like You", "Often", "The Weight of Water", "Tentacle", "Dune (Book 2)", "Fourteeners", "Um Teto Todo Seu", "Uma Boa Garota", "O Quarto de Jack", "Segunda Chance", "Sexta-Feira", "Milagre", "Dezembro", "Setembro"])(
    "finds none in %s",
    (title) => expect(hasNumber(title)).toBe(false),
  );
});

describe("the words in a title", () => {
  it.each<[string, (title: string) => boolean, string[], string[]]>([
    ["a color", hasColor, ["Red, White & Royal Blue", "Chapeuzinho Vermelho", "Rosas Brancas", "O Tom Mais Gelado de Azul", "Os Olhos Azuis", "As Cinco Sementes de Laranja", "A Noiva Negra"], ["Redemption", "O Nome da Rosa", "Verdade", "Cinzas"]],
    ["love", hasLove, ["The Love Hypothesis", "O Amor nos Tempos do Cólera", "Corações Congelados", "CORACAO", "Um Beijo Selvagem", "Quando Princesas se Apaixonam", "A Amante"], ["Glove", "Amora", "Amargo", "Cloverfield"]],
    ["death", hasDeath, ["A Deadly Education", "Morte na Lua de Mel", "Escola dos Mortos", "Quem Matou Capitão Gancho?", "O Caso do Assassino das Páginas", "Razão para Matar"], ["Diet", "Amortecer", "Matemática"]],
    ["night", hasNight, ["Depois da Meia-Noite", "O Reino da Noite", "O Ressoar das Estrelas Perdidas", "Sonhos Escuros", "Escuridão"], ["Knight", "Verity (Night Edition)", "Aluna", "Luana"]],
    ["The", startsWithThe, ["The Martian", "O Alquimista", "Os Miseráveis", "As Regras"], ["Theo of Golden", "A Court of Thorns and Roses", "Um Verão", "Ossos", "Asas"]],
  ])("finds %s only as a whole word, in both languages", (_, finds, some, none) => {
    expect(some.filter((title) => !finds(title))).toEqual([]);
    expect(none.filter(finds)).toEqual([]);
  });
});
