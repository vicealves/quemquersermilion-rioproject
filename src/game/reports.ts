/** Porque é que um jogador assinala uma pergunta. As chaves estão também no firestore.rules. */
export const REASONS = {
  errada: 'A resposta está errada',
  duas: 'Há mais do que uma resposta certa',
  confusa: 'Está confusa ou mal escrita',
  antiga: 'Está desatualizada',
} as const;
export type Reason = keyof typeof REASONS;

const KEY = 'quiz.reports.v1';

export function reported(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    return Array.isArray(raw) ? raw.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** Cada jogador assinala uma pergunta uma vez. */
export function rememberReport(id: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...reported(), id].slice(-300)));
  } catch {
    // Sem armazenamento, pode voltar a assinalar.
  }
}
