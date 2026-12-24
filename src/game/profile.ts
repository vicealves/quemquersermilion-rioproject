import { THEMES } from '../config';
import type { ThemeId } from './types';

/** Guardado só no dispositivo. Não pedir email, idade ou outros dados pessoais. */
export interface Profile {
  name: string;
  icon: number;
  color: number;
  favourite: ThemeId | null;
}

/** Desenhos em viewBox 40x40, por cima do círculo de cor. A classe «f» é preenchida. */
export const ICONS: readonly { label: string; art: string }[] = [
  { label: 'Sorriso', art: '<circle cx="14" cy="17" r="2.6" class="f"/><circle cx="26" cy="17" r="2.6" class="f"/><path d="M13 25q7 6 14 0"/>' },
  { label: 'Óculos de sol', art: '<path d="M8 15h24l-2 7h-7l-3-5-3 5h-7z" class="f"/><path d="M14 28q6 3 12-1"/>' },
  { label: 'Gato', art: '<path d="M11 28V11l6 5h6l6-5v17q-9 6-18 0z"/><circle cx="16" cy="21" r="1.8" class="f"/><circle cx="24" cy="21" r="1.8" class="f"/><path d="M18 26l2 1.5 2-1.5"/>' },
  { label: 'Robô', art: '<rect x="11" y="14" width="18" height="15" rx="3"/><path d="M20 14V9M16 25h8"/><circle cx="16" cy="20" r="1.8" class="f"/><circle cx="24" cy="20" r="1.8" class="f"/>' },
  { label: 'Fantasma', art: '<path d="M12 30V18a8 8 0 0 1 16 0v12l-4-3-4 3-4-3z"/><circle cx="17" cy="18" r="1.8" class="f"/><circle cx="23" cy="18" r="1.8" class="f"/>' },
  { label: 'Coroa', art: '<path d="M10 28V14l6 6 4-9 4 9 6-6v14z"/>' },
  { label: 'Estrela', art: '<path d="M20 9l3.4 7 7.6 1-5.6 5.3 1.4 7.7-6.8-3.7-6.8 3.7 1.4-7.7-5.6-5.3 7.6-1z"/>' },
  { label: 'Raio', art: '<path d="M22 8L12 22h7l-2 10 11-15h-7z"/>' },
  { label: 'Foguetão', art: '<path d="M20 8q7 6 5 17H15Q13 14 20 8zM15 20l-4 6h4M25 20l4 6h-4M20 28v4"/><circle cx="20" cy="17" r="2" class="f"/>' },
  { label: 'Coração', art: '<path d="M20 31Q8 22 10 15q3-6 10 0 7-6 10 0 2 7-10 16z"/>' },
  { label: 'Nota de música', art: '<path d="M16 27V12l11-2v14"/><circle cx="13.5" cy="27" r="3" class="f"/><circle cx="24.5" cy="24.5" r="3" class="f"/>' },
  { label: 'Livro', art: '<path d="M20 14q-5-4-11-2v15q6-2 11 2 5-4 11-2V12q-6-2-11 2zM20 14v15"/>' },
];

export const COLORS: readonly { label: string; color: string }[] = [
  { label: 'Coral', color: '#ff7a45' },
  { label: 'Rosa', color: '#ff9dbb' },
  { label: 'Azul', color: '#74c7ff' },
  { label: 'Lilás', color: '#bda4ff' },
  { label: 'Lima', color: '#b9e34f' },
  { label: 'Menta', color: '#7fe3c4' },
];

export const NAME_MIN = 2;
export const NAME_MAX = 20;
export const EMPTY_PROFILE: Profile = { name: '', icon: 0, color: 0, favourite: null };
const KEY = 'quiz.profile.v1';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store => window.localStorage;

export function cleanName(name: string): string {
  return name.replace(/\s+/g, ' ').trim();
}

export function nameError(name: string): string | null {
  const { length } = [...cleanName(name)];
  if (length < NAME_MIN) return `Escreve pelo menos ${NAME_MIN} letras.`;
  if (length > NAME_MAX) return `Usa no máximo ${NAME_MAX} letras.`;
  return null;
}

/** Campos em falta ou estragados voltam ao valor inicial. */
export function loadProfile(getStore: () => Store = browserStore): Profile {
  try {
    const raw = JSON.parse(getStore().getItem(KEY) ?? 'null') as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') return EMPTY_PROFILE;
    const color = raw.color ?? raw.avatar; // Perfis antigos só tinham «avatar», que era a cor.
    return {
      name: typeof raw.name === 'string' && !nameError(raw.name) ? cleanName(raw.name) : '',
      icon: typeof raw.icon === 'number' && ICONS[raw.icon] ? raw.icon : 0,
      color: typeof color === 'number' && COLORS[color] ? color : 0,
      favourite: typeof raw.favourite === 'string' && Object.hasOwn(THEMES, raw.favourite) ? (raw.favourite as ThemeId) : null,
    };
  } catch {
    return EMPTY_PROFILE;
  }
}

export function saveProfile(profile: Profile, getStore: () => Store = browserStore): boolean {
  try {
    getStore().setItem(KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}
