import { DIFFICULTIES } from '../config';
import type { Difficulty } from './types';

export interface Records {
  bestScore: number;
  bestCorrect: number;
  played: number;
  won: number;
}

export type AllRecords = Record<Difficulty, Records>;

export const EMPTY_RECORDS: Records = { bestScore: 0, bestCorrect: 0, played: 0, won: 0 };
const KEY = 'quiz.records.v2';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store => window.localStorage;

function clean(raw: unknown): Records {
  const read = (k: keyof Records) => {
    const v = (raw as Record<string, unknown> | null | undefined)?.[k];
    return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0;
  };
  return { bestScore: read('bestScore'), bestCorrect: read('bestCorrect'), played: read('played'), won: read('won') };
}

/** Um recorde por dificuldade. Se a leitura falhar, começa do zero. */
export function loadRecords(getStore: () => Store = browserStore): AllRecords {
  let raw: Record<string, unknown> | null = null;
  try {
    raw = JSON.parse(getStore().getItem(KEY) ?? 'null');
  } catch {
    // Sem recorde legível: o jogo continua.
  }
  return Object.fromEntries(Object.keys(DIFFICULTIES).map((d) => [d, clean(raw?.[d])])) as AllRecords;
}

export function saveRecords(records: AllRecords, getStore: () => Store = browserStore): boolean {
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
