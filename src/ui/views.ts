import { APP_NAME, DIFFICULTIES, LADDER, TAGLINE, THEMES } from '../config';
import { currentQuestion, isCorrect, scoreFor } from '../game/match';
import { AVATARS, NAME_MAX, type Profile } from '../game/profile';
import type { AllRecords, Records } from '../game/records';
import { canUse } from '../game/helps';
import type { Difficulty, Help, Match } from '../game/types';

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
  regras: icon('<path d="M3 20v-5h6v-5h6V5h6v15z"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  metade: icon('<path d="M18 5L6 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
  publico: icon('<path d="M5 20v-7M12 20V4M19 20v-10"/>'),
  trocar: icon('<path d="M4 9h15l-4-4M20 15H5l4 4"/>'),
  ok: icon('<path d="M5 13l5 5L19 7"/>'),
};

const HELPS: [Help, string][] = [['metade', '50:50'], ['publico', 'Público'], ['trocar', 'Trocar']];

function helpBar(m: Match): string {
  return `<div class="helps" role="group" aria-label="Ajudas">${HELPS.map(([id, label]) => {
    const used = m.usedHelps.includes(id);
    return `<button class="help ${used ? 'used' : ''}" data-help="${id}" ${canUse(m, id) ? '' : 'disabled'}>${ICONS[id]}<span>${label}${used ? '<span class="sr-only"> (usada)</span>' : ''}</span></button>`;
  }).join('')}</div>`;
}

/** Escada: a bola está no degrau já conquistado. */
function stairs(reached: number, extra = ''): string {
  const steps = LADDER.map(
    (_, i) => `<i class="${i < reached ? 'on' : ''}" style="--i:${i}">${i === Math.max(0, reached - 1) ? '<b class="ball"></b>' : ''}</i>`,
  ).join('');
  return `<div class="stairs ${extra}" style="--n:${LADDER.length}" aria-hidden="true">${steps}</div>`;
}

function tabBar(active: Tab): string {
  const items: [Tab, string][] = [['jogar', 'Jogar'], ['recordes', 'Recordes'], ['perfil', 'Perfil'], ['regras', 'Regras']];
  return `<nav class="tabs" aria-label="Navegação principal">${items
    .map(([id, label]) => `<button data-tab="${id}" ${id === active ? 'aria-current="page"' : ''}>${ICONS[id]}<span>${label}</span></button>`)
    .join('')}</nav>`;
}

function face(avatar: number): string {
  return `<svg class="face" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="${AVATARS[avatar]!.color}" stroke="#083f3e" stroke-width="2.5"/><circle cx="14" cy="17" r="2.6" fill="#083f3e"/><circle cx="26" cy="17" r="2.6" fill="#083f3e"/><path d="M13 25q7 6 14 0" fill="none" stroke="#083f3e" stroke-width="2.6" stroke-linecap="round"/></svg>`;
}

export interface HomeState {
  records: AllRecords;
  profile: Profile;
  mode: Difficulty;
}

export function homeView(tab: Tab, state: HomeState): string {
  const body = { jogar: playTab, recordes: recordsTab, perfil: profileTab, regras: rulesTab }[tab](state);
  return `<main class="screen tab-${tab}">${body}</main>${tabBar(tab)}`;
}

function playTab({ records, profile: p, mode }: HomeState): string {
  return `<section class="hero"><button class="player" data-tab="perfil">${face(p.avatar)}<span>${p.name ? `Olá, ${esc(p.name)}` : 'Criar perfil'}</span></button>${stairs(LADDER.length, 'climb')}</section>
    <div class="intro"><h1 tabindex="-1">${esc(APP_NAME)}</h1><p class="tagline">${esc(TAGLINE)}</p>
    <fieldset class="modes"><legend class="sr-only">Dificuldade</legend>${Object.entries(DIFFICULTIES).map(([id, label]) =>
      `<label><input type="radio" name="mode" value="${id}" ${id === mode ? 'checked' : ''}/>${label}</label>`).join('')}</fieldset>
    <button class="btn" data-action="start">Jogar</button>
    <p id="best" class="best" role="status">${bestText(records[mode])}</p></div>`;
}

export function bestText(r: Records): string {
  return r.played ? `O teu recorde neste modo: ${pts(r.bestScore)} pontos` : 'Ainda não jogaste neste modo.';
}

function recordsTab({ records }: HomeState): string {
  const rows = (Object.entries(DIFFICULTIES) as [Difficulty, string][]).map(([id, label]) => {
    const r = records[id];
    return `<li><div class="row"><span class="level ${id}">${label}</span><strong>${pts(r.bestScore)}<small> pontos</small></strong></div>
      ${stairs(r.bestCorrect)}<p>${r.played ? `Partidas: ${r.played}. Chegadas ao topo: ${r.won}.` : 'Ainda não jogaste neste modo.'}</p></li>`;
  }).join('');
  return `<h1 tabindex="-1">Recordes</h1><ul class="records">${rows}</ul><p class="note">Guardado apenas neste dispositivo.</p>`;
}

function profileTab({ profile: p }: HomeState): string {
  return `<h1 tabindex="-1">${p.name ? 'O teu perfil' : 'Cria o teu perfil'}</h1>
    <form id="profile" class="profile" novalidate>
      <fieldset><legend>Personagem</legend><div class="avatars">${AVATARS.map(({ label }, i) =>
        `<label><input type="radio" name="avatar" value="${i}" ${i === p.avatar ? 'checked' : ''}/><span class="sr-only">${label}</span>${face(i)}</label>`).join('')}</div></fieldset>
      <div class="field"><label for="name">Nome ou alcunha</label>
        <input id="name" name="name" value="${esc(p.name)}" maxlength="${NAME_MAX}" autocomplete="nickname" aria-describedby="name-error"/>
        <p id="name-error" class="error" role="alert"></p></div>
      <div class="field"><label for="favourite">Tema favorito</label>
        <select id="favourite" name="favourite"><option value="">Nenhum</option>${Object.entries(THEMES).map(([id, label]) =>
          `<option value="${id}" ${id === p.favourite ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
      <button class="btn" type="submit">Guardar perfil</button><p id="saved" class="saved" role="status"></p>
    </form><p class="note">O perfil fica apenas neste dispositivo.</p>`;
}

function rulesTab(): string {
  return `<h1 tabindex="-1">Regras</h1>
    <p>Responde a ${LADDER.length} perguntas de vários temas. Escolhe o modo: ${Object.values(DIFFICULTIES).join(', ')}. As perguntas são todas desse modo e ficam mais puxadas ao longo da partida. Cada resposta certa sobe um degrau. Se errares, a partida termina e ficas com os pontos do último degrau.</p>
    <h2>Ajudas</h2><p>Podes usar cada uma uma vez por partida.</p>
    <dl class="rules"><div><dt>50:50</dt><dd>Elimina duas respostas erradas.</dd></div><div><dt>Público</dt><dd>Mostra os votos de um público simulado. Pode enganar-se.</dd></div><div><dt>Trocar</dt><dd>Muda a pergunta por outra do mesmo nível.</dd></div></dl>
    <h2>Degraus</h2>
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
      else if (i === m.selected) [cls, tag] = ['picked', 'A tua resposta'];
      else if (m.phase !== 'question') cls = 'dim';
      const gone = m.hidden.includes(i);
      const votes = m.poll && !gone ? m.poll[i]! : null;
      if (gone) cls = 'gone';
      if (votes !== null) cls += ' voted';
      const mark = cls === 'right' ? ICONS.ok : cls === 'wrong' ? ICONS.close : 'ABCD'[i];
      return `<button class="option ${cls}" style="--i:${i};--v:${votes ?? 0}%" data-option="${i}" ${m.phase === 'question' && !gone ? '' : 'disabled'}>
        <span class="mark">${mark}</span><span class="text">${esc(text)}</span>${gone ? '<em>Eliminada</em>' : ''}${votes !== null ? `<em>${votes}%</em>` : ''}${tag ? `<em>${tag}</em>` : ''}</button>`;
    })
    .join('');
  const last = m.index === m.questions.length - 1;
  const feedback = revealed
    ? `<section class="feedback ${right ? 'good' : 'bad'}"><h2>${right ? 'Certo!' : 'Não foi desta'}</h2>
      <p>${right ? `Tens ${pts(scoreFor(m.correctCount, LADDER))} pontos.` : `A resposta certa é ${esc(q.options[q.correctOptionIndex]!)}.`} ${esc(q.explanation ?? '')}</p>
      <button class="btn" data-action="next">${right && !last ? 'Próxima pergunta' : 'Ver resultado'}</button></section>`
    : '';
  return `<main class="match phase-${m.phase} ${still ? 'still' : ''}"><header><button class="quit" data-action="quit" aria-label="Sair da partida">${ICONS.close}</button>
      <p>Pergunta ${m.index + 1} de ${m.questions.length}</p><strong>${pts(scoreFor(m.correctCount, LADDER))} pts</strong></header>
    ${stairs(m.correctCount, right ? 'hop' : '')}
    <div class="ask"><p class="cat"><span class="level ${q.difficulty}">${DIFFICULTIES[q.difficulty]}</span>${THEMES[q.category]}</p><h1 tabindex="-1">${esc(q.question)}</h1></div>
    ${revealed ? '' : helpBar(m)}<div class="options">${options}</div>${feedback}</main>
    <dialog id="quit"><h2>Sair da partida?</h2><p>Esta partida não conta para os recordes.</p>
      <button class="btn" data-action="stay">Continuar a jogar</button><button class="btn quiet" data-action="home">Sair</button></dialog>`;
}

export function resultView(m: Match, isRecord: boolean): string {
  const won = m.phase === 'won';
  const confetti = won ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100};--d:${(i * 13) % 10};--c:${i % 4}"></i>`).join('')}</div>` : '';
  return `<main class="result ${won ? 'won' : ''}">${confetti}${stairs(m.correctCount, 'climb')}
    <h1 tabindex="-1">${won ? 'Chegaste ao topo!' : 'Fim da partida'}</h1>
    <p class="score">${pts(scoreFor(m.correctCount, LADDER))}<small> pontos</small></p>
    ${isRecord ? '<p class="badge">Novo recorde</p>' : ''}
    <p>Modo ${DIFFICULTIES[currentQuestion(m).difficulty]}. Respostas certas: ${m.correctCount} de ${m.questions.length}</p>
    <button class="btn" data-action="start">Jogar novamente</button><button class="btn quiet" data-action="home">Voltar ao início</button></main>`;
}

export function errorView(message: string): string {
  return `<main class="result"><h1 tabindex="-1">Não foi possível iniciar a partida</h1><p>${esc(message)}</p>
    <button class="btn" data-action="home">Voltar ao início</button></main>`;
}
