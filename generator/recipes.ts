import type { Difficulty, ThemeId } from '../src/game/types.ts';

/** Uma receita: que factos pedir à Wikidata e como os transformar em pergunta. */
export interface Recipe {
  id: string;
  theme: ThemeId;
  /** Texto da pergunta; {x} é o nome do item. */
  ask: string;
  /** Padrão SPARQL. Tem de ligar ?i (item), ?v (valor) e ?n (popularidade). */
  where: string;
  /** Dificuldades por onde espalhar os factos, do mais ao menos conhecido. */
  levels: readonly Difficulty[];
  /** ?v é uma data: a resposta é o ano. */
  year?: boolean;
}

/** Quantas perguntas da mesma receita pode ter o jogo. Mais do que isto e o tema parece sempre igual. */
export const maxOf = (id: string): number => (['livro', 'quadro', 'filme'].includes(id) ? 15 : 8);

/** Se uma pergunta tem o texto desta receita. O id não chega: muitas foram reescritas à mão. */
export const madeBy = (recipe: Recipe, question: string): boolean => {
  const [start, end] = recipe.ask.split('{x}') as [string, string];
  return question.startsWith(start) && question.endsWith(end);
};

const ALL: readonly Difficulty[] = ['facil', 'media', 'dificil', 'expert'];

const popular = (min: number) => `?i wikibase:sitelinks ?n. FILTER(?n >= ${min})`;

export const RECIPES: readonly Recipe[] = [
  { id: 'capital', levels: ALL, theme: 'geografia', ask: '{x}: qual é a capital deste país?',
    where: `?i wdt:P31 wd:Q3624078; wdt:P36 ?v. ${popular(100)}` },
  { id: 'continente', levels: ['facil', 'media'], theme: 'geografia', ask: '{x}: em que continente fica este país?',
    where: `?i wdt:P31 wd:Q3624078; wdt:P30 ?v. ${popular(100)}` },
  { id: 'lingua-oficial', levels: ['facil', 'media', 'dificil'], theme: 'lingua', ask: '{x}: qual é a língua oficial deste país?',
    where: `?i wdt:P31 wd:Q3624078; wdt:P37 ?v. ${popular(100)}` },
  { id: 'batalha-ano', levels: ['media', 'dificil', 'expert'], theme: 'historia', ask: '{x}: em que ano aconteceu?', year: true,
    where: `?i wdt:P31 wd:Q178561; wdt:P585 ?v. ${popular(45)}` },
  { id: 'simbolo', levels: ALL, theme: 'ciencia', ask: 'Qual é o símbolo químico do elemento {x}?',
    where: `?i wdt:P31 wd:Q11344; wdt:P246 ?v. ${popular(60)}` },
  { id: 'lua', levels: ['dificil', 'expert'], theme: 'ciencia', ask: 'À volta de que planeta gira a lua {x}?',
    where: `VALUES ?v { wd:Q111 wd:Q319 wd:Q193 wd:Q324 wd:Q332 } ?i wdt:P397 ?v; wdt:P31/wdt:P279* wd:Q2537. ${popular(50)}` },
  { id: 'livro', levels: ALL, theme: 'lingua', ask: 'Quem escreveu «{x}»?',
    where: `?i wdt:P31 wd:Q7725634; wdt:P50 ?v. ${popular(65)}` },
  { id: 'quadro', levels: ALL, theme: 'arte', ask: 'Quem pintou «{x}»?',
    where: `?i wdt:P31 wd:Q3305213; wdt:P170 ?v. ${popular(18)}` },
  { id: 'banda', levels: ['facil', 'media', 'dificil'], theme: 'musica', ask: 'De que país é a banda {x}?',
    where: `?i wdt:P31 wd:Q215380; wdt:P495 ?v. ${popular(50)}` },
  { id: 'filme', levels: ALL, theme: 'cinema', ask: 'Quem realizou o filme «{x}»?',
    where: `?i wdt:P31 wd:Q11424; wdt:P57 ?v. ${popular(65)}` },
  { id: 'clube', levels: ['facil', 'media', 'dificil'], theme: 'desporto', ask: 'De que país é o clube de futebol {x}?',
    where: `?i wdt:P31 wd:Q476028; wdt:P17 ?v. ${popular(60)}` },
  { id: 'distrito', levels: ['media', 'dificil', 'expert'], theme: 'portugal', ask: 'A que distrito pertence o município de {x}?',
    where: `?i wdt:P31 wd:Q13217644; wdt:P131 ?v. ?v wdt:P31 wd:Q3032141. ${popular(20)}` },
  { id: 'linguagem', levels: ['expert'], theme: 'tecnologia', ask: 'Quem criou a linguagem de programação {x}?',
    where: `?i wdt:P31/wdt:P279* wd:Q9143; wdt:P287 ?v. ${popular(25)}` },
  { id: 'descobridor', levels: ['dificil', 'expert'], theme: 'tecnologia', ask: 'Quem descobriu o elemento químico {x}?',
    where: `?i wdt:P31 wd:Q11344; wdt:P61 ?v. ?v wdt:P31 wd:Q5. ${popular(60)}` },
];
