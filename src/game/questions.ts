import type { Difficulty, Question } from './types';

const DIFFICULTIES: readonly unknown[] = ['facil', 'media', 'dificil'];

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
    if (!q.category?.trim()) problems.push('sem categoria');
    if (!DIFFICULTIES.includes(q.difficulty)) problems.push('dificuldade inválida');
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

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function shuffleOptions(q: Question, random: () => number): Question {
  const order = shuffle([0, 1, 2, 3], random);
  return {
    ...q,
    options: order.map((i) => q.options[i]!),
    correctOptionIndex: order.indexOf(q.correctOptionIndex),
  };
}

/** Escolhe perguntas sem repetição, segundo o plano de dificuldade. */
export function pickQuestions(
  pool: readonly Question[],
  plan: readonly Difficulty[],
  random: () => number = Math.random,
): Question[] {
  const shuffled = shuffle(pool, random);
  return plan.map((difficulty) => {
    const at = shuffled.findIndex((q) => q.difficulty === difficulty);
    if (at === -1) throw new NotEnoughQuestionsError(`Faltam perguntas de dificuldade "${difficulty}".`);
    return shuffleOptions(shuffled.splice(at, 1)[0]!, random);
  });
}
