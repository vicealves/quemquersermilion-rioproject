import { describe, expect, it } from 'vitest';
import { draftsFrom } from '../generator/drafts';
import type { Recipe } from '../generator/recipes';
import { validateQuestions } from '../src/game/questions';

const recipe: Recipe = { id: 't', theme: 'geografia', ask: 'Capital de {x}?', levels: ['facil', 'expert'], where: '' };
const facts = Array.from({ length: 24 }, (_, i) => ({ id: `Q${i}`, item: `País ${String.fromCharCode(65 + i)}`, value: `Cidade ${String.fromCharCode(65 + i)}x`, popularity: 100 - i }));

describe('gerador', () => {
  it('a certa vem sempre do facto e as erradas nunca são iguais', () => {
    const drafts = draftsFrom(recipe, facts);
    expect(drafts).toHaveLength(24);
    expect(validateQuestions(drafts).errors).toEqual([]);
    drafts.forEach((q, i) => expect(q.options[q.correctOptionIndex]).toBe(facts[i]!.value));
  });
  it('itens menos conhecidos dão perguntas mais difíceis', () => {
    const drafts = draftsFrom(recipe, facts);
    expect([drafts[0]!.difficulty, drafts[0]!.level]).toEqual(['facil', 1]);
    expect([drafts[23]!.difficulty, drafts[23]!.level]).toEqual(['expert', 3]);
  });
  it('deixa fora autores incertos, respostas já na pergunta e anos antes de Cristo', () => {
    const bad = [['Livro', 'vários autores'], ['Guatemala', 'Cidade da Guatemala'], ['Batalha', '-480']];
    expect(draftsFrom(recipe, bad.map(([item, value], i) => ({ id: `Q${i}`, item: item!, value: value!, popularity: 9 })))).toEqual([]);
  });
});
