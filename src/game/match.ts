import type { Match, Question } from './types';

export function createMatch(questions: readonly Question[], ranked = false): Match {
  if (questions.length === 0) throw new Error('Uma partida precisa de perguntas.');
  return { questions, index: 0, correctCount: 0, results: [], ranked, helped: false, selected: null, phase: 'question', usedHelps: [], hidden: [], poll: null };
}

export function currentQuestion(match: Match): Question {
  return match.questions[match.index]!;
}

export function isCorrect(match: Match): boolean {
  return match.selected === currentQuestion(match).correctOptionIndex;
}

/** Bloqueia a resposta. Ignorado se já houver uma resposta submetida. */
export function submitAnswer(match: Match, option: number): Match {
  if (match.phase !== 'question') return match;
  if (currentQuestion(match).options[option] === undefined || match.hidden.includes(option)) return match;
  return { ...match, selected: option, phase: 'submitted' };
}

export function revealAnswer(match: Match): Match {
  if (match.phase !== 'submitted') return match;
  return {
    ...match,
    phase: 'revealed',
    results: [...match.results, isCorrect(match)],
    correctCount: match.correctCount + (isCorrect(match) ? 1 : 0),
  };
}

export function advance(match: Match): Match {
  if (match.phase !== 'revealed') return match;
  if (!match.ranked && !isCorrect(match)) return { ...match, phase: 'lost' };
  if (match.index === match.questions.length - 1) return { ...match, phase: match.ranked ? 'done' : 'won' };
  return { ...match, index: match.index + 1, selected: null, phase: 'question', helped: false, hidden: [], poll: null };
}

export function scoreFor(correctCount: number, ladder: readonly number[]): number {
  return correctCount === 0 ? 0 : (ladder[Math.min(correctCount, ladder.length) - 1] ?? 0);
}
