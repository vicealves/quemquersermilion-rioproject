import { THEMES } from '../config';
import type { ThemeId } from './types';

/** Vai para a conta do jogador: não juntar aqui email, idade ou outros dados pessoais. */
export interface Profile {
  name: string;
  icon: number;
  color: number;
  /** Acessório. */
  extra: number;
  /** Cenário atrás do concorrente, no perfil. */
  scene: number;
  favourite: ThemeId | null;
}

/** Os desenhos estão em src/ui/avatars.ts, pela mesma ordem. O perfil guarda a posição: juntar só no fim. */
export const CHARACTERS: readonly string[] = ['Bolha', 'Gato', 'Coelho', 'Urso', 'Pinguim', 'Robô', 'Fantasma', 'Marciano', 'Dinossauro', 'Raposa', 'Estrela', 'Cato'];
export const ACCESSORIES: readonly string[] = ['Nenhum', 'Óculos de sol', 'Óculos redondos', 'Boné', 'Chapéu de festa', 'Ausculta\u00addores', 'Laço', 'Cartola', 'Barrete de cozinheiro', 'Antenas', 'Máscara de herói', 'Monóculo', 'Chapéu de detetive', 'Coroa de louros'];
/** Desenhos em src/ui/scenes.ts. */
export const SCENES: readonly string[] = ['Estúdio', 'Néon', 'Praia', 'Noite estrelada', 'Confetes'];

export const COLORS: readonly { label: string; color: string }[] = [
  { label: 'Coral', color: '#ff7a45' },
  { label: 'Rosa', color: '#ff9dbb' },
  { label: 'Azul', color: '#74c7ff' },
  { label: 'Lilás', color: '#bda4ff' },
  { label: 'Lima', color: '#b9e34f' },
  { label: 'Menta', color: '#7fe3c4' },
  { label: 'Amarelo', color: '#ffd23f' },
  { label: 'Branco', color: '#eef0ff' },
];

export const NAME_MIN = 2;
export const NAME_MAX = 20;
export const EMPTY_PROFILE: Profile = { name: '', icon: 0, color: 0, extra: 0, scene: 0, favourite: null };
const KEY = 'quiz.profile.v1';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store => window.localStorage;

/** Tira também < e >, caracteres de controlo e os que invertem a direção do texto. O firestore.rules recusa os dois primeiros. */
export function cleanName(name: string): string {
  return name.replace(/[<>\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim();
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
      icon: typeof raw.icon === 'number' && CHARACTERS[raw.icon] ? raw.icon : 0,
      color: typeof color === 'number' && COLORS[color] ? color : 0,
      extra: typeof raw.extra === 'number' && ACCESSORIES[raw.extra] ? raw.extra : 0,
      scene: typeof raw.scene === 'number' && SCENES[raw.scene] ? raw.scene : 0,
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
