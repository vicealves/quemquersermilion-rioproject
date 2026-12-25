import { DIFFICULTIES, THEMES } from '../config.ts';
import type { Difficulty, Level, Question, ThemeId } from './types.ts';

export class NotEnoughQuestionsError extends Error {}

/** Separa as perguntas válidas dos problemas encontrados. */
export function validateQuestions(input: readonly Question[]): { valid: Question[]; errors: string[] } {
  const seen = new Set<string>();
  const valid: Question[] = [];
  const errors: string[] = [];
  for (const q of input) {
    const problems: string[] = [];
    if (!q.id) problems.push('sem id');
    if (seen.has(q.id)) problems.push('id repetido');
    if (!q.question?.trim()) problems.push('sem enunciado');
    if (!Object.hasOwn(THEMES, q.category)) problems.push('tema inválido');
    if (!Object.hasOwn(DIFFICULTIES, q.difficulty)) problems.push('dificuldade inválida');
    if (![1, 2, 3].includes(q.level)) problems.push('nível inválido');
    if (q.options?.length !== 4 || q.options.some((o) => !o.trim())) problems.push('precisa de 4 opções');
    else if (new Set(q.options).size !== 4) problems.push('opções repetidas');
    if (!Number.isInteger(q.correctOptionIndex) || q.correctOptionIndex < 0 || q.correctOptionIndex > 3)
      problems.push('índice correto inválido');
    seen.add(q.id);
    if (problems.length) errors.push(`${q.id || '(sem id)'}: ${problems.join(', ')}`);
    else valid.push(q);
  }
  return { valid, errors };
}

/** Perguntas precisas por nível para abrir um tema: as da partida e uma de reserva para «Trocar». */
function needed(plan: readonly Level[]): Map<Level, number> {
  const need = new Map<Level, number>();
  for (const level of plan) need.set(level, (need.get(level) ?? 1) + 1);
  return need;
}

/** Quantas das perguntas necessárias já existem. O tema abre quando have === need. */
export function readiness(pool: readonly Question[], theme: ThemeId | null, difficulty: Difficulty, plan: readonly Level[]) {
  const mine = pool.filter((q) => q.difficulty === difficulty && (!theme || q.category === theme));
  let have = 0;
  let need = 0;
  for (const [level, n] of needed(plan)) {
    have += Math.min(n, mine.filter((q) => q.level === level).length);
    need += n;
  }
  return { have, need, ready: have === need };
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function shuffleOptions(q: Question, random: () => number): Question {
  const order = shuffle([0, 1, 2, 3], random);
  return {
    ...q,
    options: order.map((i) => q.options[i]!),
    correctOptionIndex: order.indexOf(q.correctOptionIndex),
  };
}

/**
 * Escolhe perguntas sem repetição, todas da mesma dificuldade, segundo o plano de níveis.
 * Usa sempre o tema menos visto (contando com `others`) e evita dois iguais seguidos.
 */
export function pickQuestions(
  pool: readonly Question[],
  difficulty: Difficulty,
  plan: readonly Level[],
  random: () => number = Math.random,
  others: readonly Question[] = [],
): Question[] {
  const shuffled = shuffle(pool.filter((q) => q.difficulty === difficulty), random);
  const seen = others.map((q) => q.category);
  let previous: string | undefined;
  return plan.map((level) => {
    const cost = (q: Question) => seen.filter((t) => t === q.category).length + (q.category === previous ? 0.5 : 0);
    const best = shuffled.filter((q) => q.level === level).sort((a, b) => cost(a) - cost(b))[0];
    if (!best) throw new NotEnoughQuestionsError(`Faltam perguntas no modo ${DIFFICULTIES[difficulty]}, nível ${level}.`);
    shuffled.splice(shuffled.indexOf(best), 1);
    seen.push(best.category);
    previous = best.category;
    return shuffleOptions(best, random);
  });
}
