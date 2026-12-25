import { loadDaily, saveDaily, type Daily } from './calendar';
import { EMPTY_PROFILE, loadProfile, saveProfile, type Profile } from './profile';
import { EMPTY_PROGRESS, loadProgress, MEDALS, saveProgress, type Progress } from './progress';
import { loadRanked, saveRanked, type Ranked } from './ranked';
import { loadRecords, saveRecords, type AllRecords } from './records';
import type { Difficulty, ThemeId } from './types';

/** Tudo o que se guarda de um jogador. */
export interface Game {
  profile: Profile;
  records: AllRecords;
  progress: Progress;
  ranked: Ranked;
  daily: Daily;
}

/** A parte solta do documento, pronta para uma tabela de jogadores. */
export interface Summary {
  username: string;
  avatar: { icon: number; color: number; extra: number; scene: number };
  bestScore: number;
  totalPoints: number;
  gamesPlayed: number;
  rankedPoints: number;
}

const total = (r: AllRecords, k: 'played' | 'bestScore') => Object.values(r).reduce((n, x) => n + x[k], 0);

/** Pontos somados em todas as partidas. Quem jogava antes de se somarem tem, pelo menos, os recordes. */
export const totalPoints = ({ progress, records }: Pick<Game, 'progress' | 'records'>) => Math.max(progress.points, total(records, 'bestScore'));

export const summaryOf = (g: Game): Summary => ({
  username: g.profile.name,
  avatar: { icon: g.profile.icon, color: g.profile.color, extra: g.profile.extra, scene: g.profile.scene },
  bestScore: Math.max(...Object.values(g.records).map((r) => r.bestScore)),
  totalPoints: totalPoints(g),
  gamesPlayed: total(g.records, 'played') + g.ranked.played,
  rankedPoints: g.ranked.points,
});

/** O jogo num texto só, com o mesmo formato do dispositivo: quem lê é a mesma verificação de sempre. */
export function pack(g: Game): string {
  const box: Record<string, string> = {};
  const store = () => ({ getItem: () => null, setItem: (k: string, v: string) => void (box[k] = v) });
  saveProfile(g.profile, store);
  saveRecords(g.records, store);
  saveProgress(g.progress, store);
  saveRanked(g.ranked, store);
  saveDaily(g.daily, store);
  return JSON.stringify(box);
}

/** null se o texto estiver estragado. */
export function unpack(text: string): Game | null {
  try {
    const box = JSON.parse(text) as Record<string, unknown> | null;
    if (!box || typeof box !== 'object') return null;
    const store = () => ({ getItem: (k: string) => (typeof box[k] === 'string' ? box[k] : null), setItem: () => {} });
    return { profile: loadProfile(store), records: loadRecords(store), progress: loadProgress(store) ?? EMPTY_PROGRESS, ranked: loadRanked(store), daily: loadDaily(store) };
  } catch {
    return null;
  }
}

/** Fica com o maior valor de cada campo: nunca soma, para não contar a mesma partida duas vezes. */
const highest = <T extends object>(a: T, b: T): T =>
  Object.fromEntries(Object.entries(a).map(([k, v]) => [k, Math.max(v as number, (b as Record<string, number>)[k]!)])) as T;

/**
 * Junta o que está no dispositivo com o que está na conta.
 * `mine`: o dispositivo já era desta conta e tem partidas por enviar. Se não, era de quem jogou sem conta.
 */
export function merge(local: Game, remote: Game, mine: boolean): Game {
  const themes: Progress['themes'] = { ...remote.progress.themes };
  for (const [id, t] of Object.entries(local.progress.themes) as [ThemeId, { seen: number; right: number }][]) themes[id] = themes[id] ? highest(t, themes[id]) : t;
  const { medals, kept } = remote.progress;
  const [older, newer] = (local.daily.last ?? 0) >= (remote.daily.last ?? 0) ? [remote.daily, local.daily] : [local.daily, remote.daily];
  return {
    profile: remote.profile.name && !(mine && local.profile.name) ? remote.profile : local.profile.name ? local.profile : EMPTY_PROFILE,
    records: Object.fromEntries((Object.keys(local.records) as Difficulty[]).map((d) => [d, highest(local.records[d], remote.records[d])])) as AllRecords,
    progress: {
      xp: Math.max(local.progress.xp, remote.progress.xp),
      points: Math.max(local.progress.points, remote.progress.points),
      right: Math.max(local.progress.right, remote.progress.right),
      themes,
      medals: MEDALS.map((m) => m.id).filter((id) => medals.includes(id) || local.progress.medals.includes(id)),
      kept: [...new Set([...kept, ...local.progress.kept])],
    },
    ranked: (mine ? local.ranked.played >= remote.ranked.played : !remote.ranked.played) ? local.ranked : remote.ranked,
    daily: older.last === newer.last ? { ...newer, correct: Math.max(older.correct, newer.correct), streak: Math.max(older.streak, newer.streak) } : newer,
  };
}
