import type { Difficulty, Level, Question, ThemeId } from '../../game/types';

/** [id, enunciado, resposta certa, três erradas, explicação opcional] */
type Row = [id: string, question: string, right: string, wrong: [string, string, string], explanation?: string];

/**
 * Dentro de cada dificuldade, ordenar da mais fácil para a mais difícil: a posição dá o nível (1 a 3).
 * A certa fica primeiro aqui; a ordem é baralhada em cada partida.
 */
export function theme(category: ThemeId, levels: Record<Difficulty, Row[]>): Question[] {
  return (Object.entries(levels) as [Difficulty, Row[]][]).flatMap(([difficulty, rows]) =>
    rows.map(([id, question, right, wrong, explanation], i) => ({
      id, question, category, difficulty,
      level: (Math.floor((i * 3) / rows.length) + 1) as Level,
      options: [right, ...wrong],
      correctOptionIndex: 0,
      ...(explanation && { explanation }),
    })),
  );
}
