import { APP_NAME, APP_VERSION, DIFFICULTIES, RANDOM_THEME, THEMES } from '../config';
import { currentQuestion } from '../game/match';
import type { Match, ThemeId } from '../game/types';

/** Opinião de quem testa. O jogo não envia nada: só prepara o texto, que o tester lê, completa e manda a quem quiser. */
export interface FeedbackInfo {
  /** O browser e o aparelho, como o browser os descreve. */
  agent: string;
  screen: string;
  /** A partida que acabou agora, se houver. */
  match: Match | null;
  /** O tema escolhido. null: todos misturados. */
  theme: ThemeId | null;
}

export function feedbackText({ agent, screen, match, theme }: FeedbackInfo): string {
  const played = match
    ? [
        `Partida: ${DIFFICULTIES[currentQuestion(match).difficulty]}, ${theme ? THEMES[theme].label : RANDOM_THEME.label}, ${match.correctCount} de ${match.questions.length} certas`,
        `Última pergunta: ${currentQuestion(match).question}`,
      ]
    : [];
  return [`Opinião sobre ${APP_NAME} (${APP_VERSION})`, '', 'O que correu mal:', '', 'O que gostei:', '', 'Pergunta errada ou confusa:', '', '---', ...played, `Ecrã: ${screen}`, `Aparelho: ${agent}`].join('\n');
}

/** Partilha, ou copia se o browser não partilhar. 'falhou': não deu nenhuma das duas. */
export async function sendFeedback(text: string): Promise<'partilhado' | 'cancelado' | 'copiado' | 'falhou'> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return 'partilhado';
    } catch (error) {
      if ((error as Error).name === 'AbortError') return 'cancelado'; // Fechou a partilha.
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copiado';
  } catch {
    return 'falhou';
  }
}
