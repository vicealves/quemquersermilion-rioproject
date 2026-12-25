import type { Difficulty, Level, ThemeId } from './game/types';

/** Nome provisório. Mudar aqui, e no título do index.html, muda em toda a aplicação. */
export const APP_NAME = 'Debaixo da Língua';

/** Vai no texto da opinião. Subir a cada versão que se entrega a quem testa. */
export const APP_VERSION = 'beta 1';

/** Pontos fictícios de cada patamar, do primeiro ao último. */
export const LADDER: readonly number[] = [
  100, 250, 500, 1_000, 2_500, 5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 1_000_000,
];

export const TAGLINE = `${LADDER.length} perguntas. Acende as luzes todas. Chega ao milhão de pontos.`;

/** Nível de cada pergunta, dentro da dificuldade escolhida. Tem de ter o mesmo tamanho que LADDER. */
export const LEVEL_PLAN: readonly Level[] = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];

/** Modos que o jogador escolhe antes de jogar. */
export const DIFFICULTIES: Record<Difficulty, string> = {
  facil: 'Fácil', media: 'Médio', dificil: 'Difícil', expert: 'Expert',
};

export const THEMES: Record<ThemeId, { label: string; icon: string }> = {
  historia: { label: 'História', icon: '🏛️' },
  geografia: { label: 'Geografia', icon: '🌍' },
  ciencia: { label: 'Ciência', icon: '🔬' },
  natureza: { label: 'Natureza e Ambiente', icon: '🌿' },
  astronomia: { label: 'Astronomia e Espaço', icon: '🪐' },
  literatura: { label: 'Literatura', icon: '📚' },
  arte: { label: 'Arte', icon: '🎨' },
  musica: { label: 'Música', icon: '🎵' },
  cinema: { label: 'Cinema e Televisão', icon: '🎬' },
  desporto: { label: 'Desporto', icon: '⚽' },
  portugal: { label: 'Portugal', icon: '🐓' },
  cultura: { label: 'Cultura Geral', icon: '🧠' },
  tecnologia: { label: 'Tecnologia', icon: '💻' },
  invencoes: { label: 'Invenções e Descobertas', icon: '💡' },
  mitologia: { label: 'Mitologia e Lendas', icon: '🐉' },
  lingua: { label: 'Língua e Palavras', icon: '🔤' },
  comida: { label: 'Comida e Gastronomia', icon: '🍲' },
  corpo: { label: 'Corpo Humano e Saúde', icon: '🫀' },
  politica: { label: 'Política e Sociedade', icon: '🗳️' },
  matematica: { label: 'Matemática e Lógica', icon: '🧮' },
  celebridades: { label: 'Celebridades', icon: '🌟' },
  misterios: { label: 'Mistérios e Curiosidades', icon: '🕵️' },
};

/** Partida que mistura todos os temas. */
export const RANDOM_THEME = { label: 'Completamente Aleatório', icon: '🎲' };

/** Sorteia um só tema para a partida. */
export const WHEEL_THEME = { label: 'Roda dos temas', icon: '🎡' };

/** Pausa de suspense entre responder e revelar. */
export const REVEAL_DELAY_MS = 900;
