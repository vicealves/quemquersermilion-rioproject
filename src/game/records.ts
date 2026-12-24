export interface Records {
  bestScore: number;
  bestCorrect: number;
  played: number;
  won: number;
}

export const EMPTY_RECORDS: Records = { bestScore: 0, bestCorrect: 0, played: 0, won: 0 };
const KEY = 'quiz.records.v1';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store => window.localStorage;

/** Se não houver recorde, ou se a leitura falhar, começa do zero. */
export function loadRecords(getStore: () => Store = browserStore): Records {
  try {
    const raw: unknown = JSON.parse(getStore().getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return EMPTY_RECORDS;
    const read = (k: keyof Records) => {
      const v = (raw as Record<string, unknown>)[k];
      return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0;
    };
    return { bestScore: read('bestScore'), bestCorrect: read('bestCorrect'), played: read('played'), won: read('won') };
  } catch {
    return EMPTY_RECORDS;
  }
}

export function saveRecords(records: Records, getStore: () => Store = browserStore): boolean {
  try {
    getStore().setItem(KEY, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

export function addResult(r: Records, result: { score: number; correct: number; won: boolean }): Records {
  return {
    bestScore: Math.max(r.bestScore, result.score),
    bestCorrect: Math.max(r.bestCorrect, result.correct),
    played: r.played + 1,
    won: r.won + (result.won ? 1 : 0),
  };
}
