import './ui/admin.css';
import * as cloud from './cloud-admin';
import { DIFFICULTIES, THEMES } from './config';
import { applyFixes, editOf, parseFixes, pruneFixes, type Edit, type Fixes } from './game/fixes';
import { validateQuestions } from './game/questions';
import { REASONS, type Reason } from './game/reports';
import type { Difficulty, Level, Question, ThemeId } from './game/types';
import { log } from './log';
import { accountError } from './ui/account-view';
import { esc, ICONS, pts } from './ui/parts';

/** Menu de administração. Só se descarrega ao abrir, e só mostra o que o firestore.rules deixar ler. */
interface Hooks {
  bank: readonly Question[];
  /** Passa a usar estas correções neste dispositivo. */
  apply: (text: string) => void;
}
type Page = 'numeros' | 'assinaladas' | 'perguntas';
const PAGES: Record<Page, string> = { numeros: 'Números', assinaladas: 'Assinaladas', perguntas: 'Perguntas' };
const STATES = { '': 'Todas', off: 'Desligadas', edit: 'Corrigidas' } as const;
const PAGE = 20;

const decimal = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 1 });
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const options = (all: Record<string, string>, now: string) => Object.entries(all).map(([v, label]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${label}</option>`).join('');
const themes = Object.fromEntries(Object.entries(THEMES).map(([id, t]) => [id, t.label]));
const denied = (error: unknown) => (error as { code?: string } | null)?.code === 'permission-denied';

export function openAdmin(app: HTMLElement, { bank, apply }: Hooks): void {
  const byId = new Map(bank.map((q) => [q.id, q]));
  let fixes: Fixes = {};
  let page: Page = 'numeros';
  let numbers: cloud.Numbers | null = null;
  let reports: cloud.Report[] = [];
  let editing: string | null = null;
  let filter = { text: '', category: '', difficulty: '', state: '' };
  let shown = PAGE;
  let busy = false;

  app.innerHTML = `<main class="screen admin"><header><button class="quit" data-tab="perfil" aria-label="Voltar ao perfil">${ICONS.back}</button><h1 tabindex="-1">Administração</h1></header><p class="status" role="status"></p><div class="body"></div></main>`;
  const root = app.querySelector<HTMLElement>('.admin')!;
  const body = root.querySelector<HTMLElement>('.body')!;
  const say = (text: string) => void (root.querySelector('.status')!.textContent = text);
  root.querySelector('h1')!.focus();
  window.scrollTo(0, 0);

  const now = (id: string): Question | undefined => {
    const q = byId.get(id);
    return q && (applyFixes([q], fixes)[0] ?? q);
  };
  const badge = (id: string) => (!Object.hasOwn(fixes, id) ? '' : fixes[id] === null ? '<em class="adm-off">Desligada</em>' : '<em>Corrigida</em>');
  const about = (q: Question) => `${THEMES[q.category].label}, ${DIFFICULTIES[q.difficulty]}, nível ${q.level}`;

  /** Um pedido de cada vez. Sem licença, pede para confirmar a identidade. */
  async function work(how: () => Promise<void>): Promise<void> {
    if (busy) return;
    busy = true;
    root.setAttribute('aria-busy', 'true');
    say('A carregar…');
    try {
      await how();
    } catch (error) {
      log(error);
      if (!root.isConnected) return;
      if (denied(error)) locked();
      else if (String((error as { code?: unknown } | null)?.code).startsWith('auth/')) say(accountError(error));
      else say(navigator.onLine ? 'Não deu. Tenta outra vez.' : 'Sem ligação à internet.');
    } finally {
      busy = false;
      root.removeAttribute('aria-busy');
    }
  }

  function locked(): void {
    say('');
    body.innerHTML = `<section class="adm-lock"><h2>Confirma que és tu</h2><p>Por segurança, este menu pede o Google de 12 em 12 horas.</p><button class="btn" data-do="confirm">Confirmar com o Google</button></section>`;
  }

  const load = async (): Promise<void> => {
    const [n, r, text] = await Promise.all([cloud.numbers(), cloud.reports(), cloud.currentFixes()]);
    [numbers, reports, fixes] = [n, r, parseFixes(text)];
    apply(text);
    say('');
    draw();
  };

  function draw(): void {
    if (!root.isConnected) return;
    body.innerHTML = `<nav class="pages" aria-label="Administração">${Object.entries(PAGES).map(([id, label]) => `<button data-page="${id}" ${id === page ? 'aria-current="page"' : ''}>${label}${id === 'assinaladas' && reports.length ? ` (${reports.length})` : ''}</button>`).join('')}</nav>
      ${editing ? editor(now(editing)!) : { numeros: numbersPage, assinaladas: reportsPage, perguntas: questionsPage }[page]()}`;
  }

  function numbersPage(): string {
    const n = numbers!;
    const list = (title: string, all: cloud.TopPlayer[]) => `<section><h2>${title}</h2>${all.length ? `<ol class="adm-top">${all.map((p) => `<li><span>${esc(p.name || 'Sem nome')}</span><strong>${pts(p.value)}</strong></li>`).join('')}</ol>` : '<p class="note">Ainda não há jogadores.</p>'}</section>`;
    const off = Object.values(fixes).filter((f) => f === null).length;
    return `<dl class="figures"><div><dt>Jogadores com conta</dt><dd>${pts(n.players)}</dd></div><div><dt>Ativos nas últimas 24 horas</dt><dd>${pts(n.day)}</dd></div><div><dt>Ativos nos últimos 7 dias</dt><dd>${pts(n.week)}</dd></div>
      <div><dt>Partidas</dt><dd>${pts(n.games)}</dd></div><div><dt>Partidas por jogador</dt><dd>${decimal.format(n.average)}</dd></div><div><dt>Perguntas ligadas</dt><dd>${pts(bank.length - off)}</dd></div></dl>
      <p class="note">Quem joga sem conta não aparece aqui.</p>
      ${list('Mais pontos', n.points)}${list('Mais partidas', n.busiest)}
      <button class="btn quiet" data-do="reload">Atualizar</button>`;
  }

  function reportsPage(): string {
    if (!reports.length) return '<p class="note">Nenhuma pergunta assinalada.</p>';
    return `<ul class="rows">${reports.map((r) => {
      const q = now(r.id);
      const why = (Object.keys(REASONS) as Reason[]).filter((k) => r[k]).map((k) => `<li>${REASONS[k]}: ${r[k]}</li>`).join('');
      return `<li><p><strong>${q ? esc(q.question) : 'Pergunta que já não existe'}</strong> ${badge(r.id)}</p>${q ? `<p class="note">${about(q)}</p>` : ''}<ul>${why}</ul>
        <div class="pair">${q ? `<button data-do="open" data-id="${esc(r.id)}">Ver e corrigir</button>` : ''}<button data-do="resolve" data-id="${esc(r.id)}">Marcar como resolvida</button></div></li>`;
    }).join('')}</ul>`;
  }

  const found = () => bank.filter((q) => {
    const c = now(q.id)!;
    const has = Object.hasOwn(fixes, q.id);
    return (!filter.category || c.category === filter.category) && (!filter.difficulty || c.difficulty === filter.difficulty)
      && (!filter.state || (has && (fixes[q.id] === null) === (filter.state === 'off')))
      && (!filter.text || plain([c.id, c.question, ...c.options].join(' ')).includes(plain(filter.text)));
  });

  function results(): string {
    const all = found();
    return `<p class="note" role="status">${all.length === 1 ? '1 pergunta' : `${pts(all.length)} perguntas`}</p>
      <ul class="rows">${all.slice(0, shown).map((q) => { const c = now(q.id)!; return `<li><button data-do="open" data-id="${esc(q.id)}"><strong>${esc(c.question)}</strong> ${badge(q.id)}<span class="note">${about(c)}. Certa: ${esc(c.options[c.correctOptionIndex]!)}</span></button></li>`; }).join('')}</ul>
      ${all.length > shown ? '<button class="btn quiet" data-do="more">Mostrar mais</button>' : ''}`;
  }

  function questionsPage(): string {
    return `<div class="filters"><label>Procurar<input id="adm-text" type="search" value="${esc(filter.text)}"/></label>
        <label>Tema<select id="adm-category">${options({ '': 'Todos', ...themes }, filter.category)}</select></label>
        <label>Dificuldade<select id="adm-difficulty">${options({ '': 'Todas', ...DIFFICULTIES }, filter.difficulty)}</select></label>
        <label>Estado<select id="adm-state">${options(STATES, filter.state)}</select></label></div>
      ${Object.keys(fixes).length ? '<button class="btn quiet" data-do="copy">Copiar correções</button>' : ''}<div class="results">${results()}</div>`;
  }

  function editor(q: Question): string {
    const off = Object.hasOwn(fixes, q.id) && fixes[q.id] === null;
    return `<form id="adm-edit" novalidate><h2 tabindex="-1">Corrigir pergunta</h2><p class="note">${esc(q.id)} ${badge(q.id)}</p>
      <label>Pergunta<textarea name="q" rows="3">${esc(q.question)}</textarea></label>
      <fieldset><legend>Respostas. Marca a certa.</legend>${q.options.map((o, i) => `<div class="answer"><input type="radio" name="right" value="${i}" aria-label="A resposta ${i + 1} é a certa" ${i === q.correctOptionIndex ? 'checked' : ''}/><input name="o" aria-label="Resposta ${i + 1}" value="${esc(o)}"/></div>`).join('')}</fieldset>
      <label>Explicação<textarea name="why" rows="2">${esc(q.explanation ?? '')}</textarea></label>
      <div class="filters"><label>Tema<select name="cat">${options(themes, q.category)}</select></label><label>Dificuldade<select name="dif">${options(DIFFICULTIES, q.difficulty)}</select></label><label>Nível<select name="lvl">${options({ 1: '1', 2: '2', 3: '3' }, String(q.level))}</select></label></div>
      <p class="error" role="alert"></p>
      <button class="btn" type="submit">${off ? 'Guardar e ligar' : 'Guardar correção'}</button>
      ${off ? '' : '<button class="btn quiet" type="button" data-do="off">Desligar pergunta</button>'}
      ${Object.hasOwn(fixes, q.id) ? '<button class="btn quiet" type="button" data-do="restore">Repor a original</button>' : ''}
      <button class="btn quiet" type="button" data-do="back">Voltar sem guardar</button></form>`;
  }

  /** Lê outra vez antes de gravar, para não apagar uma correção feita noutro dispositivo. `undefined`: repor a original. */
  const keep = (id: string, fix: Edit | null | undefined, done: string) => work(async () => {
    const latest = parseFixes(await cloud.currentFixes());
    if (fix === undefined) delete latest[id];
    else latest[id] = fix;
    const next = pruneFixes(bank, latest);
    const text = JSON.stringify(next);
    await cloud.writeFixes(text);
    fixes = next;
    apply(text);
    editing = null;
    say(done);
    draw();
  });

  function save(form: HTMLFormElement): void {
    const data = new FormData(form);
    const text = (k: string) => String(data.get(k) ?? '').replace(/\s+/g, ' ').trim();
    const edit = editOf({
      question: text('q'), options: data.getAll('o').map((o) => String(o).replace(/\s+/g, ' ').trim()), correctOptionIndex: Number(data.get('right')),
      explanation: text('why') || undefined, category: text('cat') as ThemeId, difficulty: text('dif') as Difficulty, level: Number(text('lvl')) as Level,
    });
    const problem = validateQuestions([{ id: editing!, ...edit }]).errors[0];
    if (problem) form.querySelector('.error')!.textContent = `Falta corrigir: ${problem.replace(/^.*?: /, '')}.`;
    else void keep(editing!, edit, 'Correção guardada.');
  }

  const go = () => {
    say('');
    draw();
    window.scrollTo(0, 0);
    body.querySelector<HTMLElement>('form h2')?.focus();
  };

  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button');
    if (!button || busy) return;
    const { page: to, do: what, id = '' } = button.dataset;
    if (to) {
      page = to as Page;
      editing = null;
      go();
    } else if (what === 'reload') void work(load);
    else if (what === 'confirm') void work(async () => {
      await cloud.confirmIdentity();
      await load().catch((error: unknown) => {
        if (!denied(error)) throw error;
        say('Esta conta não tem acesso à administração.');
      });
    });
    else if (what === 'open') { editing = id; go(); }
    else if (what === 'back') { editing = null; go(); }
    else if (what === 'more') { shown += PAGE; body.querySelector('.results')!.innerHTML = results(); }
    else if (what === 'off') void keep(editing!, null, 'Pergunta desligada.');
    else if (what === 'restore') void keep(editing!, undefined, 'Voltou à original.');
    else if (what === 'resolve') void work(async () => {
      await cloud.resolve(id);
      reports = reports.filter((r) => r.id !== id);
      say('Marcada como resolvida.');
      draw();
    });
    else if (what === 'copy') navigator.clipboard.writeText(JSON.stringify(fixes, null, 1)).then(() => say('Correções copiadas.'), () => say('O browser não deixou copiar.'));
  });
  const refilter = (event: Event) => {
    const input = event.target as HTMLInputElement;
    if (!input.id.startsWith('adm-') || input.id === 'adm-edit') return;
    filter = { ...filter, [input.id.slice(4)]: input.value };
    shown = PAGE;
    body.querySelector('.results')!.innerHTML = results();
  };
  root.addEventListener('input', refilter);
  root.addEventListener('submit', (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!busy) save(event.target as HTMLFormElement);
  });
  void work(load);
}
