import { describe, expect, it } from 'vitest';
import { LEVEL_PLAN, THEMES } from '../src/config';
import { QUESTIONS } from '../src/data/questions';
import { beginDaily, dailyDifficulty, dailyQuestions, dayOf, EMPTY_DAILY, loadDaily, playedToday, saveDaily, streakOf, weekTheme } from '../src/game/calendar';
import { applyHelp } from '../src/game/helps';
import { advance, createMatch, currentQuestion, revealAnswer, submitAnswer } from '../src/game/match';
import { addMatch, EMPTY_PROGRESS, XP_RIGHT } from '../src/game/progress';
import { aimQuestion, EMPTY_RANKED, leagueOf, loadRanked, MIN_POINTS, nextLeague, rankedMatch, rungFor, saveRanked, settle, settleOpen, stakes, valueOf, type Ranked } from '../src/game/ranked';
import { EMPTY_RECORDS, type AllRecords } from '../src/game/records';
import type { Match } from '../src/game/types';

const none = (): AllRecords => ({ facil: EMPTY_RECORDS, media: EMPTY_RECORDS, dificil: EMPTY_RECORDS, expert: EMPTY_RECORDS });
const reveal = (m: Match, right: boolean) => {
  const c = currentQuestion(m).correctOptionIndex;
  return revealAnswer(submitAnswer(m, right ? c : (c + 1) % 4));
};
const memory = (text: string | null = null) => {
  let v = text;
  return () => ({ getItem: () => v, setItem: (_: string, x: string) => { v = x; } });
};
const at = (points: number, played = 20): Ranked => ({ points, best: points, played, open: null });

describe('competitivo', () => {
  it('cada degrau vale mais do que o anterior', () => {
    expect(valueOf({ difficulty: 'facil', level: 1 })).toBe(800);
    expect(valueOf({ difficulty: 'expert', level: 3 })).toBe(2120);
  });
  it('quanto mais pontos, mais difícil a pergunta', () => {
    const values = [600, 900, 1100, 1300, 1500, 1800, 2100, 2500, 9000].map((p) => valueOf(rungFor(p)));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect([values[0], values.at(-1)]).toEqual([800, 2120]);
    for (let p = 900; p <= 2150; p += 7) expect(Math.abs(p - 70 - valueOf(rungFor(p)))).toBeLessThanOrEqual(60);
  });
  it('uma difícil dá mais e tira menos do que uma fácil', () => {
    const [easy, hard] = [stakes(at(1400), 1000, false), stakes(at(1400), 1800, false)];
    expect(hard.win).toBeGreaterThan(easy.win);
    expect(hard.loss).toBeLessThan(easy.loss);
  });
  it('com ajuda ganha metade, mas perde o mesmo', () => {
    const [plain, helped] = [stakes(at(1400), 1400, false), stakes(at(1400), 1400, true)];
    expect(helped).toEqual({ win: plain.win / 2, loss: plain.loss });
  });
  it('as primeiras partidas mexem a dobrar', () => {
    expect(stakes(at(1400, 5), 1400, false).win).toBe(2 * stakes(at(1400, 6), 1400, false).win);
  });
  it('acertar dá sempre pelo menos 1 e nunca se desce do mínimo', () => {
    expect(stakes(at(9000), 800, true).win).toBe(1);
    let r = at(MIN_POINTS + 3);
    for (let i = 0; i < 50; i++) r = settle(r, 800, false);
    expect(r.points).toBe(MIN_POINTS);
  });
  it('deixar a pergunta a meio conta como errada, e só uma vez', () => {
    const left = settleOpen({ ...at(1400), open: 1400 });
    expect(left).toEqual({ ...settle(at(1400), 1400, false) });
    expect(settleOpen(left)).toBe(left);
  });
  it('tem 12 perguntas diferentes mesmo com erros, e guarda cada resultado', () => {
    for (let n = 0; n < 60; n++) {
      let points = 700 + n * 30;
      let m = rankedMatch(QUESTIONS, points);
      const want = Array.from({ length: 12 }, (_, i) => (i + n) % 3 !== 0);
      const seen: string[] = [];
      for (const right of want) {
        expect(valueOf(currentQuestion(m))).toBe(valueOf(rungFor(points)));
        seen.push(currentQuestion(m).id);
        const value = valueOf(currentQuestion(m));
        m = advance(reveal(m, right));
        points = settle(at(points, 1), value, right).points;
        if (m.phase === 'question') m = aimQuestion(m, QUESTIONS, points);
      }
      expect(m.phase).toBe('done');
      expect(new Set(seen).size).toBe(12);
      expect(m.results).toEqual(want);
      expect(m.correctCount).toBe(want.filter(Boolean).length);
    }
  });
  it('a ajuda só conta na pergunta em que foi usada', () => {
    const m = applyHelp(rankedMatch(QUESTIONS, 1100), 'metade', QUESTIONS);
    expect(m.helped).toBe(true);
    expect(advance(reveal(rankedMatch(QUESTIONS, 1100), true)).helped).toBe(false);
    const c = currentQuestion(m).correctOptionIndex;
    expect(advance(revealAnswer(submitAnswer(m, c))).helped).toBe(false);
  });
  it('dá experiência só pelas certas e nenhuma medalha de vencer', () => {
    let m = rankedMatch(QUESTIONS, 1100);
    for (let i = 0; i < 12; i++) m = advance(reveal(m, i % 2 === 0));
    const { progress, gains } = addMatch(EMPTY_PROGRESS, none(), m);
    expect(gains.xp).toBe(m.questions.reduce((n, q, i) => n + (i % 2 ? 0 : XP_RIGHT[q.difficulty]), 0));
    expect(progress.right).toBe(6);
    expect(Object.values(progress.themes).reduce((n, t) => n + t.seen, 0)).toBe(12);
    for (const id of ['luz', 'topo', 'sozinho', 'quase'] as const) expect(progress.medals).not.toContain(id);
  });
  it('nos outros modos um erro continua a acabar a partida', () => {
    expect(advance(reveal(createMatch(QUESTIONS.slice(0, 12)), false)).phase).toBe('lost');
  });
  it('as ligas seguem os pontos', () => {
    expect([600, 1000, 1300, 1600, 1900].map(leagueOf)).toEqual(['Bancada', 'Plateia', 'Palco', 'Holofote', 'Cartaz']);
    expect(nextLeague(1290)).toEqual({ name: 'Palco', missing: 10 });
    expect(nextLeague(2000)).toBeNull();
  });
  it('guarda, volta a ler e aguenta dados estragados', () => {
    const store = memory();
    saveRanked({ points: 1234, best: 1300, played: 4, open: 1040 }, store);
    expect(loadRanked(store)).toEqual({ points: 1234, best: 1300, played: 4, open: 1040 });
    for (const bad of [null, 'x', '[]', '{"points":"9","best":-1,"played":null,"open":"a"}', '{"points":5}']) expect(loadRanked(memory(bad))).toEqual(EMPTY_RANKED);
  });
  it('jogadores fracos, médios e fortes estabilizam em sítios diferentes', () => {
    let a = 7;
    const random = () => (a = (a * 16807) % 2147483647) / 2147483647;
    const rest = (skill: number) => {
      let r: Ranked = EMPTY_RANKED;
      let sum = 0, right = 0;
      for (let game = 1; game <= 400; game++) {
        r = { ...r, played: game };
        for (let i = 0; i < 12; i++) {
          const value = valueOf(rungFor(r.points));
          const ok = random() < 0.25 + 0.75 / (1 + 10 ** ((value - skill) / 300)); // 1 em 4 acerta ao calhas.
          r = settle(r, value, ok);
          if (game > 200) { sum += r.points; right += ok ? 1 : 0; }
        }
      }
      return { mean: sum / 2400, share: right / 2400 };
    };
    const all = [700, 1100, 1500, 1900].map(rest);
    for (let i = 1; i < all.length; i++) expect(all[i]!.mean - all[i - 1]!.mean).toBeGreaterThan(150);
    for (const { mean, share } of all.slice(1, 3)) {
      expect(share).toBeGreaterThan(0.52);
      expect(share).toBeLessThan(0.7);
      expect(mean).toBeLessThan(2300);
    }
  });
});

describe('desafio do dia e tema da semana', () => {
  const day = (text: string) => dayOf(new Date(`${text}T12:00:00`));
  it('o dia muda à meia-noite do jogador, também na mudança da hora e do ano', () => {
    expect(dayOf(new Date(2026, 11, 31, 23, 59)) + 1).toBe(dayOf(new Date(2027, 0, 1, 0, 0)));
    for (const [m, d] of [[2, 29], [9, 25]] as const) expect(dayOf(new Date(2026, m, d + 1, 0, 30)) - dayOf(new Date(2026, m, d, 0, 30))).toBe(1);
  });
  it('a dificuldade segue o dia da semana', () => {
    // 21 de dezembro de 2026 é segunda-feira.
    expect(Array.from({ length: 7 }, (_, i) => dailyDifficulty(day('2026-12-21') + i))).toEqual(['facil', 'facil', 'media', 'media', 'dificil', 'dificil', 'expert']);
  });
  it('no mesmo dia saem as mesmas perguntas, seja qual for a ordem do banco', () => {
    for (let d = day('2026-12-21'); d < day('2026-12-21') + 30; d++) {
      const q = dailyQuestions(QUESTIONS, d);
      expect(dailyQuestions([...QUESTIONS].reverse(), d)).toEqual(q);
      expect(q.map((x) => x.level)).toEqual(LEVEL_PLAN);
      expect(new Set(q.map((x) => x.id)).size).toBe(12);
      expect(dailyQuestions(QUESTIONS, d + 1).map((x) => x.id)).not.toEqual(q.map((x) => x.id));
    }
  });
  it('conta os dias seguidos e recomeça quando se falha um', () => {
    let d = beginDaily(EMPTY_DAILY, 100);
    expect([playedToday(d, 100), playedToday(d, 101), streakOf(d, 100), streakOf(d, 101), streakOf(d, 102)]).toEqual([true, false, 1, 1, 0]);
    d = beginDaily(beginDaily(d, 101), 102);
    expect(d.streak).toBe(3);
    expect(beginDaily(d, 104).streak).toBe(1);
  });
  it('guarda, volta a ler e aguenta dados estragados', () => {
    const store = memory();
    saveDaily({ last: 20000, correct: 7, streak: 3 }, store);
    expect(loadDaily(store)).toEqual({ last: 20000, correct: 7, streak: 3 });
    for (const bad of [null, 'x', '[]', '{"last":"1"}', '{"last":-3}']) expect(loadDaily(memory(bad))).toEqual(EMPTY_DAILY);
  });
  it('o tema muda à segunda e em 15 semanas passam todos', () => {
    const monday = day('2026-12-21');
    expect(weekTheme(monday)).toBe(weekTheme(monday + 6));
    expect(weekTheme(monday)).not.toBe(weekTheme(monday - 1));
    expect(weekTheme(monday)).not.toBe(weekTheme(monday + 7));
    expect(new Set(Array.from({ length: 15 }, (_, i) => weekTheme(monday + i * 7))).size).toBe(Object.keys(THEMES).length);
  });
  it('o tema da semana dá experiência a dobrar', () => {
    const m = advance(reveal(advance(reveal(createMatch(QUESTIONS.filter((q) => q.category === 'arte').slice(0, 12)), true)), false));
    const plain = addMatch(EMPTY_PROGRESS, none(), m).gains.xp;
    expect(addMatch(EMPTY_PROGRESS, none(), m, 'arte').gains.xp).toBe(2 * plain);
    expect(addMatch(EMPTY_PROGRESS, none(), m, 'musica').gains.xp).toBe(plain);
  });
});
