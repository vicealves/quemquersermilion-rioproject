import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, LADDER, LEVEL_PLAN, THEMES } from '../src/config';
import { QUESTIONS } from '../src/data/questions';
import { advance, createMatch, currentQuestion, revealAnswer, scoreFor, submitAnswer } from '../src/game/match';
import { applyHelp } from '../src/game/helps';
import { NotEnoughQuestionsError, pickQuestions, readiness, validateQuestions } from '../src/game/questions';
import { EMPTY_PROFILE, loadProfile, nameError, saveProfile } from '../src/game/profile';
import { addResult, EMPTY_RECORDS, loadRecords, saveRecords } from '../src/game/records';
import type { Difficulty, Match, ThemeId } from '../src/game/types';
import { mascot } from '../src/ui/mascots';

const MODES = Object.keys(DIFFICULTIES) as Difficulty[];
const fresh = (mode: Difficulty = 'facil') => createMatch(pickQuestions(QUESTIONS, mode, LEVEL_PLAN));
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
      const mode = MODES[n % 4]!;
      const picked = pickQuestions(QUESTIONS, mode, LEVEL_PLAN);
      expect(new Set(picked.map((q) => q.id)).size).toBe(LADDER.length);
      expect(picked.every((q) => q.difficulty === mode)).toBe(true);
      expect(picked.map((q) => q.level)).toEqual(LEVEL_PLAN);
      for (const q of picked) {
        const o = QUESTIONS.find((x) => x.id === q.id)!;
        expect(q.options[q.correctOptionIndex]).toBe(o.options[o.correctOptionIndex]);
      }
    }
  });
  it('há 12 patamares e o nível nunca desce', () => {
    expect(MODES).toHaveLength(4);
    expect(LADDER).toHaveLength(12);
    expect(LEVEL_PLAN).toHaveLength(12);
    expect(LEVEL_PLAN).toEqual([...LEVEL_PLAN].sort());
  });
  it('aleatório mistura temas em todas as dificuldades', () => {
    for (let n = 0; n < 300; n++) {
      const themes = pickQuestions(QUESTIONS, MODES[n % 4]!, LEVEL_PLAN).map((q) => q.category);
      expect(new Set(themes).size).toBeGreaterThanOrEqual(7);
    }
  });
  it('um tema só abre com 4 + 1 perguntas por nível, e aí a partida e a troca funcionam', () => {
    const make = (n: number) => LEVEL_PLAN.concat([1, 2, 3]).slice(0, n).map((level, i) => ({ ...QUESTIONS[0]!, id: 'x' + i, category: 'arte' as const, difficulty: 'facil' as const, level }));
    expect(readiness(make(14), 'arte', 'facil', LEVEL_PLAN)).toEqual({ have: 14, need: 15, ready: false });
    expect(readiness(make(15), 'arte', 'facil', LEVEL_PLAN).ready).toBe(true);
    expect(readiness(make(15), 'arte', 'media', LEVEL_PLAN).have).toBe(0);
    const m = createMatch(pickQuestions(make(15), 'facil', LEVEL_PLAN));
    expect(currentQuestion(applyHelp(m, 'trocar', make(15))).level).toBe(1);
    for (const d of MODES) expect(readiness(QUESTIONS, null, d, LEVEL_PLAN).ready).toBe(true);
  });
  it('todos os temas abrem em todas as dificuldades, com partida completa e troca', () => {
    for (const theme of Object.keys(THEMES) as ThemeId[]) for (const d of MODES) {
      const pool = QUESTIONS.filter((q) => q.category === theme);
      expect(readiness(QUESTIONS, theme, d, LEVEL_PLAN).ready, `${theme} ${d}`).toBe(true);
      const m = createMatch(pickQuestions(pool, d, LEVEL_PLAN));
      expect(m.questions).toHaveLength(LEVEL_PLAN.length);
      expect(applyHelp(m, 'trocar', pool).questions[0]!.id).not.toBe(m.questions[0]!.id);
    }
  });
  it('falha claramente quando faltam perguntas', () =>
    expect(() => pickQuestions(QUESTIONS.slice(0, 5), 'facil', LEVEL_PLAN)).toThrow(NotEnoughQuestionsError));
});

describe('partida', () => {
  it('doze certas chegam ao topo', () => {
    let m = fresh();
    for (let i = 0; i < LADDER.length; i++) m = play(m, true);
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
  it('trocar dá pergunta nova, da mesma dificuldade e nível, com 4 opções', () => {
    const m = applyHelp(fresh('expert'), 'metade', QUESTIONS);
    const s = applyHelp(m, 'trocar', QUESTIONS);
    expect(m.questions.map((q) => q.id)).not.toContain(currentQuestion(s).id);
    expect(currentQuestion(s).difficulty).toBe('expert');
    expect(currentQuestion(s).level).toBe(currentQuestion(m).level);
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

describe('perfil', () => {
  it('valida o nome', () => {
    expect(nameError('   ')).not.toBeNull();
    expect(nameError('a'.repeat(21))).not.toBeNull();
    expect(nameError(' Zé ')).toBeNull();
  });
  it('guarda, lê e recupera de dados estragados', () => {
    let data: string | null = null;
    const store = () => ({ getItem: () => data, setItem: (_: string, v: string) => { data = v; } });
    const p = { name: 'Zé', icon: 3, color: 2, extra: 5, favourite: 'arte' as const };
    expect(saveProfile(p, store)).toBe(true);
    expect(loadProfile(store)).toEqual(p);
    data = '{"name":5,"icon":99,"color":-1,"favourite":"toString"}';
    expect(loadProfile(store)).toEqual(EMPTY_PROFILE);
    data = '{"name":"Zé","avatar":4}'; // formato antigo
    expect(loadProfile(store)).toEqual({ ...EMPTY_PROFILE, name: 'Zé', color: 4 });
  });
});

describe('recordes', () => {
  it('sobrevive a armazenamento bloqueado ou estragado', () => {
    const blocked = () => { throw new Error('bloqueado'); };
    const empty = Object.fromEntries(MODES.map((d) => [d, EMPTY_RECORDS]));
    expect(loadRecords(blocked)).toEqual(empty);
    expect(saveRecords(loadRecords(blocked), blocked)).toBe(false);
    expect(loadRecords(() => ({ getItem: () => '{mau', setItem() {} }))).toEqual(empty);
  });
  it('guarda o melhor', () => {
    const r = addResult(addResult(EMPTY_RECORDS, { score: 500, correct: 3, won: false }), { score: 100, correct: 1, won: false });
    expect(r).toEqual({ bestScore: 500, bestCorrect: 3, played: 2, won: 0 });
  });
});

describe('mascotes', () => {
  it('cada tema tem a sua, desenhada em todos os estados', () => {
    const ids = Object.keys(THEMES) as ThemeId[];
    for (const mood of ['ok', 'nervous', 'happy', 'sad'] as const) {
      const art = ids.map((id) => mascot(id, mood));
      expect(new Set(art).size).toBe(ids.length);
      expect(art.filter((a) => !a.startsWith('<svg') || /undefined|NaN/.test(a))).toEqual([]);
    }
  });
});
