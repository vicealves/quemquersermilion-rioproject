import { currentQuestion } from './match';
import { pickQuestions, shuffle } from './questions';
import type { Difficulty, Help, Match, Question } from './types';

/** Probabilidade base de o público simulado saber a resposta. */
const CROWD_KNOWS: Record<Difficulty, number> = { facil: 0.7, media: 0.5, dificil: 0.35, expert: 0.2 };

export function canUse(match: Match, help: Help): boolean {
  return match.phase === 'question' && !match.usedHelps.includes(help);
}

/** Cada ajuda só pode ser usada uma vez por partida e antes de responder. */
export function applyHelp(
  match: Match, help: Help, pool: readonly Question[], random: () => number = Math.random,
): Match {
  if (!canUse(match, help)) return match;
  const used = { ...match, helped: true, usedHelps: [...match.usedHelps, help] };
  if (help === 'metade') return { ...used, hidden: twoWrong(match, random) };
  if (help === 'publico') return { ...used, poll: crowdPoll(match, random) };
  const taken = new Set(match.questions.map((q) => q.id));
  const { difficulty, level } = currentQuestion(match);
  const others = match.questions.filter((_, i) => i !== match.index);
  const [fresh] = pickQuestions(pool.filter((q) => !taken.has(q.id)), difficulty, [level], random, others);
  return { ...used, questions: match.questions.with(match.index, fresh!), hidden: [], poll: null };
}

function twoWrong(match: Match, random: () => number): number[] {
  const { options, correctOptionIndex } = currentQuestion(match);
  return shuffle([...options.keys()].filter((i) => i !== correctOptionIndex), random).slice(0, 2);
}

/** Percentagens que somam 100. O público pode enganar-se, sobretudo nas difíceis. */
function crowdPoll(match: Match, random: () => number): number[] {
  const q = currentQuestion(match);
  const knows = CROWD_KNOWS[q.difficulty];
  const weights = q.options.map((_, i) =>
    match.hidden.includes(i) ? 0 : (1 - knows) * (0.1 + random()) + (i === q.correctOptionIndex ? knows * 2 : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  const poll = weights.map((w) => Math.floor((w / total) * 100));
  poll[poll.indexOf(Math.max(...poll))]! += 100 - poll.reduce((a, b) => a + b, 0);
  return poll;
}
