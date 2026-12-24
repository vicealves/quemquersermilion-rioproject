import { describe, expect, it } from 'vitest';
import { DIFFICULTY_PLAN, LADDER } from '../src/config';
import { QUESTIONS } from '../src/data/questions';
import { advance, createMatch, currentQuestion, revealAnswer, scoreFor, submitAnswer } from '../src/game/match';
import { applyHelp } from '../src/game/helps';
import { NotEnoughQuestionsError, pickQuestions, validateQuestions } from '../src/game/questions';
import { addResult, EMPTY_RECORDS, loadRecords, saveRecords } from '../src/game/records';
import type { Match } from '../src/game/types';

const fresh = () => createMatch(pickQuestions(QUESTIONS, DIFFICULTY_PLAN));
const play = (m: Match, right: boolean) => {
  const c = currentQuestion(m).correctOptionIndex;
  return advance(revealAnswer(submitAnswer(m, right ? c : (c + 1) % 4)));
};

describe('perguntas', () => {
  it('são todas válidas', () => expect(validateQuestions(QUESTIONS).errors).toEqual([]));
  it('rejeita dados inválidos e ids repetidos', () => {
    const ok = QUESTIONS[0]!;
    const r = validateQuestions([ok, ok, { ...ok, id: 'x', correctOptionIndex: 4 }, { ...ok, id: 'y', options: ['a'] }]);
    expect(r.valid).toHaveLength(1);
    expect(r.errors).toHaveLength(3);
  });
  it('não repete, segue a dificuldade e mantém a resposta certa ao baralhar', () => {
    for (let n = 0; n < 200; n++) {
      const picked = pickQuestions(QUESTIONS, DIFFICULTY_PLAN);
      expect(new Set(picked.map((q) => q.id)).size).toBe(LADDER.length);
      expect(picked.map((q) => q.difficulty)).toEqual(DIFFICULTY_PLAN);
      for (const q of picked) {
        const o = QUESTIONS.find((x) => x.id === q.id)!;
        expect(q.options[q.correctOptionIndex]).toBe(o.options[o.correctOptionIndex]);
      }
    }
  });
  it('falha claramente quando faltam perguntas', () =>
    expect(() => pickQuestions(QUESTIONS.slice(0, 5), DIFFICULTY_PLAN)).toThrow(NotEnoughQuestionsError));
});

describe('partida', () => {
  it('dez certas chegam ao topo', () => {
    let m = fresh();
    for (let i = 0; i < 10; i++) m = play(m, true);
    expect(m.phase).toBe('won');
    expect(scoreFor(m.correctCount, LADDER)).toBe(1_000_000);
  });
  it('errar termina e mantém o último patamar', () => {
    const m = play(play(play(fresh(), true), true), false);
    expect(m.phase).toBe('lost');
    expect(scoreFor(m.correctCount, LADDER)).toBe(250);
    expect(advance(m)).toBe(m);
  });
  it('bloqueia a segunda resposta', () => {
    const m = submitAnswer(fresh(), 0);
    expect(submitAnswer(m, 1)).toBe(m);
  });
  it('zero certas dá zero pontos', () => expect(scoreFor(0, LADDER)).toBe(0));
});

describe('ajudas', () => {
  it('50:50 elimina duas erradas e bloqueia-as', () => {
    for (let n = 0; n < 100; n++) {
      const m = applyHelp(fresh(), 'metade', QUESTIONS);
      expect(new Set(m.hidden).size).toBe(2);
      expect(m.hidden).not.toContain(currentQuestion(m).correctOptionIndex);
      expect(submitAnswer(m, m.hidden[0]!)).toBe(m);
    }
  });
  it('público soma 100 e ignora as eliminadas', () => {
    for (let n = 0; n < 100; n++) {
      const m = applyHelp(applyHelp(fresh(), 'metade', QUESTIONS), 'publico', QUESTIONS);
      expect(m.poll!.reduce((a, b) => a + b, 0)).toBe(100);
      for (const i of m.hidden) expect(m.poll![i]).toBe(0);
    }
  });
  it('trocar dá pergunta nova, da mesma dificuldade, com 4 opções', () => {
    const m = applyHelp(fresh(), 'metade', QUESTIONS);
    const s = applyHelp(m, 'trocar', QUESTIONS);
    expect(m.questions.map((q) => q.id)).not.toContain(currentQuestion(s).id);
    expect(currentQuestion(s).difficulty).toBe(currentQuestion(m).difficulty);
    expect(currentQuestion(s).options).toHaveLength(4);
    expect(s.hidden).toEqual([]);
  });
  it('só dá uma vez por partida, e só antes de responder', () => {
    const m = applyHelp(fresh(), 'metade', QUESTIONS);
    expect(applyHelp(m, 'metade', QUESTIONS)).toBe(m);
    const next = play(m, true);
    expect(next.hidden).toEqual([]);
    expect(applyHelp(next, 'metade', QUESTIONS)).toBe(next);
    const sent = submitAnswer(fresh(), 0);
    expect(applyHelp(sent, 'publico', QUESTIONS)).toBe(sent);
    expect(fresh().usedHelps).toEqual([]);
  });
});

describe('recordes', () => {
  it('sobrevive a armazenamento bloqueado ou estragado', () => {
    const blocked = () => { throw new Error('bloqueado'); };
    expect(loadRecords(blocked)).toEqual(EMPTY_RECORDS);
    expect(saveRecords(EMPTY_RECORDS, blocked)).toBe(false);
    expect(loadRecords(() => ({ getItem: () => '{mau', setItem() {} }))).toEqual(EMPTY_RECORDS);
  });
  it('guarda o melhor', () => {
    const r = addResult(addResult(EMPTY_RECORDS, { score: 500, correct: 3, won: false }), { score: 100, correct: 1, won: false });
    expect(r).toEqual({ bestScore: 500, bestCorrect: 3, played: 2, won: 0 });
  });
});
