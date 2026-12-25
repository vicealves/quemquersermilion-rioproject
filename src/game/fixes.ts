import { themeNow } from '../config.ts';
import { validateQuestions } from './questions.ts';
import type { Question } from './types.ts';

/** O que o administrador pode corrigir sem publicar o jogo. */
export type Edit = Pick<Question, 'question' | 'options' | 'correctOptionIndex' | 'explanation' | 'category' | 'difficulty' | 'level'>;
/** Por id da pergunta. null: desligada. */
export type Fixes = Record<string, Edit | null>;

/** As correções vêm da internet: o que não tiver a forma certa é ignorado. */
export function parseFixes(text: string): Fixes {
  try {
    const raw = JSON.parse(text) as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).map(([id, fix]) => [id, renamed(fix)]).filter(([, fix]) => fix === null || isEdit(fix)));
  } catch {
    return {};
  }
}

/** Uma correção feita antes de se juntarem temas passa para o tema de hoje. */
const renamed = (fix: unknown): unknown => {
  const theme = themeNow((fix as Partial<Edit> | null)?.category);
  return theme ? { ...(fix as Edit), category: theme } : fix;
};

function isEdit(value: unknown): value is Edit {
  const e = value as Record<string, unknown> | undefined;
  return typeof e === 'object' && typeof e.question === 'string' && Array.isArray(e.options) && e.options.every((o) => typeof o === 'string')
    && (e.explanation === undefined || typeof e.explanation === 'string')
    && validateQuestions([{ ...(e as unknown as Edit), id: 'x' }]).errors.length === 0;
}

const FIELDS = ['question', 'options', 'correctOptionIndex', 'explanation', 'category', 'difficulty', 'level'] as const;
export const editOf = (q: Edit): Edit => Object.fromEntries(FIELDS.filter((k) => q[k] !== undefined).map((k) => [k, q[k]])) as unknown as Edit;

const fixed = (q: Question, edit: Edit): Question => ({ id: q.id, ...editOf(edit), ...(q.source !== undefined && { source: q.source }) });

/** Uma pergunta sem correção fica com o mesmo objeto. */
export const applyFixes = (bank: readonly Question[], fixes: Fixes): Question[] =>
  bank.flatMap((q) => {
    const fix = Object.hasOwn(fixes, q.id) ? fixes[q.id] : undefined;
    return fix === null ? [] : fix ? [fixed(q, fix)] : [q];
  });

/** Tira as correções que o jogo publicado já tem. */
export function pruneFixes(bank: readonly Question[], fixes: Fixes): Fixes {
  const byId = new Map(bank.map((q) => [q.id, q]));
  return Object.fromEntries(Object.entries(fixes).filter(([id, fix]) => {
    const q = byId.get(id);
    return q && (fix === null || JSON.stringify(editOf(fix)) !== JSON.stringify(editOf(q)));
  }));
}

const KEY = 'quiz.fixes.v1';
/** De quanto em quanto tempo se procuram correções novas. */
const FRESH_MS = 60 * 60_000;
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store => window.localStorage;

export function loadFixes(getStore: () => Store = browserStore): { text: string; at: number } {
  try {
    const raw = JSON.parse(getStore().getItem(KEY) ?? 'null') as { text?: unknown; at?: unknown } | null;
    return { text: typeof raw?.text === 'string' ? raw.text : '{}', at: typeof raw?.at === 'number' ? raw.at : 0 };
  } catch {
    return { text: '{}', at: 0 };
  }
}

export function saveFixes(text: string, at: number, getStore: () => Store = browserStore): void {
  try {
    getStore().setItem(KEY, JSON.stringify({ text, at }));
  } catch {
    // Sem armazenamento, valem até fechar o jogo.
  }
}

export const fixesAreOld = (at: number, now: number): boolean => now - at > FRESH_MS || at > now;
