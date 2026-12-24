import { THEMES } from '../config';
import type { ThemeId } from './types';

/** Guardado só no dispositivo. Não pedir email, idade ou outros dados pessoais. */
export interface Profile {
  name: string;
  avatar: number;
  favourite: ThemeId | null;
}

/** Cor da personagem de cada avatar. */
export const AVATARS: readonly { label: string; color: string }[] = [
  { label: 'Coral', color: '#ff7a45' },
  { label: 'Rosa', color: '#ff9dbb' },
  { label: 'Azul', color: '#74c7ff' },
  { label: 'Lilás', color: '#bda4ff' },
  { label: 'Lima', color: '#b9e34f' },
  { label: 'Menta', color: '#7fe3c4' },
];

export const NAME_MIN = 2;
export const NAME_MAX = 20;
export const EMPTY_PROFILE: Profile = { name: '', avatar: 0, favourite: null };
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
    const raw = JSON.parse(getStore().getItem(KEY) ?? 'null') as Partial<Record<keyof Profile, unknown>> | null;
    if (!raw || typeof raw !== 'object') return EMPTY_PROFILE;
    return {
      name: typeof raw.name === 'string' && !nameError(raw.name) ? cleanName(raw.name) : '',
      avatar: typeof raw.avatar === 'number' && AVATARS[raw.avatar] ? raw.avatar : 0,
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
