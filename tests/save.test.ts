import { describe, expect, it } from 'vitest';
import { EMPTY_DAILY } from '../src/game/calendar';
import { advance, createMatch, revealAnswer, submitAnswer } from '../src/game/match';
import { EMPTY_PROFILE } from '../src/game/profile';
import { addMatch, EMPTY_PROGRESS } from '../src/game/progress';
import { EMPTY_RANKED } from '../src/game/ranked';
import { EMPTY_RECORDS, type AllRecords } from '../src/game/records';
import { merge, pack, summaryOf, unpack, type Game } from '../src/game/save';
import { QUESTIONS } from '../src/data/questions';

const none: AllRecords = { facil: EMPTY_RECORDS, media: EMPTY_RECORDS, dificil: EMPTY_RECORDS, expert: EMPTY_RECORDS };
const empty: Game = { profile: EMPTY_PROFILE, records: none, progress: EMPTY_PROGRESS, ranked: EMPTY_RANKED, daily: EMPTY_DAILY };
const phone: Game = {
  profile: { ...EMPTY_PROFILE, name: 'Ana', icon: 2 },
  records: { ...none, facil: { bestScore: 500, bestCorrect: 4, played: 6, won: 0 } },
  progress: { xp: 200, points: 900, right: 20, themes: { arte: { seen: 9, right: 4 }, musica: { seen: 1, right: 1 } }, medals: ['luz'], kept: ['icon:8'] },
  ranked: { points: 1200, best: 1250, played: 4, open: null },
  daily: { last: 20_000, correct: 3, streak: 2 },
};
const cloud: Game = {
  profile: { ...EMPTY_PROFILE, name: 'Ana Rita', icon: 1 },
  records: { ...none, facil: { bestScore: 250, bestCorrect: 2, played: 8, won: 0 }, expert: { bestScore: 100, bestCorrect: 1, played: 1, won: 0 } },
  progress: { xp: 150, points: 1500, right: 30, themes: { arte: { seen: 5, right: 5 } }, medals: ['meio'], kept: [] },
  ranked: { points: 1000, best: 1300, played: 9, open: null },
  daily: { last: 20_000, correct: 5, streak: 1 },
};

describe('conta', () => {
  it('guarda e lê o jogo todo, e desconfia do que vier estragado', () => {
    expect(unpack(pack(phone))).toEqual(phone);
    expect(unpack(pack(empty))).toEqual(empty);
    for (const bad of ['', 'null', '3', '{']) expect(unpack(bad)).toBeNull();
    expect(unpack('{"quiz.profile.v1":7,"quiz.records.v2":"{"}')).toEqual(empty);
    expect(pack(phone).length).toBeLessThan(5000); // As regras aceitam até 20 000.
  });

  it('junta os temas antigos uma só vez, também com dados da conta', () => {
    const old = JSON.stringify({ xp: 5, themes: { ciencia: { seen: 10, right: 6 }, astronomia: { seen: 4, right: 4 }, matematica: { seen: 2, right: 9 }, nada: { seen: 3, right: 3 } } });
    const read = unpack(JSON.stringify({ 'quiz.progress.v1': old, 'quiz.profile.v1': '{"name":"Ana","favourite":"misterios"}' }))!;
    expect(read.progress.themes).toEqual({ ciencia: { seen: 16, right: 12 } });
    expect(read.profile.favourite).toBe('mitologia');
    expect(unpack(pack(read))).toEqual(read);
    expect(merge(read, read, true).progress.themes).toEqual(read.progress.themes);
  });

  it('junta sem perder nem somar duas vezes', () => {
    const joined = merge(phone, cloud, true);
    expect(joined.records.facil).toEqual({ bestScore: 500, bestCorrect: 4, played: 8, won: 0 });
    expect(joined.records.expert.played).toBe(1);
    expect(joined.progress).toEqual({ xp: 200, points: 1500, right: 30, themes: { arte: { seen: 9, right: 5 }, musica: { seen: 1, right: 1 } }, medals: ['luz', 'meio'], kept: ['icon:8'] });
    expect(joined.daily).toEqual({ last: 20_000, correct: 5, streak: 2 });
    expect(joined.ranked).toEqual(cloud.ranked);
    expect(merge(joined, joined, true)).toEqual(joined);
  });

  it('o perfil da conta ganha a quem jogou sem conta, e perde para mudanças da própria conta', () => {
    expect(merge(phone, cloud, false).profile.name).toBe('Ana Rita');
    expect(merge(phone, cloud, true).profile.name).toBe('Ana');
    expect(merge(phone, empty, false).profile.name).toBe('Ana');
    expect(merge(empty, cloud, true).profile.name).toBe('Ana Rita');
    expect(merge({ ...phone, ranked: { ...phone.ranked, played: 50 } }, cloud, false).ranked).toEqual(cloud.ranked);
    expect(merge(phone, empty, false).ranked).toEqual(phone.ranked);
  });

  it('resume o jogador sem o email', () => {
    expect(summaryOf(cloud)).toEqual({ username: 'Ana Rita', avatar: { icon: 1, color: 0, extra: 0, scene: 0 }, bestScore: 250, totalPoints: 1500, gamesPlayed: 18, rankedPoints: 1000 });
  });

  it('soma os pontos de cada partida, menos os do Competitivo', () => {
    const play = (ranked: boolean) => {
      let m = createMatch(QUESTIONS.slice(0, 12), ranked);
      for (let i = 0; ['question', 'revealed'].includes(m.phase); i++) {
        const c = m.questions[m.index]!.correctOptionIndex;
        m = advance(revealAnswer(submitAnswer(m, i < 3 ? c : (c + 1) % 4)));
      }
      return addMatch(phone.progress, none, m).progress.points;
    };
    expect(play(false)).toBe(900 + 500);
    expect(play(true)).toBe(900);
  });
});
