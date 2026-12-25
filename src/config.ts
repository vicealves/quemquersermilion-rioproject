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
  portugal: { label: 'Portugal', icon: '🐓' },
  geografia: { label: 'Geografia', icon: '🌍' },
  historia: { label: 'História e Política', icon: '🏛️' },
  ciencia: { label: 'Ciência e Espaço', icon: '🔬' },
  natureza: { label: 'Natureza e Ambiente', icon: '🌿' },
  corpo: { label: 'Corpo Humano e Saúde', icon: '🫀' },
  tecnologia: { label: 'Tecnologia e Invenções', icon: '💻' },
  lingua: { label: 'Língua e Literatura', icon: '🔤' },
  arte: { label: 'Arte', icon: '🎨' },
  musica: { label: 'Música', icon: '🎵' },
  cinema: { label: 'Cinema e Famosos', icon: '🎬' },
  desporto: { label: 'Desporto', icon: '⚽' },
  comida: { label: 'Comida e Gastronomia', icon: '🍲' },
  mitologia: { label: 'Mitos e Mistérios', icon: '🐉' },
  cultura: { label: 'Cultura Geral', icon: '🧠' },
};

/** Temas que se juntaram a outros. Os dados guardados antes disso ainda trazem estes nomes. */
const MERGED: Readonly<Record<string, ThemeId>> = {
  politica: 'historia', astronomia: 'ciencia', matematica: 'ciencia', invencoes: 'tecnologia',
  literatura: 'lingua', celebridades: 'cinema', misterios: 'mitologia',
};

/** O tema de hoje para um nome guardado, ou null se não existir. */
export const themeNow = (id: unknown): ThemeId | null =>
  typeof id !== 'string' ? null : Object.hasOwn(THEMES, id) ? (id as ThemeId) : Object.hasOwn(MERGED, id) ? MERGED[id]! : null;

/** Partida que mistura todos os temas. */
export const RANDOM_THEME = { label: 'Completamente Aleatório', icon: '🎲' };

/** Sorteia um só tema para a partida. */
export const WHEEL_THEME = { label: 'Roda dos temas', icon: '🎡' };

/** Pausa de suspense entre responder e revelar. */
export const REVEAL_DELAY_MS = 900;
