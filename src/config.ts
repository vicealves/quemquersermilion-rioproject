import type { Difficulty, Level, ThemeId } from './game/types';

/** Nome provisório. Mudar aqui muda em toda a aplicação. */
export const APP_NAME = 'Quem quer ser milionário';

/** Pontos fictícios de cada patamar, do primeiro ao último. */
export const LADDER: readonly number[] = [
  100, 250, 500, 1_000, 2_500, 5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 1_000_000,
];

export const TAGLINE = `${LADDER.length} perguntas. Uma escada. Chega ao milhão de pontos.`;

/** Nível de cada pergunta, dentro da dificuldade escolhida. Tem de ter o mesmo tamanho que LADDER. */
export const LEVEL_PLAN: readonly Level[] = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];

/** Modos que o jogador escolhe antes de jogar. */
export const DIFFICULTIES: Record<Difficulty, string> = {
  facil: 'Fácil', media: 'Médio', dificil: 'Difícil', expert: 'Expert',
};

export const THEMES: Record<ThemeId, string> = {
  geral: 'Cultura geral',
  portugal: 'Portugal',
  historia: 'História e geografia',
  ciencia: 'Ciência e natureza',
  artes: 'Música e cinema',
  desporto: 'Desporto',
  tecnologia: 'Tecnologia',
};

/** Pausa de suspense entre responder e revelar. */
export const REVEAL_DELAY_MS = 900;
