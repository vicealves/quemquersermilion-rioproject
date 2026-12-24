import { APP_NAME, LADDER, TAGLINE } from '../config';
import { currentQuestion, isCorrect, scoreFor } from '../game/match';
import type { Records } from '../game/records';
import { canUse } from '../game/helps';
import type { Help, Match } from '../game/types';

export type Tab = 'jogar' | 'recordes' | 'regras';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pts = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
const icon = (d: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

const ICONS = {
  jogar: icon('<path d="M7 4.5v15l12-7.5z"/>'),
  recordes: icon('<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.5 5M17 6h3c0 3-1 5-3.5 5M12 15v5M8 20h8"/>'),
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
  return `<div class="stairs ${extra}" aria-hidden="true">${steps}</div>`;
}

function tabBar(active: Tab): string {
  const items: [Tab, string][] = [['jogar', 'Jogar'], ['recordes', 'Recordes'], ['regras', 'Como jogar']];
  return `<nav class="tabs" aria-label="Navegação principal">${items
    .map(([id, label]) => `<button data-tab="${id}" ${id === active ? 'aria-current="page"' : ''}>${ICONS[id]}<span>${label}</span></button>`)
    .join('')}</nav>`;
}

export function homeView(tab: Tab, r: Records): string {
  const body = { jogar: playTab, recordes: recordsTab, regras: rulesTab }[tab](r);
  return `<main class="screen tab-${tab}">${body}</main>${tabBar(tab)}`;
}

function playTab(r: Records): string {
  return `<section class="hero">${stairs(LADDER.length, 'climb')}</section>
    <div class="intro"><h1 tabindex="-1">${esc(APP_NAME)}</h1><p>${esc(TAGLINE)}</p>
    <button class="btn" data-action="start">Jogar</button>
    ${r.played ? `<p class="best">O teu recorde: <strong>${pts(r.bestScore)} pontos</strong></p>` : ''}</div>`;
}

function recordsTab(r: Records): string {
  if (!r.played)
    return `<h1 tabindex="-1">Recordes</h1><div class="empty">${stairs(0)}<p>Ainda não jogaste nenhuma partida. O teu melhor resultado vai aparecer aqui.</p>
      <button class="btn" data-action="start">Jogar a primeira</button></div>`;
  return `<h1 tabindex="-1">Recordes</h1><section class="record"><p>Melhor pontuação</p><strong>${pts(r.bestScore)}</strong>${stairs(r.bestCorrect)}</section>
    <dl class="stats"><div><dt>Partidas jogadas</dt><dd>${r.played}</dd></div><div><dt>Escadas completas</dt><dd>${r.won}</dd></div>
    <div><dt>Mais respostas certas</dt><dd>${r.bestCorrect} de ${LADDER.length}</dd></div></dl>
    <p class="note">Guardado apenas neste dispositivo.</p>`;
}

function rulesTab(r: Records): string {
  return `<h1 tabindex="-1">Como jogar</h1>
    <p>Responde a ${LADDER.length} perguntas, cada vez mais difíceis. Cada resposta certa sobe um degrau. Se errares, a partida termina e ficas com os pontos do último degrau.</p>
    <h2>Ajudas</h2><p>Podes usar cada uma uma vez por partida.</p>
    <dl class="rules"><div><dt>50:50</dt><dd>Elimina duas respostas erradas.</dd></div><div><dt>Público</dt><dd>Mostra os votos de um público simulado. Pode enganar-se.</dd></div><div><dt>Trocar</dt><dd>Muda a pergunta por outra da mesma dificuldade.</dd></div></dl>
    <h2>Degraus</h2>
    <ol class="ladder" reversed>${LADDER.map((v, i) => `<li class="${i < r.bestCorrect ? 'on' : ''}"><span>${i + 1}</span>${pts(v)} pontos${i < r.bestCorrect ? '<em>Alcançado</em>' : ''}</li>`).reverse().join('')}</ol>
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
    <div class="ask"><p class="cat">${esc(q.category)}</p><h1 tabindex="-1">${esc(q.question)}</h1></div>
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
    <p>Respostas certas: ${m.correctCount} de ${m.questions.length}</p>
    <button class="btn" data-action="start">Jogar novamente</button><button class="btn quiet" data-action="home">Voltar ao início</button></main>`;
}

export function errorView(message: string): string {
  return `<main class="result"><h1 tabindex="-1">Não foi possível iniciar a partida</h1><p>${esc(message)}</p>
    <button class="btn" data-action="home">Voltar ao início</button></main>`;
}
