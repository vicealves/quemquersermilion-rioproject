import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { DIFFICULTIES, THEMES } from '../src/config.ts';
import type { Difficulty, Level, Question, ThemeId } from '../src/game/types.ts';
import { check, explain, invent, polish } from './ai.ts';
import { draftsFrom } from './drafts.ts';
import { madeBy, maxOf, RECIPES, type Recipe } from './recipes.ts';
import { addDrafts, FILES, read } from './store.ts';
import { fetchFacts, type Fact } from './wikidata.ts';

const { values: args } = parseArgs({
  options: { tema: { type: 'string' }, quantos: { type: 'string', default: '5' }, ia: { type: 'boolean', default: false }, atualizar: { type: 'boolean', default: false } },
});
const perLevel = Number(args.quantos);
if (!Number.isInteger(perLevel) || perLevel < 1 || perLevel > 20) throw new Error('--quantos tem de ser um número de 1 a 20.');
if (args.tema && !Object.hasOwn(THEMES, args.tema)) throw new Error(`Tema desconhecido. Usa um destes: ${Object.keys(THEMES).join(', ')}`);
const themes = (args.tema ? [args.tema] : Object.keys(THEMES)) as ThemeId[];

if (existsSync('.env')) process.loadEnvFile('.env');

/** Guarda os factos em disco: a Wikidata é lenta e não muda de um dia para o outro. */
async function factsFor(recipe: Recipe): Promise<Fact[]> {
  const folder = fileURLToPath(new URL('./cache/', import.meta.url));
  const file = `${folder}${recipe.id}.json`;
  if (!args.atualizar && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as Fact[];
  const facts = await fetchFacts(recipe);
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, JSON.stringify(facts));
  return facts;
}

const seen = [...read(FILES.approved), ...read(FILES.drafts), ...read(FILES.rejected)];
const seenIds = new Set(seen.map((q) => q.id));

/** Quantas perguntas de cada receita já estão no jogo ou por rever. */
const used = new Map(RECIPES.map((r) => [r.id, [...read(FILES.approved), ...read(FILES.drafts)].filter((q) => madeBy(r, q.question)).length]));

/** Até `perLevel` por dificuldade e nível, alternando receitas e sem passar o limite de cada uma. */
function choose(recipes: readonly Recipe[], lists: Question[][]): Question[] {
  const picked: Question[] = [];
  const left = recipes.map((r) => maxOf(r.id) - (used.get(r.id) ?? 0));
  for (const difficulty of Object.keys(DIFFICULTIES) as Difficulty[])
    for (const level of [1, 2, 3] as Level[]) {
      const queues = lists.map((l) => l.filter((q) => q.difficulty === difficulty && q.level === level && !seenIds.has(q.id)));
      for (let n = 0; n < perLevel && queues.some((q, i) => q.length && left[i]! > 0); ) queues.forEach((queue, i) => { if (n < perLevel && queue.length && left[i]! > 0) { picked.push(queue.shift()!); left[i]!--; n++; } });
    }
  return picked;
}

/** A Wikidata aceita poucos pedidos ao mesmo tempo: no máximo três. */
async function fetchAll(recipes: readonly Recipe[]): Promise<Map<string, Fact[]>> {
  const found = new Map<string, Fact[]>();
  const queue = [...recipes];
  const worker = async () => {
    for (let recipe = queue.shift(); recipe; recipe = queue.shift()) {
      try {
        found.set(recipe.id, await factsFor(recipe));
      } catch (error) {
        console.error(`Busca «${recipe.id}» falhou: ${explain(error)}. Corre outra vez para tentar de novo.`);
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return found;
}
const facts = await fetchAll(RECIPES.filter((r) => themes.includes(r.theme)));

async function run(theme: ThemeId): Promise<void> {
  const recipes = RECIPES.filter((r) => r.theme === theme);
  const lists = recipes.map((recipe) => draftsFrom(recipe, facts.get(recipe.id) ?? []));
  let drafts = choose(recipes, lists);
  if (args.ia) {
    const better: Question[] = [];
    for (let i = 0; i < drafts.length; i += 15) better.push(...(await check(await polish(drafts.slice(i, i + 15)))));
    const avoid = seen.filter((q) => q.category === theme).map((q) => q.question);
    // A IA preenche as dificuldades que a Wikidata não cobre.
    for (const difficulty of Object.keys(DIFFICULTIES) as Difficulty[])
      if (!drafts.some((q) => q.difficulty === difficulty)) better.push(...(await check(await invent(theme, difficulty, perLevel, avoid))));
    drafts = better;
  }
  const { added, errors } = addDrafts(drafts);
  const hint = !recipes.length && !args.ia ? ' (tema sem receita da Wikidata: precisa de --ia)' : '';
  console.log(`${THEMES[theme].label}: ${added} rascunhos novos${hint}`);
  if (errors.length) console.log(`  ${errors.length} descartados por serem inválidos`);
}

for (const theme of themes) {
  try {
    await run(theme);
  } catch (error) {
    console.error(`${THEMES[theme].label}: ${explain(error)}`);
    process.exitCode = 1;
    if (args.ia) break; // Uma falha da IA repete-se em todos os temas.
  }
}
console.log(`Por rever: ${read(FILES.drafts).length}. Liga o jogo com «npm run dev» e abre /rever.html`);
