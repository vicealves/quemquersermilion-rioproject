import { APP_NAME, DIFFICULTIES, LADDER, RANDOM_THEME, TAGLINE, THEMES, WHEEL_THEME } from '../config';
import { currentQuestion, isCorrect, scoreFor } from '../game/match';
import type { Profile } from '../game/profile';
import { levelOf, type Gains, type Progress } from '../game/progress';
import { avatar, avatarHead, type Look } from './avatars';
import { mascot, THEME_COLORS } from './mascots';
import { esc, icon, ICONS, pts, soundButton, SPOT } from './parts';
import type { AccountState } from './account-view';
import { legalFooter } from './legal';
import { gainsBox, profileTab } from './profile-view';
import type { AllRecords, Records } from '../game/records';
import { canUse } from '../game/helps';
import { leagueOf, nextLeague, type Ranked } from '../game/ranked';
import type { Difficulty, Help, Match, ThemeId } from '../game/types';

export type Tab = 'jogar' | 'recordes' | 'perfil' | 'regras';

const HELPS: [Help, string][] = [['metade', '50:50'], ['publico', 'Público'], ['trocar', 'Trocar']];

function helpBar(m: Match): string {
  return `<div class="helps" role="group" aria-label="Ajudas">${HELPS.map(([id, label]) => {
    const used = m.usedHelps.includes(id);
    return `<button class="help ${used ? 'used' : ''}" data-help="${id}" ${canUse(m, id) ? '' : 'disabled'}>${ICONS[id]}<span>${label}${used ? '<small>Usada</small>' : ''}</span></button>`;
  }).join('')}</div>`;
}

/** As 12 lâmpadas: `lit` acesas e, durante a partida, a atual em `now`. */
function lamps(lit: number | readonly boolean[], now = -1, state = '', extra = ''): string {
  const at = (i: number) => (typeof lit === 'number' ? i < lit || undefined : lit[i]); // true, false (falhada) ou por jogar
  return `<div class="lamps ${extra}" aria-hidden="true">${LADDER.map((_, i) => {
    const cls = i === now ? `now ${state}` : at(i) ? 'on' : at(i) === false ? 'off' : '';
    return `<i class="${cls}" style="--i:${i}">${at(i) === false || (i === now && state === 'miss') ? ICONS.close : at(i) ? ICONS.ok : ''}</i>`;
  }).join('')}</div>`;
}

/** Só em desenvolvimento: o build apaga esta aba, por isso nunca chega aos jogadores. */
const ADMIN_TAB = import.meta.env.DEV
  ? `<a href="/rever.html">${icon('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4"/>')}<span>Admin</span></a>`
  : '';

function tabBar(active: Tab): string {
  const items: [Tab, string][] = [['jogar', 'Jogar'], ['recordes', 'Recordes'], ['perfil', 'Perfil'], ['regras', 'Regras']];
  return `<nav class="tabs" aria-label="Navegação principal">${items
    .map(([id, label]) => `<button data-tab="${id}" ${id === active ? 'aria-current="page"' : ''}>${ICONS[id]}<span>${label}</span></button>`)
    .join('')}${ADMIN_TAB}</nav>`;
}

export interface HomeState {
  account: AccountState;
  ranked: Ranked;
  /** O desafio de hoje: já jogado? E quantos dias seguidos. */
  today: { done: boolean; correct: number; streak: number };
  records: AllRecords;
  profile: Profile;
  progress: Progress;
  editing: boolean;
  /** Aviso depois de guardar o perfil. */
  notice: string;
}

/** Um tema, a roda, ou null: todos misturados. */
export type Choice = ThemeId | 'roda' | null;

export interface SetupState {
  mode: Difficulty;
  choice: Choice;
  favourite: ThemeId | null;
  /** Tema da semana. */
  week: ThemeId;
  readiness: (theme: ThemeId | null) => { have: number; need: number; ready: boolean };
}

export function homeView(tab: Tab, state: HomeState): string {
  const body = { jogar: playTab, recordes: recordsTab, perfil: profileTab, regras: rulesTab }[tab](state);
  const page = `<main class="screen tab-${tab}">${body}${legalFooter()}</main>${tabBar(tab)}`;
  return tab === 'jogar' ? `<div class="studio">${page}</div>` : page; // O estúdio é sempre de noite.
}

/** Três lugares: esquerda, centro (o mais alto) e direita. */
const podium = (places: string[]) => `<div class="podium" aria-hidden="true">${places.map((art) => `<div>${art}<i></i></div>`).join('')}</div>`;

/** O nome escrito em duas linhas direitas, com a última palavra maior. A largura igual das duas acerta-se em `.title`, no CSS. */
function title(name: string): string {
  const words = name.split(' ');
  const last = words.pop()!;
  return `<h1 class="title" tabindex="-1">${words.length ? `<span>${esc(words.join(' '))}</span> ` : ''}<strong>${esc(last)}</strong></h1>`;
}

const days = (n: number) => (n === 1 ? '1 dia seguido' : `${n} dias seguidos`);

function playTab({ profile: p, progress, ranked, today }: HomeState): string {
  return `<section class="hero lights"><button class="player" data-tab="perfil">${avatarHead(p)}<span>${p.name ? `Olá, ${esc(p.name)}<small>Nível ${levelOf(progress.xp)}</small>` : 'Criar perfil'}</span></button>${soundButton()}
      <div class="arch" aria-hidden="true"><i></i><i></i><i></i><i></i></div>${title(APP_NAME)}<div class="stage">${podium([mascot('astronomia', 'ok', 'wave'), p.name ? avatar(p, 'ok', 'wave') : mascot('invencoes', 'ok', 'wave'), mascot('tecnologia', 'ok', 'wave')])}</div></section>
    <div class="intro"><p class="tagline">${esc(TAGLINE)}</p>
    <button class="btn" data-action="setup">Jogar</button>
    <div class="duo"><button data-action="daily-gate">${ICONS.dia}<span>Desafio do dia<small>${today.done ? 'Volta amanhã' : today.streak ? days(today.streak) : 'Uma tentativa'}</small></span></button>
      <button data-action="ranked-gate">${ICONS.liga}<span>Competitivo<small>${pts(ranked.points)} pontos</small></span></button></div></div>`;
}

/** Porta de um modo especial: explica antes de gastar a tentativa ou os pontos. */
const gate = (name: string, art: string, body: string, buttons: string) => `<main class="result gate studio lights"><header><button class="quit" data-action="home" aria-label="Voltar">${ICONS.back}</button></header>
    <div class="set">${SPOT}<div class="lone">${art}<i></i></div></div><h1 tabindex="-1">${name}</h1>${body}${buttons}</main>`;

export function dailyGate(today: HomeState['today'], difficulty: Difficulty): string {
  return gate('Desafio do dia', mascot('misterios', today.done ? 'happy' : 'ok', 'wave'), today.done
    ? `<p>Já jogaste hoje. Acendeste ${today.correct} de ${LADDER.length} luzes.</p><p class="badge">${days(today.streak)}</p><p class="note">Amanhã há perguntas novas.</p>`
    : `<p>Hoje: <span class="level ${difficulty}">${DIFFICULTIES[difficulty]}</span></p><p>As mesmas ${LADDER.length} perguntas para toda a gente. Só tens uma tentativa, e fica gasta quando começas.</p>${today.streak ? `<p class="badge">${days(today.streak)}</p>` : ''}`,
  today.done ? '<button class="btn" data-action="setup">Jogar outra partida</button>' : '<button class="btn" data-action="daily">Começar o desafio</button>');
}

const leagueLine = (points: number) => {
  const next = nextLeague(points);
  return `Liga ${leagueOf(points)}.${next ? ` Faltam ${pts(next.missing)} pontos para a liga ${next.name}.` : ' É a liga mais alta.'}`;
};

export function rankedGate(r: Ranked): string {
  return gate('Competitivo', mascot('desporto', 'ok', 'wave'), `<p class="score">${pts(r.points)}<small> pontos</small></p><p>${leagueLine(r.points)}</p>
    <p class="note">São sempre ${LADDER.length} perguntas. Acertar dá pontos e errar tira. Quanto mais pontos tens, mais difíceis ficam. Acertar com ajuda vale metade.</p>`,
  '<button class="btn" data-action="ranked">Começar</button>');
}

export function setupView(s: SetupState, records: AllRecords): string {
  const option = (id: Choice) => {
    const theme = id === 'roda' ? null : id;
    const { label } = theme ? THEMES[theme] : id ? WHEEL_THEME : RANDOM_THEME;
    const { have, need, ready } = s.readiness(theme);
    const hint = id === 'roda' ? 'Giras e sai um tema' : id ? (id === s.week ? 'Tema da semana' : id === s.favourite ? 'O teu favorito' : '') : 'Todos os temas misturados';
    return `<label class="theme ${theme ? '' : 'wide'} ${theme === s.week ? 'week' : ''} ${ready ? '' : 'locked'}"><input type="radio" name="theme" value="${id ?? ''}" ${id === s.choice ? 'checked' : ''} ${ready ? '' : 'disabled'}/>
      ${theme ? mascot(theme, 'ok', '', true) : `<span class="emoji" aria-hidden="true">${(id ? WHEEL_THEME : RANDOM_THEME).icon}</span>`}<span>${label}${ready ? (hint ? `<small>${hint}</small>` : '') : `<small>Em breve: ${have}/${need}</small>`}</span></label>`;
  };
  const rank = (id: ThemeId) => (id === s.week ? 0 : id === s.favourite ? 1 : 2) + (s.readiness(id).ready ? 0 : 3);
  const themes = (Object.keys(THEMES) as ThemeId[]).sort((a, b) => rank(a) - rank(b));
  return `<main class="setup"><header><button class="quit" data-action="home" aria-label="Voltar">${ICONS.back}</button><h1 tabindex="-1">Nova partida</h1></header>
    <fieldset><legend>Dificuldade</legend><div class="modes">${Object.entries(DIFFICULTIES).map(([id, label]) =>
      `<label><input type="radio" name="mode" value="${id}" ${id === s.mode ? 'checked' : ''}/>${label}</label>`).join('')}</div>
      <p class="best">${bestText(records[s.mode])}</p></fieldset>
    <fieldset><legend>Tema</legend><div class="themes">${option('roda')}${option(null)}${themes.map(option).join('')}</div>
      <p class="best">Tema da semana: ${THEMES[s.week].label}. Cada resposta certa dá experiência a dobrar.</p></fieldset>
    <div class="go"><button class="btn" data-action="start">Começar</button></div></main>`;
}

export function bestText(r: Records): string {
  return r.played ? `O teu recorde neste modo: ${pts(r.bestScore)} pontos` : 'Ainda não jogaste neste modo.';
}

function recordsTab({ account, records, ranked, today }: HomeState): string {
  const rows = (Object.entries(DIFFICULTIES) as [Difficulty, string][]).map(([id, label]) => {
    const r = records[id];
    return `<li><div class="row"><span class="level ${id}">${label}</span><strong>${pts(r.bestScore)}<small> pontos</small></strong></div>
      ${lamps(r.bestCorrect)}<p>${r.played ? `Partidas: ${r.played}. Chegadas ao topo: ${r.won}.` : 'Ainda não jogaste neste modo.'}</p></li>`;
  }).join('');
  return `<h1 tabindex="-1">Recordes</h1><ul class="records">${rows}
    <li><div class="row"><span class="level liga">Competitivo</span><strong>${pts(ranked.points)}<small> pontos</small></strong></div><p>${ranked.played ? `${leagueLine(ranked.points)} O teu máximo: ${pts(ranked.best)}. Partidas: ${ranked.played}.` : 'Ainda não jogaste neste modo.'}</p></li>
    <li><div class="row"><span class="level liga">Desafio do dia</span><strong>${today.streak}<small> ${today.streak === 1 ? 'dia seguido' : 'dias seguidos'}</small></strong></div><p>${today.done ? `Hoje acendeste ${today.correct} de ${LADDER.length} luzes.` : 'Ainda não jogaste hoje.'}</p></li></ul><p class="note">${account.status === 'dentro' ? 'Guardado na tua conta.' : 'Guardado apenas neste dispositivo.'}</p>`;
}

/** O aviso aparece por baixo do botão, depois de copiar. */
const FEEDBACK = '<div class="opinion"><button class="btn quiet" data-action="feedback">Dar opinião</button><p class="note" hidden></p></div>';

function rulesTab(): string {
  return `<h1 tabindex="-1">Regras</h1>
    <p>Responde a ${LADDER.length} perguntas. Antes de começar, escolhes a dificuldade (${Object.values(DIFFICULTIES).join(', ')}) e o tema, ou todos misturados. As perguntas são todas dessa dificuldade e ficam mais puxadas ao longo da partida. Ao tocar numa opção, a resposta fica dada. Cada resposta certa acende uma luz. Se errares, a partida termina e ficas com os pontos da última luz acesa.</p>
    <h2>Outros modos</h2>
    <dl class="rules"><div><dt>Desafio do dia</dt><dd>As mesmas perguntas para toda a gente, uma vez por dia. Fica mais difícil ao longo da semana.</dd></div><div><dt>Competitivo</dt><dd>São sempre ${LADDER.length} perguntas, mesmo que erres. Cada uma dá ou tira pontos, e a dificuldade segue os teus pontos. Acertar com ajuda vale metade. Se saíres a meio, a pergunta aberta conta como errada.</dd></div><div><dt>Tema da semana</dt><dd>Muda à segunda-feira. Cada resposta certa desse tema dá experiência a dobrar, em qualquer modo.</dd></div></dl>
    <h2>Ajudas</h2><p>Podes usar cada uma uma vez por partida.</p>
    <dl class="rules"><div><dt>50:50</dt><dd>Elimina duas respostas erradas.</dd></div><div><dt>Público</dt><dd>Mostra os votos de um público simulado. Pode enganar-se.</dd></div><div><dt>Trocar</dt><dd>Muda a pergunta por outra do mesmo nível.</dd></div></dl>
    <h2>Pontos</h2>
    <ol class="ladder" reversed>${LADDER.map((v, i) => `<li><span>${i + 1}</span>${pts(v)} pontos</li>`).reverse().join('')}</ol>
    <p class="note">Os pontos são fictícios e não têm valor em dinheiro.</p>
    <h2>Ajuda-nos a melhorar</h2><p>Prepara uma mensagem com o teu aparelho e browser. Lês, completas e mandas a quem te deu o jogo. O jogo não envia nada sozinho.</p>${FEEDBACK}`;
}

/** Os pontos do Competitivo durante uma pergunta. `change` só depois de revelada. */
export interface RankView {
  points: number;
  win: number;
  loss: number;
  change: number;
}
const signed = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;

/** still: redesenha sem repetir a animação de entrada. */
export function matchView(m: Match, still = false, rank: RankView | null = null, daily = false, flag: 'sim' | 'feita' | null = null): string {
  const q = currentQuestion(m);
  const revealed = m.phase === 'revealed';
  const right = revealed && isCorrect(m);
  const options = q.options
    .map((text, i) => {
      let cls = '';
      let tag = '';
      if (revealed && i === q.correctOptionIndex) [cls, tag] = ['right', 'Certa'];
      else if (revealed && i === m.selected) [cls, tag] = ['wrong', 'Errada'];
      else if (i === m.selected) [cls, tag] = ['picked', 'Escolhida'];
      else if (m.phase !== 'question') cls = 'dim';
      const gone = m.hidden.includes(i);
      const votes = m.poll && !gone ? m.poll[i]! : null;
      if (gone) cls = 'gone';
      if (votes !== null) cls += ' voted';
      const side = [gone ? 'Eliminada' : tag, votes !== null ? `${votes}%` : ''].filter(Boolean).map((t) => `<em>${t}</em>`).join('');
      const mark = tag === 'Certa' ? ICONS.ok : tag === 'Errada' || gone ? ICONS.close : 'ABCD'[i];
      return `<button class="option ${cls}" style="--i:${i};--v:${votes ?? 0}%" data-option="${i}" ${m.phase === 'question' && !gone ? '' : 'disabled'}>
        <span class="mark">${mark}</span><span class="text">${esc(text)}</span>${side ? `<span class="side">${side}</span>` : ''}</button>`;
    })
    .join('');
  const last = m.index === m.questions.length - 1;
  const feedback = revealed
    ? `<section class="feedback ${right ? 'good' : 'bad'}"><div class="verdict"><h2>${right ? 'Certo!' : 'Não foi desta'}</h2>${flag ? `<button class="flag" data-action="report" ${flag === 'feita' ? 'disabled aria-label="Pergunta assinalada"' : 'aria-label="Assinalar erro nesta pergunta"'}>${ICONS.bandeira}</button>` : ''}</div>
      <p>${rank ? `<strong>${signed(rank.change)} pontos.</strong> ` : ''}${right ? (rank ? '' : `Tens ${pts(scoreFor(m.correctCount, LADDER))} pontos.`) : `A resposta certa é: ${esc(q.options[q.correctOptionIndex]!).replace(/\.$/, '')}.`} ${esc(q.explanation ?? '')}</p>
      <button class="btn" data-action="next">${(right || rank) && !last ? 'Próxima pergunta' : 'Ver resultado'}</button></section>`
    : '';
  const mood = right ? 'happy' : revealed ? 'sad' : m.phase === 'submitted' ? 'nervous' : 'ok';
  return `<main class="match studio lights phase-${m.phase} ${revealed ? (right ? 'yes' : 'no') : ''} ${still ? 'still' : ''}"><div class="top"><header><button class="quit" data-action="quit" aria-label="Sair da partida">${ICONS.close}</button>
      <p><span class="word">Pergunta </span><strong>${m.index + 1}</strong> de ${m.questions.length}</p><p class="points"><span>Pontos</span> <strong>${pts(rank ? rank.points : scoreFor(m.correctCount, LADDER))}</strong></p>${soundButton()}</header></div>
    <div class="show" style="--c:${THEME_COLORS[q.category]}"><div class="above"><p class="stake">${revealed ? '' : rank ? `<span>Se acertares</span> <strong>${signed(rank.win)}</strong> <span>Se errares ${signed(-rank.loss)}</span>` : `<span>Se acertares ficas com</span> <strong>${pts(LADDER[m.index]!)} pontos</strong>`}</p>${SPOT}${mascot(q.category, mood)}</div>
    <div class="tv">${lamps(m.ranked ? m.results : m.correctCount, m.index, right ? 'on' : revealed ? 'miss' : '')}<div class="ask"><p class="cat"><span class="level ${q.difficulty}">${DIFFICULTIES[q.difficulty]}</span>${THEMES[q.category].label}</p><h1 tabindex="-1" ${q.question.length > 60 ? 'class="long"' : ''}>${esc(q.question)}</h1></div></div></div>
    ${revealed ? '' : helpBar(m)}${m.index === 0 && !revealed ? '<p class="hint">Um toque e a resposta fica dada.</p>' : ''}<div class="options">${options}</div>${feedback}</main>
    <dialog id="quit"><h2>Sair da partida?</h2><p>${rank ? 'A pergunta aberta conta como errada. Os pontos das outras ficam.' : daily ? 'A tentativa de hoje já está gasta.' : 'Esta partida não conta para os recordes.'}</p>
      <button class="btn" data-action="stay">Continuar a jogar</button><button class="btn quiet" data-action="home">Sair</button></dialog>`;
}

export function rankedResult(m: Match, player: Look, before: number, r: Ranked, progress: Progress, gains: Gains): string {
  const change = r.points - before;
  const up = change > 0;
  const moved = leagueOf(before) !== leagueOf(r.points);
  const theme = currentQuestion(m).category;
  return `<main class="result studio lights">${lamps(m.results, -1, '', 'fill')}
    <div class="set">${SPOT}${podium([mascot(theme, up ? 'happy' : 'ok'), avatar(player, up ? 'happy' : 'ok', 'wave'), mascot(theme === 'desporto' ? 'musica' : 'desporto', up ? 'happy' : 'ok')])}</div>
    <h1 tabindex="-1">${moved ? `${up ? 'Subiste' : 'Desceste'} para a liga ${leagueOf(r.points)}` : 'Fim da partida'}</h1>
    <p class="score">${pts(r.points)}<small> pontos</small></p><p class="badge">${change ? `${signed(change)} nesta partida` : 'Ficaste na mesma'}</p>
    <p>Respostas certas: ${m.correctCount} de ${m.questions.length}. ${leagueLine(r.points)}</p>
    ${gainsBox(progress, gains, player)}
    <button class="btn" data-action="ranked">Jogar novamente</button>${FEEDBACK}<button class="btn quiet" data-action="home">Voltar ao início</button></main>`;
}

export function resultView(m: Match, player: Look, isRecord: boolean, progress: Progress, gains: Gains, streak = 0): string {
  const won = m.phase === 'won';
  const mood = won ? 'happy' : 'ok';
  const theme = currentQuestion(m).category;
  const confetti = won ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100};--d:${(i * 13) % 10};--c:${i % 4}"></i>`).join('')}</div>` : '';
  return `<main class="result studio lights ${won ? 'won' : ''}">${confetti}${lamps(m.correctCount, -1, '', won ? 'run' : 'fill')}
    <div class="set">${SPOT}${podium([mascot(theme, mood), avatar(player, mood, 'wave'), mascot(theme === 'musica' ? 'geografia' : 'musica', mood)])}</div>
    <h1 tabindex="-1">${won ? 'Chegaste ao topo!' : 'Fim da partida'}</h1>
    <p class="score">${pts(scoreFor(m.correctCount, LADDER))}<small> pontos</small></p>
    ${isRecord ? '<p class="badge">Novo recorde</p>' : ''}
    ${streak ? `<p class="badge">Desafio do dia: ${days(streak)}</p>` : ''}
    <p>Modo ${DIFFICULTIES[currentQuestion(m).difficulty]}. Respostas certas: ${m.correctCount} de ${m.questions.length}</p>
    ${gainsBox(progress, gains, player)}
    ${streak ? `<button class="btn" data-action="setup">Jogar outra partida</button>${FEEDBACK}` : `<button class="btn" data-action="start">Jogar novamente</button>${FEEDBACK}<button class="btn quiet" data-action="setup">Mudar tema ou dificuldade</button>`}<button class="btn quiet" data-action="home">Voltar ao início</button></main>`;
}

export function errorView(message: string): string {
  return `<main class="result studio lights"><h1 tabindex="-1">Não foi possível iniciar a partida</h1><p>${esc(message)}</p>
    <button class="btn" data-action="home">Voltar ao início</button></main>`;
}
