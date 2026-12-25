import { describe, expect, it } from 'vitest';
import { LEVEL_PLAN } from '../src/config';
import { QUESTIONS } from '../src/data/questions';
import { dailyQuestions } from '../src/game/calendar';
import { applyFixes, editOf, fixesAreOld, loadFixes, parseFixes, pruneFixes, saveFixes, type Fixes } from '../src/game/fixes';

const [a, b, c] = QUESTIONS as [typeof QUESTIONS[0], typeof QUESTIONS[0], typeof QUESTIONS[0]];
const edit = { ...editOf(a), question: 'Pergunta nova?', correctOptionIndex: 2 };

describe('correções da administração', () => {
  it('desliga, corrige e deixa o resto igual', () => {
    const out = applyFixes(QUESTIONS, { [a.id]: edit, [b.id]: null });
    expect(out.length).toBe(QUESTIONS.length - 1);
    expect(out[0]).toMatchObject({ id: a.id, question: 'Pergunta nova?', correctOptionIndex: 2, source: a.source });
    expect(out.some((q) => q.id === b.id)).toBe(false);
    expect(out[1]).toBe(c);
  });
  it('ignora o que vier estragado', () => {
    for (const text of ['', 'null', '[]', '3', '{"x":5}', '{"x":{}}', '{"x":[]}']) expect(parseFixes(text)).toEqual({});
    const broken = [{ ...edit, options: ['a', 'b'] }, { ...edit, correctOptionIndex: 9 }, { ...edit, category: 'nada' }, { ...edit, options: ['a', 'a', 'b', 'c'] }, { ...edit, explanation: 5 }, { ...edit, options: [1, 2, 3, 4] }];
    for (const fix of broken) expect(parseFixes(JSON.stringify({ [a.id]: fix }))).toEqual({});
    expect(parseFixes(JSON.stringify({ [a.id]: edit, [b.id]: null }))).toEqual({ [a.id]: edit, [b.id]: null });
  });
  it('uma correção com um tema antigo passa para o tema de hoje', () => {
    expect(parseFixes(JSON.stringify({ [a.id]: { ...edit, category: 'politica' } }))).toEqual({ [a.id]: { ...edit, category: 'historia' } });
  });
  it('esquece as que o jogo publicado já tem', () => {
    const fixes: Fixes = { [a.id]: edit, [b.id]: null, [c.id]: editOf(c), 'ja-nao-existe': null };
    expect(pruneFixes(QUESTIONS, fixes)).toEqual({ [a.id]: edit, [b.id]: null });
    expect(pruneFixes(applyFixes(QUESTIONS, fixes), fixes)).toEqual({});
  });
  it('guarda no dispositivo e procura novas de hora a hora', () => {
    const box = new Map<string, string>();
    const store = () => ({ getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) });
    expect(loadFixes(store)).toEqual({ text: '{}', at: 0 });
    saveFixes('{"x":null}', 5, store);
    expect(loadFixes(store)).toEqual({ text: '{"x":null}', at: 5 });
    expect([fixesAreOld(0, 9e12), fixesAreOld(1000, 2000), fixesAreOld(9000, 2000)]).toEqual([true, false, true]);
  });
});

describe('desafio do dia com correções', () => {
  it('só muda a pergunta mexida, e igual para todos', () => {
    for (let day = 20_000; day < 20_014; day++) {
      const before = dailyQuestions(QUESTIONS, day);
      expect(dailyQuestions(QUESTIONS, day, applyFixes(QUESTIONS, {}))).toEqual(before);
      const [off, changed] = [before[3]!, before[7]!];
      const live = applyFixes(QUESTIONS, { [off.id]: null, [changed.id]: { ...editOf(QUESTIONS.find((q) => q.id === changed.id)!), question: 'Corrigida?' } });
      const after = dailyQuestions(QUESTIONS, day, live);
      expect(after).toEqual(dailyQuestions(QUESTIONS, day, live));
      expect(after.filter((q, i) => q.id !== before[i]!.id).length).toBe(1);
      expect(after[7]).toMatchObject({ id: changed.id, question: 'Corrigida?' });
      expect(after[3]).toMatchObject({ difficulty: off.difficulty, level: off.level });
      expect(new Set(after.map((q) => q.id)).size).toBe(LEVEL_PLAN.length);
    }
  });
});
