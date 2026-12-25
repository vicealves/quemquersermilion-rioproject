import { describe, expect, it } from 'vitest';
import { APP_NAME, APP_VERSION, DIFFICULTIES, LADDER, LEVEL_PLAN, THEMES, themeNow } from '../src/config';
import { madeBy, maxOf, RECIPES } from '../generator/recipes';
import { QUESTIONS } from '../src/data/questions';
import { advance, createMatch, currentQuestion, revealAnswer, scoreFor, submitAnswer } from '../src/game/match';
import { applyHelp } from '../src/game/helps';
import { drawTheme } from '../src/game/draw';
import { NotEnoughQuestionsError, pickQuestions, readiness, validateQuestions } from '../src/game/questions';
import { cleanName, EMPTY_PROFILE, loadProfile, nameError, saveProfile } from '../src/game/profile';
import { addResult, EMPTY_RECORDS, loadRecords, saveRecords } from '../src/game/records';
import { addMatch, EMPTY_PROGRESS, fromRecords, levelOf, loadProgress, lockOf, MEDALS, nextReward, REWARDS, saveProgress, titleOf, xpFor, type MedalId, type Progress } from '../src/game/progress';
import type { AllRecords } from '../src/game/records';
import type { Difficulty, Match, ThemeId } from '../src/game/types';
import { feedbackText } from '../src/ui/feedback';
import { mascot } from '../src/ui/mascots';
import { readMotion } from '../src/ui/motion';
import { audible, DEFAULT_SOUND, loadSound, saveSound, setSound, toggleMute } from '../src/ui/sound';
import { tickTimes } from '../src/ui/wheel';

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
  it('não há duas perguntas com o mesmo texto', () => {
    const text = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const seen = QUESTIONS.map((q) => text(q.question));
    expect(seen.filter((t, i) => seen.indexOf(t) !== i)).toEqual([]);
  });
  it('nenhuma receita do gerador enche um tema', () => {
    for (const r of RECIPES) expect(QUESTIONS.filter((q) => madeBy(r, q.question)).length, r.id).toBeLessThanOrEqual(maxOf(r.id));
  });
  it('são 15 temas, e os que se juntaram ainda são reconhecidos', () => {
    expect(Object.keys(THEMES)).toHaveLength(15);
    const old = ['historia', 'geografia', 'ciencia', 'natureza', 'astronomia', 'literatura', 'arte', 'musica', 'cinema', 'desporto', 'portugal', 'cultura', 'tecnologia', 'invencoes', 'mitologia', 'lingua', 'comida', 'corpo', 'politica', 'matematica', 'celebridades', 'misterios'];
    for (const id of old) expect(Object.keys(THEMES), id).toContain(themeNow(id));
    expect([themeNow('politica'), themeNow('arte')]).toEqual(['historia', 'arte']);
    for (const bad of ['nada', 'toString', '', null, 5]) expect(themeNow(bad)).toBeNull();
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
    const p = { name: 'Zé', icon: 3, color: 2, extra: 5, scene: 2, favourite: 'arte' as const };
    expect(saveProfile(p, store)).toBe(true);
    expect(loadProfile(store)).toEqual(p);
    data = '{"name":5,"icon":99,"color":-1,"favourite":"toString"}';
    expect(loadProfile(store)).toEqual(EMPTY_PROFILE);
    data = '{"name":"Zé","favourite":"literatura"}'; // tema que se juntou a outro
    expect(loadProfile(store).favourite).toBe('lingua');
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

describe('progresso', () => {
  const none = () => Object.fromEntries(MODES.map((d) => [d, EMPTY_RECORDS])) as AllRecords;
  /** Joga até ao fim com `n` certas e devolve o que o jogo guardaria. */
  const finish = (n: number, { mode = 'facil' as Difficulty, records = none(), progress = EMPTY_PROGRESS as Progress, help = false } = {}) => {
    let m = fresh(mode);
    if (help) m = applyHelp(m, 'metade', QUESTIONS);
    while (m.phase === 'question') m = play(m, m.index < n);
    const after = { ...records, [mode]: addResult(records[mode], { score: 0, correct: m.correctCount, won: m.phase === 'won' }) };
    return { records: after, match: m, ...addMatch(progress, after, m) };
  };
  const ids = (r: { gains: { medals: { id: MedalId }[] } }) => r.gains.medals.map((m) => m.id);

  it('sobe de nível nos valores certos', () => {
    expect([0, 49, 50, 149, 150].map(levelOf)).toEqual([1, 1, 2, 2, 3]);
    expect(levelOf(xpFor(30))).toBe(30);
    expect(levelOf(1e9)).toBe(30);
    expect([1, 2, 3, 9, 10, 30].map(titleOf)).toEqual(['Estreante', 'Estreante', 'Concorrente', 'Semifinalista', 'Finalista', 'Lenda do Estúdio']);
  });
  it('dá experiência por dificuldade e conta os temas', () => {
    expect(finish(5).gains.xp).toBe(50);
    expect(finish(12, { mode: 'expert' }).gains.xp).toBe(460);
    const { progress } = finish(5);
    const t = Object.values(progress.themes);
    expect([t.reduce((n, x) => n + x.seen, 0), t.reduce((n, x) => n + x.right, 0), progress.right]).toEqual([6, 5, 5]);
  });
  it('não conta uma partida por acabar, nem a pergunta trocada', () => {
    expect(() => addMatch(EMPTY_PROGRESS, none(), play(fresh(), true))).toThrow();
    const pool = QUESTIONS.filter((q) => q.category === 'arte');
    const swapped = applyHelp(createMatch(pickQuestions(pool, 'facil', LEVEL_PLAN)), 'trocar', pool);
    expect(addMatch(EMPTY_PROGRESS, none(), play(swapped, false)).progress.themes).toEqual({ arte: { seen: 1, right: 0 } });
  });
  it('dá cada conquista na altura certa', () => {
    expect(ids(finish(0))).toEqual([]);
    expect(ids(finish(1))).toEqual(['luz']);
    expect(ids(finish(6))).toEqual(['luz', 'meio']);
    expect(ids(finish(11))).toContain('quase');
    expect(ids(finish(11))).not.toContain('topo');
    expect(ids(finish(12))).toEqual(expect.arrayContaining(['topo', 'sozinho']));
    expect(ids(finish(12))).not.toContain('quase');
    expect(ids(finish(12, { help: true }))).not.toContain('sozinho');
    expect(ids(finish(12, { mode: 'dificil' }))).toContain('dificil');
    let s = finish(12, { mode: 'expert' });
    expect(ids(s)).toContain('expert');
    for (const mode of ['facil', 'media'] as const) s = finish(12, { ...s, mode });
    expect(ids(s)).toContain('topo3');
    expect(ids(s)).not.toContain('todas');
    s = finish(12, { ...s, mode: 'dificil' });
    expect(ids(s)).toContain('todas');
    const old = s.progress.medals;
    expect(ids(finish(12, { ...s })).filter((id) => old.includes(id))).toEqual([]); // Nunca se repetem.
    const at = (played: number, patch: Partial<Progress>) => ids(finish(1, { records: { ...none(), facil: { ...EMPTY_RECORDS, played } }, progress: { ...EMPTY_PROGRESS, ...patch } }));
    expect(at(8, {})).not.toContain('partidas10');
    expect(at(9, {})).toContain('partidas10');
    expect(at(49, {})).toContain('partidas50');
    expect(at(0, { right: 98 })).not.toContain('certas100');
    expect(at(0, { right: 99 })).toContain('certas100');
    expect(at(0, { right: 999 })).toContain('certas1000');
    const themes = (n: number, t = { seen: 1, right: 0 }) => Object.fromEntries((Object.keys(THEMES) as ThemeId[]).slice(0, n).map((id) => [id, t]));
    expect(at(0, { themes: themes(10) })).toContain('temas10');
    expect(at(0, { themes: themes(14) })).not.toContain('temas22');
    expect(at(0, { themes: themes(15) })).toContain('temas22');
    expect(at(0, { themes: themes(1, { seen: 40, right: 36 }) })).toContain('mestre');
    expect(at(0, { themes: themes(1, { seen: 20, right: 20 }) })).not.toContain('mestre');
  });
  it('cada prémio está fechado no início e abre com a sua condição', () => {
    expect(new Set(REWARDS.map((r) => r.part + r.index)).size).toBe(16);
    expect(MEDALS).toHaveLength(16);
    for (const r of REWARDS) {
      expect(lockOf(EMPTY_PROGRESS, r.part, r.index), r.how).toBe(r);
      const near = { ...EMPTY_PROGRESS, xp: xpFor(r.level ?? 1) - 1, medals: MEDALS.map((m) => m.id).filter((id) => id !== r.medal) };
      expect(lockOf(near, r.part, r.index), r.how).toBe(r);
      const done = { ...EMPTY_PROGRESS, xp: xpFor(r.level ?? 1), medals: r.medal ? [r.medal] : [] };
      expect(lockOf(done, r.part, r.index), r.how).toBeNull();
    }
    expect(lockOf(EMPTY_PROGRESS, 'icon', 0)).toBeNull();
    expect(finish(12).gains.rewards.map((r) => r.how)).toEqual(expect.arrayContaining(['Nível 2', 'Vence uma partida', 'Vence sem ajudas']));
    expect(nextReward({ ...EMPTY_PROGRESS, xp: xpFor(30), medals: MEDALS.map((m) => m.id) })).toBeNull();
  });
  it('quem já jogava recebe o que os recordes provam e fica com o que tinha vestido', () => {
    const records = { ...none(), facil: { bestScore: 1, bestCorrect: 12, played: 5, won: 1 }, media: { bestScore: 1, bestCorrect: 4, played: 2, won: 0 } };
    const p = fromRecords(records, { ...EMPTY_PROFILE, name: 'Zé', icon: 10, extra: 1 });
    expect([p.xp, p.right]).toEqual([280, 16]);
    expect(p.medals).toEqual(['luz', 'meio', 'topo']);
    expect(p.kept).toEqual(['icon:10']);
    expect(lockOf(p, 'icon', 10)).toBeNull();
    expect(lockOf(p, 'icon', 7)).not.toBeNull();
    expect(fromRecords(none(), EMPTY_PROFILE)).toEqual(EMPTY_PROGRESS);
  });
  it('guarda, lê e recupera de dados estragados', () => {
    let data: string | null = null;
    const store = () => ({ getItem: () => data, setItem: (_: string, v: string) => { data = v; } });
    expect(loadProgress(store)).toBeNull();
    const { progress } = finish(12);
    expect(saveProgress(progress, store)).toBe(true);
    expect(loadProgress(store)).toEqual(progress);
    data = '{"xp":-5,"right":"x","themes":{"arte":{"seen":2,"right":9},"toString":{"seen":1},"musica":null},"medals":["luz","falsa"],"kept":"icon:8"}';
    expect(loadProgress(store)).toEqual({ xp: 0, points: 0, right: 0, themes: { arte: { seen: 2, right: 2 } }, medals: ['luz'], kept: [] });
    data = '{mau';
    expect(loadProgress(store)).toBeNull();
    expect(saveProgress(progress, () => { throw new Error('bloqueado'); })).toBe(false);
  });
});

describe('roda dos temas', () => {
  const all = Object.keys(THEMES) as ThemeId[];
  it('chega a todos os temas, com a mesma sorte, e não repete os que se evitam', () => {
    const hits = new Map<ThemeId, number>();
    for (let i = 0; i < all.length * 100; i++) { const t = drawTheme(all, [], () => (i + 0.5) / (all.length * 100)); hits.set(t, (hits.get(t) ?? 0) + 1); }
    expect([...hits.values()]).toEqual(all.map(() => 100));
    for (let i = 0; i < 100; i++) expect(['arte', 'musica']).not.toContain(drawTheme(all, ['arte', 'musica', null], () => i / 100));
    expect(drawTheme(['arte'], ['arte'])).toBe('arte');
    expect(() => drawTheme([])).toThrow();
  });
  it('os estalidos abrandam até ao fim', () => {
    const t = tickTimes(40, 3800);
    const gaps = t.slice(1).map((x, i) => x - t[i]!);
    expect(gaps.every((g, i) => i === 0 || i < 12 || g >= gaps[i - 1]! - 1)).toBe(true);
    expect(gaps.at(-1)!).toBeGreaterThan(300);
    expect(t.at(-1)!).toBeLessThan(3800);
  });
});

describe('som', () => {
  it('guarda, lê e recupera de dados estragados', () => {
    let data: string | null = null;
    const store = () => ({ getItem: () => data, setItem: (_: string, v: string) => { data = v; } });
    expect(loadSound(store)).toEqual(DEFAULT_SOUND);
    const s = { music: false, effects: true, vibration: false, mute: true };
    expect(saveSound(s, store)).toBe(true);
    expect(loadSound(store)).toEqual(s);
    data = '{"music":"sim","effects":false}';
    expect(loadSound(store)).toEqual({ ...DEFAULT_SOUND, effects: false });
    data = '{mau';
    expect(loadSound(store)).toEqual(DEFAULT_SOUND);
    expect(saveSound(s, () => { throw new Error('bloqueado'); })).toBe(false);
  });
  it('o botão cala tudo e volta ao que estava', () => {
    const onlyMusic = { ...DEFAULT_SOUND, effects: false };
    expect(audible(toggleMute(onlyMusic))).toBe(false);
    expect(toggleMute(toggleMute(onlyMusic))).toEqual(onlyMusic);
    expect(audible(toggleMute({ ...DEFAULT_SOUND, music: false, effects: false }))).toBe(true);
    expect(setSound({ ...DEFAULT_SOUND, mute: true }, 'effects', true)).toEqual({ music: false, effects: true, vibration: true, mute: false });
    expect(setSound({ ...DEFAULT_SOUND, mute: true }, 'vibration', false).mute).toBe(true);
  });
});

describe('nome do jogador', () => {
  it('perde HTML, controlo e texto invertido, e mantém acentos e emojis', () => {
    expect(cleanName('<img src=x onerror=1>')).toBe('img src=x onerror=1');
    expect(cleanName(' Zé\n\u0000 \u202eAna ')).toBe('Zé Ana');
    expect(cleanName('Zé 👨‍👩‍👧 & «Ana»')).toBe('Zé 👨‍👩‍👧 & «Ana»');
  });
});

describe('animações', () => {
  it('só a escolha do jogador passa à frente do sistema', () => expect(['sim', 'nao', null, 'lixo'].map(readMotion)).toEqual([true, false, null, null]));
});

describe('opinião', () => {
  const info = { agent: 'Chrome no Android', screen: '390 x 844', theme: null };
  it('leva a versão, o aparelho e a última pergunta', () => {
    const match = play(play(fresh('dificil'), true), false);
    const text = feedbackText({ ...info, match });
    for (const part of [APP_NAME, APP_VERSION, info.agent, info.screen, DIFFICULTIES.dificil, '1 de 12 certas', currentQuestion(match).question]) expect(text).toContain(part);
    expect(feedbackText({ ...info, match, theme: 'arte' })).toContain(THEMES.arte.label);
  });
  it('funciona sem partida', () => expect(feedbackText({ ...info, match: null })).not.toMatch(/Partida|Última pergunta|undefined/));
});
