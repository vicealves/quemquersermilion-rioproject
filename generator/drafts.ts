import { shuffle } from '../src/game/questions.ts';
import type { Difficulty, Level, Question } from '../src/game/types.ts';
import type { Recipe } from './recipes.ts';
import { normal } from './store.ts';
import type { Fact } from './wikidata.ts';

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Respostas que não servem: sem autor certo, ou já escritas na pergunta. */
function usable(f: Fact): boolean {
  const [item, value] = [normal(f.item), normal(f.value)];
  if (/^(varios|anonimo|desconhecid|autor|lingua )/.test(value) || !item || !value) return false;
  if (/https?:|genid/i.test(f.value)) return false; // Autor desconhecido na Wikidata.
  if (/^-|^0/.test(f.value)) return false; // Anos antes de Cristo.
  return !item.includes(value) && !value.includes(item) && f.item.length <= 60;
}

function wrongYears(year: number): string[] {
  const gap = year < 1500 ? 40 : year < 1850 ? 20 : 8;
  const near = Array.from({ length: gap * 2 + 1 }, (_, i) => year - gap + i).filter((y) => y > 0 && y <= 2020 && Math.abs(y - year) > 1);
  return shuffle(near).slice(0, 3).map(String);
}

/** Erradas de itens com fama parecida, para não se notarem. */
function wrongValues(facts: readonly Fact[], at: number): string[] {
  const right = normal(facts[at]!.value);
  const near = facts
    .map((f, i) => ({ value: f.value, far: Math.abs(i - at) }))
    .sort((a, b) => a.far - b.far)
    .filter((f, i, all) => normal(f.value) !== right && all.findIndex((o) => normal(o.value) === normal(f.value)) === i);
  return shuffle(near.slice(0, 8)).slice(0, 3).map((f) => f.value);
}

/** Quanto menos conhecido o item na Wikidata, mais difícil a pergunta. */
export function draftsFrom(recipe: Recipe, all: readonly Fact[]): Question[] {
  const facts = all.filter(usable);
  const buckets = recipe.levels.length * 3;
  return facts.map((fact, i) => {
    const bucket = Math.floor((i / facts.length) * buckets);
    const wrong = recipe.year ? wrongYears(Number(fact.value)) : wrongValues(facts, i);
    return {
      id: `wd-${recipe.id}-${fact.id}`,
      question: recipe.ask.replace('{x}', () => fact.item),
      options: recipe.id === 'simbolo' ? [fact.value, ...wrong] : [fact.value, ...wrong].map(capital),
      correctOptionIndex: 0,
      category: recipe.theme,
      difficulty: recipe.levels[Math.floor(bucket / 3)] as Difficulty,
      level: ((bucket % 3) + 1) as Level,
      source: `wikidata:${recipe.id}:${fact.id}`,
    };
  });
}
