import { APP_NAME, DIFFICULTIES, LADDER, RANDOM_THEME, TAGLINE, THEMES } from '../config';
import { currentQuestion, isCorrect, scoreFor } from '../game/match';
import { ACCESSORIES, CHARACTERS, COLORS, NAME_MAX, type Profile } from '../game/profile';
import { avatar, avatarHead, type Look } from './avatars';
import { currentLook, LOOKS } from './look';
import { mascot, THEME_COLORS } from './mascots';
import type { AllRecords, Records } from '../game/records';
import { canUse } from '../game/helps';
import type { Difficulty, Help, Match, ThemeId } from '../game/types';

export type Tab = 'jogar' | 'recordes' | 'perfil' | 'regras';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pts = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
const icon = (d: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

const ICONS = {
  jogar: icon('<path d="M7 4.5v15l12-7.5z"/>'),
  recordes: icon('<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.5 5M17 6h3c0 3-1 5-3.5 5M12 15v5M8 20h8"/>'),
  perfil: icon('<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>'),
  regras: icon('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.7 2.4c-.8.4-1.2.9-1.2 1.8M12 17v.01"/>'),
  back: icon('<path d="M15 5l-7 7 7 7"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  metade: icon('<path d="M18 5L6 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
  publico: icon('<path d="M5 20v-7M12 20V4M19 20v-10"/>'),
  trocar: icon('<path d="M4 9h15l-4-4M20 15H5l4 4"/>'),
  dado: icon('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>'),
  ok: icon('<path d="M5 13l5 5L19 7"/>'),
};

const HELPS: [Help, string][] = [['metade', '50:50'], ['publico', 'Público'], ['trocar', 'Trocar']];

function helpBar(m: Match): string {
  return `<div class="helps" role="group" aria-label="Ajudas">${HELPS.map(([id, label]) => {
    const used = m.usedHelps.includes(id);
    return `<button class="help ${used ? 'used' : ''}" data-help="${id}" ${canUse(m, id) ? '' : 'disabled'}>${ICONS[id]}<span>${label}${used ? '<small>Usada</small>' : ''}</span></button>`;
  }).join('')}</div>`;
}

/** As 12 lâmpadas: `lit` acesas e, durante a partida, a atual em `now`. */
function lamps(lit: number, now = -1, state = '', extra = ''): string {
  return `<div class="lamps ${extra}" aria-hidden="true">${LADDER.map((_, i) => {
    const cls = i === now ? `now ${state}` : i < lit ? 'on' : '';
    return `<i class="${cls}" style="--i:${i}">${i === now && state === 'miss' ? ICONS.close : i < lit ? ICONS.ok : ''}</i>`;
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

/** Um só foco, a pique sobre a personagem. O CSS de cada ecrã diz onde fica e onde acaba. */
const SPOT = '<div class="spot" aria-hidden="true"><b></b><svg viewBox="0 0 48 28"><path d="M24 0v8" fill="none"/><path d="M13 6h22l6 14H7z" fill="#4a43ad"/><path d="M4 19h40v6H4z" class="glass"/></svg></div>';

export interface HomeState {
  records: AllRecords;
  profile: Profile;
  editing: boolean;
  /** Aviso depois de guardar o perfil. */
  notice: string;
}

export interface SetupState {
  mode: Difficulty;
  /** null: todos os temas. */
  theme: ThemeId | null;
  favourite: ThemeId | null;
  readiness: (theme: ThemeId | null) => { have: number; need: number; ready: boolean };
}

export function homeView(tab: Tab, state: HomeState): string {
  const body = { jogar: playTab, recordes: recordsTab, perfil: profileTab, regras: rulesTab }[tab](state);
  const page = `<main class="screen tab-${tab}">${body}</main>${tabBar(tab)}`;
  return tab === 'jogar' ? `<div class="studio">${page}</div>` : page; // O estúdio é sempre de noite.
}

/** Três lugares: esquerda, centro (o mais alto) e direita. */
const podium = (places: string[]) => `<div class="podium" aria-hidden="true">${places.map((art) => `<div>${art}<i></i></div>`).join('')}</div>`;

/** O nome em letras soltas, em arco. A última palavra é a maior. O tamanho segue o número de letras. */
function logo(name: string): string {
  const words = name.split(' ');
  const last = words.pop()!;
  const line = (text: string, cls: string, first: number) => {
    const letters = [...text];
    const mid = (letters.length - 1) / 2;
    return `<span class="${cls}" style="--n:${letters.length}">${letters.map((c, i) => `<b style="--o:${first + i};--t:${mid ? ((i - mid) / mid).toFixed(2) : 0}">${c === ' ' ? '&nbsp;' : esc(c)}</b>`).join('')}</span>`;
  };
  const top = words.join(' ');
  const art = (top ? line(top, 'small', 0) : '') + line(last, 'big', top.length);
  // Duas camadas: contorno e relevo por baixo, letra lisa por cima, para o relevo não tapar a letra do lado.
  return `<h1 class="logo" tabindex="-1"><span class="sr-only">${esc(name)}</span><span class="art" aria-hidden="true">${art}</span><span class="art face" aria-hidden="true">${art}</span></h1>`;
}

function playTab({ profile: p }: HomeState): string {
  return `<section class="hero lights"><button class="player" data-tab="perfil">${avatarHead(p)}<span>${p.name ? `Olá, ${esc(p.name)}` : 'Criar perfil'}</span></button>
      ${logo(APP_NAME)}<div class="stage">${SPOT}${podium([mascot('astronomia', 'ok', 'wave'), p.name ? avatar(p, 'ok', 'wave') : mascot('invencoes', 'ok', 'wave'), mascot('tecnologia', 'ok', 'wave')])}</div></section>
    <div class="intro"><p class="tagline">${esc(TAGLINE)}</p>
    <button class="btn" data-action="setup">Jogar</button></div>`;
}

export function setupView(s: SetupState, records: AllRecords): string {
  const option = (id: ThemeId | null) => {
    const { label } = id ? THEMES[id] : RANDOM_THEME;
    const { have, need, ready } = s.readiness(id);
    return `<label class="theme ${id ? '' : 'wide'} ${ready ? '' : 'locked'}"><input type="radio" name="theme" value="${id ?? ''}" ${id === s.theme ? 'checked' : ''} ${ready ? '' : 'disabled'}/>
      ${id ? mascot(id, 'ok', '', true) : `<span class="emoji" aria-hidden="true">${RANDOM_THEME.icon}</span>`}<span>${label}${ready ? (id && id === s.favourite ? '<small>O teu favorito</small>' : '') : `<small>Em breve: ${have}/${need}</small>`}</span></label>`;
  };
  const rank = (id: ThemeId) => (id === s.favourite ? 0 : 1) + (s.readiness(id).ready ? 0 : 2);
  const themes = (Object.keys(THEMES) as ThemeId[]).sort((a, b) => rank(a) - rank(b));
  return `<main class="setup"><header><button class="quit" data-action="home" aria-label="Voltar">${ICONS.back}</button><h1 tabindex="-1">Nova partida</h1></header>
    <fieldset><legend>Dificuldade</legend><div class="modes">${Object.entries(DIFFICULTIES).map(([id, label]) =>
      `<label><input type="radio" name="mode" value="${id}" ${id === s.mode ? 'checked' : ''}/>${label}</label>`).join('')}</div>
      <p class="best">${bestText(records[s.mode])}</p></fieldset>
    <fieldset><legend>Tema</legend><div class="themes">${option(null)}${themes.map(option).join('')}</div></fieldset>
    <div class="go"><button class="btn" data-action="start">Começar</button></div></main>`;
}

export function bestText(r: Records): string {
  return r.played ? `O teu recorde neste modo: ${pts(r.bestScore)} pontos` : 'Ainda não jogaste neste modo.';
}

function recordsTab({ records }: HomeState): string {
  const rows = (Object.entries(DIFFICULTIES) as [Difficulty, string][]).map(([id, label]) => {
    const r = records[id];
    return `<li><div class="row"><span class="level ${id}">${label}</span><strong>${pts(r.bestScore)}<small> pontos</small></strong></div>
      ${lamps(r.bestCorrect)}<p>${r.played ? `Partidas: ${r.played}. Chegadas ao topo: ${r.won}.` : 'Ainda não jogaste neste modo.'}</p></li>`;
  }).join('');
  return `<h1 tabindex="-1">Recordes</h1><ul class="records">${rows}</ul><p class="note">Guardado apenas neste dispositivo.</p>`;
}

/** Grelha de escolhas do concorrente. */
const picks = (name: string, labels: readonly string[], chosen: number, art: (i: number) => string) => labels.map((label, i) =>
  `<label><input type="radio" name="${name}" value="${i}" ${i === chosen ? 'checked' : ''}/>${art(i)}<span>${label}</span></label>`).join('');
export const accessoryPicks = (look: Look) => picks('extra', ACCESSORIES, look.extra, (i) => avatarHead({ ...look, extra: i }, true));

const PARTS = { icon: 'Personagem', color: 'Cor', extra: 'Acessório' };

function editor(p: Profile): string {
  return `<h1 tabindex="-1">${p.name ? 'Muda o teu concorrente' : 'Cria o teu concorrente'}</h1>
    <form id="profile" class="profile" style="--c:${COLORS[p.color]!.color}" novalidate>
      <div class="booth studio"><div class="set">${SPOT}<div class="lone"><div id="preview">${avatar(p, 'ok', 'wave')}</div><i></i></div></div>
        <p class="plate" id="plate">${esc(p.name || 'O teu nome')}</p><button class="dice" type="button" data-action="random">${ICONS.dado}<span>Surpresa</span></button></div>
      <fieldset class="parts"><legend class="sr-only">O que queres mudar</legend><div class="modes three">${Object.entries(PARTS).map(([id, label], i) => `<label><input type="radio" name="part" value="${id}" ${i ? '' : 'checked'}/>${label}</label>`).join('')}</div></fieldset>
      <fieldset class="picks" data-part="icon"><legend class="sr-only">Personagem</legend>${picks('icon', CHARACTERS, p.icon, (i) => avatarHead({ ...p, icon: i, extra: 0 }, true))}</fieldset>
      <fieldset class="picks" data-part="color"><legend class="sr-only">Cor</legend>${picks('color', COLORS.map((c) => c.label), p.color, (i) => `<i class="swatch" style="background:${COLORS[i]!.color}"></i>`)}</fieldset>
      <fieldset class="picks" data-part="extra" id="extras"><legend class="sr-only">Acessório</legend>${accessoryPicks(p)}</fieldset>
      <div class="field"><label for="name">Nome ou alcunha</label>
        <input id="name" name="name" value="${esc(p.name)}" maxlength="${NAME_MAX}" autocomplete="nickname" aria-describedby="name-error"/>
        <p id="name-error" class="error" role="alert"></p></div>
      <div class="field"><label for="favourite">Tema favorito</label>
        <select id="favourite" name="favourite"><option value="">Nenhum</option>${Object.entries(THEMES).map(([id, { label }]) =>
          `<option value="${id}" ${id === p.favourite ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
      <div><button class="btn" type="submit">${p.name ? 'Guardar' : 'Entrar no estúdio'}</button>${p.name ? '<button class="btn quiet" type="button" data-tab="perfil">Cancelar</button>' : ''}</div>
    </form>`;
}

function playerCard(p: Profile, records: AllRecords, notice: string): string {
  const all = Object.values(records);
  const stats: [string, string][] = [['Partidas', pts(all.reduce((n, r) => n + r.played, 0))], ['Vitórias', pts(all.reduce((n, r) => n + r.won, 0))], ['Recorde', pts(Math.max(...all.map((r) => r.bestScore)))]];
  return `<section class="card studio"><div class="set">${SPOT}<div class="lone">${avatar(p, notice ? 'happy' : 'ok', 'wave')}<i></i></div></div>
      <h1 class="plate" tabindex="-1">${esc(p.name)}</h1><dl>${stats.map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl>
      ${p.favourite ? `<p class="fav">Tema favorito: <strong>${THEMES[p.favourite].label}</strong></p>` : ''}</section>
    <p class="saved" role="status">${notice}</p><button class="btn" data-action="edit">Mudar o concorrente</button>`;
}

function profileTab({ profile: p, records, editing, notice }: HomeState): string {
  return `${editing ? editor(p) : playerCard(p, records, notice)}
    <fieldset class="look"><legend>Aparência</legend><div class="modes three">${Object.entries(LOOKS).map(([id, label]) =>
      `<label><input type="radio" name="look" value="${id}" ${id === currentLook() ? 'checked' : ''}/>${label}</label>`).join('')}</div></fieldset>
    <p class="note">O perfil fica apenas neste dispositivo.</p>`;
}

function rulesTab(): string {
  return `<h1 tabindex="-1">Regras</h1>
    <p>Responde a ${LADDER.length} perguntas. Antes de começar, escolhes a dificuldade (${Object.values(DIFFICULTIES).join(', ')}) e o tema, ou todos misturados. As perguntas são todas dessa dificuldade e ficam mais puxadas ao longo da partida. Ao tocar numa opção, a resposta fica dada. Cada resposta certa acende uma luz. Se errares, a partida termina e ficas com os pontos da última luz acesa.</p>
    <h2>Ajudas</h2><p>Podes usar cada uma uma vez por partida.</p>
    <dl class="rules"><div><dt>50:50</dt><dd>Elimina duas respostas erradas.</dd></div><div><dt>Público</dt><dd>Mostra os votos de um público simulado. Pode enganar-se.</dd></div><div><dt>Trocar</dt><dd>Muda a pergunta por outra do mesmo nível.</dd></div></dl>
    <h2>Pontos</h2>
    <ol class="ladder" reversed>${LADDER.map((v, i) => `<li><span>${i + 1}</span>${pts(v)} pontos</li>`).reverse().join('')}</ol>
    <p class="note">Os pontos são fictícios e não têm valor em dinheiro.</p>`;
}

/** still: redesenha sem repetir a animação de entrada. */
export function matchView(m: Match, still = false): string {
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
    ? `<section class="feedback ${right ? 'good' : 'bad'}"><h2>${right ? 'Certo!' : 'Não foi desta'}</h2>
      <p>${right ? `Tens ${pts(scoreFor(m.correctCount, LADDER))} pontos.` : `A resposta certa é: ${esc(q.options[q.correctOptionIndex]!).replace(/\.$/, '')}.`} ${esc(q.explanation ?? '')}</p>
      <button class="btn" data-action="next">${right && !last ? 'Próxima pergunta' : 'Ver resultado'}</button></section>`
    : '';
  const mood = right ? 'happy' : revealed ? 'sad' : m.phase === 'submitted' ? 'nervous' : 'ok';
  return `<main class="match studio lights phase-${m.phase} ${revealed ? (right ? 'yes' : 'no') : ''} ${still ? 'still' : ''}"><div class="top"><header><button class="quit" data-action="quit" aria-label="Sair da partida">${ICONS.close}</button>
      <p>Pergunta <strong>${m.index + 1}</strong> de ${m.questions.length}</p><p class="points"><span>Pontos</span> <strong>${pts(scoreFor(m.correctCount, LADDER))}</strong></p></header></div>
    <div class="show" style="--c:${THEME_COLORS[q.category]}"><div class="above"><p class="stake">${revealed ? '' : `<span>Se acertares ficas com</span> <strong>${pts(LADDER[m.index]!)} pontos</strong>`}</p>${SPOT}${mascot(q.category, mood)}</div>
    <div class="tv">${lamps(m.correctCount, m.index, right ? 'on' : revealed ? 'miss' : '')}<div class="ask"><p class="cat"><span class="level ${q.difficulty}">${DIFFICULTIES[q.difficulty]}</span>${THEMES[q.category].label}</p><h1 tabindex="-1" ${q.question.length > 90 ? 'class="long"' : ''}>${esc(q.question)}</h1></div></div></div>
    ${revealed ? '' : helpBar(m)}${m.index === 0 && !revealed ? '<p class="hint">Um toque e a resposta fica dada.</p>' : ''}<div class="options">${options}</div>${feedback}</main>
    <dialog id="quit"><h2>Sair da partida?</h2><p>Esta partida não conta para os recordes.</p>
      <button class="btn" data-action="stay">Continuar a jogar</button><button class="btn quiet" data-action="home">Sair</button></dialog>`;
}

export function resultView(m: Match, player: Look, isRecord: boolean): string {
  const won = m.phase === 'won';
  const mood = won ? 'happy' : 'ok';
  const theme = currentQuestion(m).category;
  const confetti = won ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100};--d:${(i * 13) % 10};--c:${i % 4}"></i>`).join('')}</div>` : '';
  return `<main class="result studio lights ${won ? 'won' : ''}">${confetti}${lamps(m.correctCount, -1, '', won ? 'run' : 'fill')}
    <div class="set">${SPOT}${podium([mascot(theme, mood), avatar(player, mood, 'wave'), mascot(theme === 'musica' ? 'geografia' : 'musica', mood)])}</div>
    <h1 tabindex="-1">${won ? 'Chegaste ao topo!' : 'Fim da partida'}</h1>
    <p class="score">${pts(scoreFor(m.correctCount, LADDER))}<small> pontos</small></p>
    ${isRecord ? '<p class="badge">Novo recorde</p>' : ''}
    <p>Modo ${DIFFICULTIES[currentQuestion(m).difficulty]}. Respostas certas: ${m.correctCount} de ${m.questions.length}</p>
    <button class="btn" data-action="start">Jogar novamente</button><button class="btn quiet" data-action="setup">Mudar tema ou dificuldade</button><button class="btn quiet" data-action="home">Voltar ao início</button></main>`;
}

export function errorView(message: string): string {
  return `<main class="result studio lights"><h1 tabindex="-1">Não foi possível iniciar a partida</h1><p>${esc(message)}</p>
    <button class="btn" data-action="home">Voltar ao início</button></main>`;
}
