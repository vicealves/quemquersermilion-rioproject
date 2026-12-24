import type { Difficulty } from './game/types';

/** Nome provisório. Mudar aqui muda em toda a aplicação. */
export const APP_NAME = 'Quem quer ser milionário';
export const TAGLINE = 'Dez perguntas. Uma escada. Chega ao milhão de pontos.';

/** Pontos fictícios de cada patamar, do primeiro ao último. */
export const LADDER: readonly number[] = [
  100, 250, 500, 1_000, 2_500, 5_000, 10_000, 50_000, 250_000, 1_000_000,
];

/** Dificuldade de cada pergunta. Tem de ter o mesmo tamanho que LADDER. */
export const DIFFICULTY_PLAN: readonly Difficulty[] = [
  'facil', 'facil', 'facil', 'facil',
  'media', 'media', 'media',
  'dificil', 'dificil', 'dificil',
];

/** Pausa de suspense entre responder e revelar. */
export const REVEAL_DELAY_MS = 900;
