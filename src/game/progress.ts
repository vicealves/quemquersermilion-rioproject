import { LADDER, THEMES, themeNow } from '../config';
import { scoreFor } from './match';
import type { AllRecords } from './records';
import type { Profile } from './profile';
import type { Difficulty, Match, ThemeId } from './types';

/** «temas22» é a medalha de todos os temas. O nome ficou de quando eram 22 e está guardado nos dados dos jogadores. */
export type MedalId =
  | 'luz' | 'meio' | 'quase'
  | 'topo' | 'topo3' | 'sozinho' | 'dificil' | 'expert' | 'todas'
  | 'partidas10' | 'partidas50' | 'certas100' | 'certas1000'
  | 'temas10' | 'temas22' | 'mestre';

export interface Tally {
  seen: number;
  right: number;
}

export interface Progress {
  xp: number;
  /** Pontos fictícios somados em todas as partidas. O Competitivo tem pontos próprios. */
  points: number;
  /** Respostas certas em todas as partidas acabadas. */
  right: number;
  themes: Partial<Record<ThemeId, Tally>>;
  medals: readonly MedalId[];
  /** Peças que o jogador já usava antes de haver prémios. Ficam dele. */
  kept: readonly string[];
}

export const EMPTY_PROGRESS: Progress = { xp: 0, points: 0, right: 0, themes: {}, medals: [], kept: [] };
const KEY = 'quiz.progress.v1';

export const XP_RIGHT: Record<Difficulty, number> = { facil: 10, media: 15, dificil: 20, expert: 30 };
export const XP_WIN = 100;
export const MAX_LEVEL = 30;

/** Experiência total para chegar a um nível. */
export const xpFor = (level: number) => 25 * level * (level - 1);

export function levelOf(xp: number): number {
  let level = 1;
  while (level < MAX_LEVEL && xp >= xpFor(level + 1)) level++;
  return level;
}

const TITLES: readonly [number, string][] = [
  [30, 'Lenda do Estúdio'], [25, 'Campeão'], [20, 'Mestre do Palco'], [15, 'Estrela do Palco'],
  [10, 'Finalista'], [6, 'Semifinalista'], [3, 'Concorrente'], [1, 'Estreante'],
];
export const titleOf = (level: number) => TITLES.find(([from]) => level >= from)![1];

interface Facts {
  progress: Progress;
  records: AllRecords;
  /** Só existe no fim de uma partida. */
  match?: Match;
}

export interface Medal {
  id: MedalId;
  label: string;
  how: string;
  goal: number;
  value: (f: Facts) => number;
}

const sum = (r: AllRecords, k: 'played' | 'won') => Object.values(r).reduce((n, x) => n + x[k], 0);
const best = (r: AllRecords) => Math.max(...Object.values(r).map((x) => x.bestCorrect));
const themesSeen = (p: Progress) => Object.values(p.themes).filter((t) => t.seen > 0).length;

/** Pela ordem em que aparecem no perfil. */
export const MEDALS: readonly Medal[] = [
  { id: 'luz', label: 'Primeira luz', how: 'Acerta uma pergunta', goal: 1, value: ({ records }) => best(records) },
  { id: 'meio', label: 'Meio caminho', how: 'Acende 6 luzes numa partida', goal: 6, value: ({ records }) => best(records) },
  { id: 'quase', label: 'Foi por pouco', how: 'Falha na última pergunta', goal: 1,
    value: ({ records, match }) => (match?.phase === 'lost' && match.index === match.questions.length - 1) || Object.values(records).some((r) => r.won === 0 && r.bestCorrect === 11) ? 1 : 0 },
  { id: 'topo', label: 'Topo do palco', how: 'Vence uma partida', goal: 1, value: ({ records }) => sum(records, 'won') },
  { id: 'topo3', label: 'Casa cheia', how: 'Vence 3 partidas', goal: 3, value: ({ records }) => sum(records, 'won') },
  { id: 'sozinho', label: 'Sem rede', how: 'Vence sem usar ajudas', goal: 1, value: ({ match }) => (match?.phase === 'won' && !match.usedHelps.length ? 1 : 0) },
  { id: 'dificil', label: 'Osso duro', how: 'Vence no Difícil', goal: 1, value: ({ records }) => records.dificil.won },
  { id: 'expert', label: 'Cabeça de ouro', how: 'Vence no Expert', goal: 1, value: ({ records }) => records.expert.won },
  { id: 'todas', label: 'Volta completa', how: 'Vence nas 4 dificuldades', goal: 4, value: ({ records }) => Object.values(records).filter((r) => r.won).length },
  { id: 'partidas10', label: 'Da casa', how: 'Acaba 10 partidas', goal: 10, value: ({ records }) => sum(records, 'played') },
  { id: 'partidas50', label: 'Mobília do estúdio', how: 'Acaba 50 partidas', goal: 50, value: ({ records }) => sum(records, 'played') },
  { id: 'certas100', label: 'Cem certas', how: 'Acerta 100 perguntas', goal: 100, value: ({ progress }) => progress.right },
  { id: 'certas1000', label: 'Mil certas', how: 'Acerta 1000 perguntas', goal: 1000, value: ({ progress }) => progress.right },
  { id: 'temas10', label: 'Curioso', how: 'Responde a 10 temas', goal: 10, value: ({ progress }) => themesSeen(progress) },
  { id: 'temas22', label: 'Sabe de tudo', how: `Responde aos ${Object.keys(THEMES).length} temas`, goal: Object.keys(THEMES).length, value: ({ progress }) => themesSeen(progress) },
  { id: 'mestre', label: 'Especialista', how: 'Chega a 80% num tema, com 30 respostas', goal: 1,
    value: ({ progress }) => (Object.values(progress.themes).some((t) => t.seen >= 30 && t.right / t.seen >= 0.8) ? 1 : 0) },
];

export type Part = 'icon' | 'extra' | 'scene';
export interface Reward {
  part: Part;
  /** Posição em CHARACTERS, ACCESSORIES ou SCENES. */
  index: number;
  level?: number;
  medal?: MedalId;
  /** Condição curta, para caber por baixo da peça. */
  how: string;
}

const atLevel = (level: number, part: Part, index: number): Reward => ({ part, index, level, how: `Nível ${level}` });

/** O que não está aqui está sempre aberto. */
export const REWARDS: readonly Reward[] = [
  atLevel(2, 'extra', 4), atLevel(3, 'icon', 8), atLevel(4, 'extra', 8), atLevel(5, 'extra', 5), atLevel(7, 'scene', 1),
  atLevel(9, 'icon', 7), atLevel(12, 'extra', 9), atLevel(15, 'scene', 2), atLevel(20, 'icon', 10), atLevel(25, 'extra', 10),
  { part: 'extra', index: 7, medal: 'topo', how: 'Vence uma partida' },
  { part: 'extra', index: 11, medal: 'sozinho', how: 'Vence sem ajudas' },
  { part: 'scene', index: 3, medal: 'temas10', how: 'Responde a 10 temas' },
  { part: 'extra', index: 12, medal: 'temas22', how: `Responde aos ${Object.keys(THEMES).length} temas` },
  { part: 'scene', index: 4, medal: 'todas', how: 'Vence nos 4 modos' },
  { part: 'extra', index: 13, medal: 'expert', how: 'Vence no Expert' },
];

const keyOf = (part: Part, index: number) => `${part}:${index}`;
const earned = (p: Progress, r: Reward) => (r.level ? levelOf(p.xp) >= r.level : p.medals.includes(r.medal!));

/** A condição de uma peça ainda fechada, ou null se já se pode usar. */
export function lockOf(p: Progress, part: Part, index: number): Reward | null {
  const reward = REWARDS.find((r) => r.part === part && r.index === index);
  return !reward || earned(p, reward) || p.kept.includes(keyOf(part, index)) ? null : reward;
}

/** O próximo prémio: primeiro os de nível, depois os de medalha. */
export const nextReward = (p: Progress): Reward | null => REWARDS.find((r) => lockOf(p, r.part, r.index)) ?? null;

const withMedals = (facts: Facts): Progress => ({
  ...facts.progress,
  medals: MEDALS.filter((m) => facts.progress.medals.includes(m.id) || m.value(facts) >= m.goal).map((m) => m.id),
});

export interface Gains {
  xp: number;
  before: number;
  medals: Medal[];
  rewards: Reward[];
}

/** Só para partidas acabadas. `records` já com esta partida incluída. As certas do tema `double` valem a dobrar. */
export function addMatch(p: Progress, records: AllRecords, match: Match, double: ThemeId | null = null): { progress: Progress; gains: Gains } {
  if (!['won', 'lost', 'done'].includes(match.phase)) throw new Error('A partida ainda não acabou.');
  const themes = { ...p.themes };
  let xp = match.phase === 'won' ? XP_WIN : 0;
  match.questions.slice(0, match.index + 1).forEach((q, i) => {
    const right = match.results[i] === true;
    const t = themes[q.category] ?? { seen: 0, right: 0 };
    themes[q.category] = { seen: t.seen + 1, right: t.right + (right ? 1 : 0) };
    if (right) xp += XP_RIGHT[q.difficulty] * (q.category === double ? 2 : 1);
  });
  const progress = withMedals({ progress: { ...p, xp: p.xp + xp, points: p.points + (match.phase === 'done' ? 0 : scoreFor(match.correctCount, LADDER)), right: p.right + match.correctCount, themes }, records, match });
  return {
    progress,
    gains: {
      xp,
      before: p.xp,
      medals: MEDALS.filter((m) => progress.medals.includes(m.id) && !p.medals.includes(m.id)),
      rewards: REWARDS.filter((r) => lockOf(p, r.part, r.index) && !lockOf(progress, r.part, r.index)),
    },
  };
}

/** Quem já jogava antes de haver níveis recebe o que os recordes provam. Os temas não ficavam guardados. */
export function fromRecords(records: AllRecords, profile: Profile): Progress {
  let xp = 0;
  let right = 0;
  for (const [d, r] of Object.entries(records) as [Difficulty, AllRecords[Difficulty]][]) {
    const sure = Math.max(r.bestCorrect, r.won * 12);
    right += sure;
    xp += sure * XP_RIGHT[d] + r.won * XP_WIN;
  }
  const worn = profile.name ? [keyOf('icon', profile.icon), keyOf('extra', profile.extra)] : [];
  const kept = worn.filter((k) => REWARDS.some((r) => keyOf(r.part, r.index) === k));
  return withMedals({ progress: { ...EMPTY_PROGRESS, xp, right, kept }, records });
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store => window.localStorage;
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

/** null: ainda não há progresso guardado, ou não se consegue ler. */
export function loadProgress(getStore: () => Store = browserStore): Progress | null {
  try {
    const raw = JSON.parse(getStore().getItem(KEY) ?? 'null') as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const themes: Progress['themes'] = {};
    for (const [id, t] of Object.entries((raw.themes ?? {}) as Record<string, Partial<Tally> | null>)) {
      const theme = themeNow(id);
      const seen = count(t?.seen);
      if (!theme || !seen) continue;
      const before = themes[theme] ?? { seen: 0, right: 0 };
      themes[theme] = { seen: before.seen + seen, right: before.right + Math.min(count(t?.right), seen) };
    }
    const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
    return {
      xp: count(raw.xp),
      points: count(raw.points),
      right: count(raw.right),
      themes,
      medals: MEDALS.map((m) => m.id).filter((id) => list(raw.medals).includes(id)),
      kept: REWARDS.map((r) => keyOf(r.part, r.index)).filter((k) => list(raw.kept).includes(k)),
    };
  } catch {
    return null;
  }
}

export function saveProgress(progress: Progress, getStore: () => Store = browserStore): boolean {
  try {
    getStore().setItem(KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}
