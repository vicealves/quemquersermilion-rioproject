import { LEVEL_PLAN, THEMES } from '../config';
import { pickQuestions, shuffleOptions } from './questions';
import type { Difficulty, Question, ThemeId } from './types';

/** O dia no relógio do jogador, contado desde 1970. Não depende do fuso nem da mudança da hora. */
export const dayOf = (date: Date): number => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;

/** De domingo a sábado. */
const BY_WEEKDAY: readonly Difficulty[] = ['expert', 'facil', 'facil', 'media', 'media', 'dificil', 'dificil'];
export const dailyDifficulty = (day: number): Difficulty => BY_WEEKDAY[(day + 4) % 7]!;

/** Muda à segunda-feira e percorre os temas todos. */
export function weekTheme(day: number): ThemeId {
  const ids = Object.keys(THEMES) as ThemeId[];
  return ids[Math.floor((day + 3) / 7) % ids.length]!;
}

/** Acaso que sai sempre igual para a mesma semente (mulberry32). */
function seeded(seed: number): () => number {
  let a = Math.imul(seed, 0x9e3779b1);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * As mesmas perguntas, pela mesma ordem, para quem tiver o mesmo banco de perguntas.
 * `live`: o banco com as correções da administração. Só mudam as perguntas corrigidas ou desligadas, e o resto do dia fica igual para todos.
 */
export function dailyQuestions(bank: readonly Question[], day: number, live = bank): Question[] {
  const byId = (a: Question, b: Question) => (a.id < b.id ? -1 : 1);
  const original = new Map(bank.map((q) => [q.id, q]));
  const now = new Map(live.map((q) => [q.id, q]));
  const picked = pickQuestions([...bank].sort(byId), dailyDifficulty(day), LEVEL_PLAN, seeded(day));
  const used = new Set(picked.map((q) => q.id));
  return picked.map((q, i) => {
    const current = now.get(q.id);
    if (current && current === original.get(q.id)) return q;
    const random = seeded(day * 100 + i);
    if (current) return shuffleOptions(current, random);
    const spare = live.filter((s) => s.difficulty === q.difficulty && s.level === q.level && !used.has(s.id)).sort(byId);
    const other = spare[Math.floor(random() * spare.length)];
    if (!other) return q;
    used.add(other.id);
    return shuffleOptions(other, random);
  });
}

export interface Daily {
  /** Dia da última tentativa. */
  last: number | null;
  correct: number;
  streak: number;
}

export const EMPTY_DAILY: Daily = { last: null, correct: 0, streak: 0 };
export const playedToday = (d: Daily, day: number): boolean => d.last === day;
/** Dias seguidos até hoje ou até ontem. Falhar um dia volta a zero. */
export const streakOf = (d: Daily, day: number): number => (d.last === day || d.last === day - 1 ? d.streak : 0);
/** A tentativa fica gasta ao começar. */
export const beginDaily = (d: Daily, day: number): Daily => ({ last: day, correct: 0, streak: streakOf(d, day) + 1 });

const KEY = 'quiz.daily.v1';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store => window.localStorage;

export function loadDaily(getStore: () => Store = browserStore): Daily {
  try {
    const raw = JSON.parse(getStore().getItem(KEY) ?? 'null') as Record<string, unknown> | null;
    const num = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);
    return num(raw?.last) ? { last: num(raw?.last), correct: Math.min(LEVEL_PLAN.length, num(raw?.correct)), streak: Math.max(1, num(raw?.streak)) } : EMPTY_DAILY;
  } catch {
    return EMPTY_DAILY;
  }
}

export function saveDaily(daily: Daily, getStore: () => Store = browserStore): boolean {
  try {
    getStore().setItem(KEY, JSON.stringify(daily));
    return true;
  } catch {
    return false;
  }
}
