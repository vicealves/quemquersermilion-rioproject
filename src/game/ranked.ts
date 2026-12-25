import { DIFFICULTIES, LEVEL_PLAN } from '../config';
import { createMatch } from './match';
import { pickQuestions } from './questions';
import type { Difficulty, Level, Match, Question } from './types';

/** Modo Competitivo: pontos do tipo Elo, em que cada pergunta faz de adversário. */
export interface Ranked {
  points: number;
  best: number;
  /** Partidas começadas. */
  played: number;
  /** Valor da pergunta que está no ecrã. Se o jogo fechar assim, conta como errada. */
  open: number | null;
}

export const START_POINTS = 1100;
export const MIN_POINTS = 600;
/** Nas primeiras partidas os pontos mexem-se a dobrar, para encontrar o nível do jogador. */
export const FAST_MATCHES = 5;
export const EMPTY_RANKED: Ranked = { points: START_POINTS, best: START_POINTS, played: 0, open: null };

const LOWEST = 800;
const STEP = 120;
/** Quanto a pergunta fica abaixo do jogador: dá cerca de 6 certas em cada 10. */
const EASE = 70;
const MODES = Object.keys(DIFFICULTIES) as Difficulty[];
const RUNGS: readonly { difficulty: Difficulty; level: Level }[] = MODES.flatMap((difficulty) => ([1, 2, 3] as const).map((level) => ({ difficulty, level })));

/** Quanto vale uma pergunta, de 800 a 2120. */
export const valueOf = (q: Pick<Question, 'difficulty' | 'level'>): number =>
  LOWEST + STEP * (MODES.indexOf(q.difficulty) * 3 + q.level - 1);

export const rungFor = (points: number) =>
  RUNGS[Math.min(RUNGS.length - 1, Math.max(0, Math.round((points - EASE - LOWEST) / STEP)))]!;

/** O que se ganha e o que se perde numa pergunta. Acertar com ajuda vale metade. */
export function stakes({ points, played }: Ranked, value: number, helped: boolean): { win: number; loss: number } {
  const k = played <= FAST_MATCHES ? 32 : 16;
  const expected = 1 / (1 + 10 ** ((value - points) / 400));
  return {
    win: Math.max(1, Math.round(k * (1 - expected) * (helped ? 0.5 : 1))),
    loss: Math.min(points - MIN_POINTS, Math.max(1, Math.round(k * expected))),
  };
}

export function settle(r: Ranked, value: number, right: boolean, helped = false): Ranked {
  const { win, loss } = stakes(r, value, helped);
  const points = r.points + (right ? win : -loss);
  return { ...r, points, best: Math.max(r.best, points), open: null };
}

/** Pergunta deixada a meio: conta como errada. */
export const settleOpen = (r: Ranked): Ranked => (r.open === null ? r : settle(r, r.open, false));

/** Uma pergunta ao nível dos pontos, sem repetir as que já saíram. */
export function rankedQuestion(pool: readonly Question[], points: number, asked: readonly Question[], random: () => number = Math.random): Question {
  const { difficulty, level } = rungFor(points);
  const ids = new Set(asked.map((q) => q.id));
  const last = asked.at(-1)?.category;
  const fresh = pool.filter((q) => !ids.has(q.id));
  const varied = fresh.filter((q) => q.category !== last);
  return pickQuestions(varied.some((q) => q.difficulty === difficulty && q.level === level) ? varied : fresh, difficulty, [level], random, asked)[0]!;
}

/** As 12 perguntas ficam marcadas, mas cada uma é trocada por `aimQuestion` quando chega a sua vez. */
export const rankedMatch = (pool: readonly Question[], points: number, random: () => number = Math.random): Match =>
  aimQuestion(createMatch(pickQuestions(pool, rungFor(points).difficulty, LEVEL_PLAN, random), true), pool, points, [], random);

/** Põe na vez atual uma pergunta ao nível dos pontos. `dropped`: as que o jogador trocou. */
export function aimQuestion(match: Match, pool: readonly Question[], points: number, dropped: readonly Question[] = [], random: () => number = Math.random): Match {
  const asked = [...dropped, ...match.questions.slice(0, match.index)];
  return { ...match, questions: match.questions.with(match.index, rankedQuestion(pool, points, asked, random)) };
}

const LEAGUES: readonly [number, string][] = [[1900, 'Cartaz'], [1600, 'Holofote'], [1300, 'Palco'], [1000, 'Plateia'], [0, 'Bancada']];
export const leagueOf = (points: number): string => LEAGUES.find(([from]) => points >= from)![1];
/** A liga seguinte e os pontos que faltam, ou null no topo. */
export function nextLeague(points: number): { name: string; missing: number } | null {
  const next = LEAGUES.findLast(([from]) => from > points);
  return next ? { name: next[1], missing: next[0] - points } : null;
}

const KEY = 'quiz.ranked.v1';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store => window.localStorage;

export function loadRanked(getStore: () => Store = browserStore): Ranked {
  try {
    const raw = JSON.parse(getStore().getItem(KEY) ?? 'null') as Record<string, unknown> | null;
    const num = (v: unknown, min: number, other: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min ? Math.round(v) : other);
    const points = num(raw?.points, MIN_POINTS, START_POINTS);
    return { points, best: Math.max(points, num(raw?.best, MIN_POINTS, points)), played: num(raw?.played, 0, 0), open: num(raw?.open, LOWEST, 0) || null };
  } catch {
    return EMPTY_RANKED;
  }
}

export function saveRanked(ranked: Ranked, getStore: () => Store = browserStore): boolean {
  try {
    getStore().setItem(KEY, JSON.stringify(ranked));
    return true;
  } catch {
    return false;
  }
}
