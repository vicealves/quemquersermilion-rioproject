import { DIFFICULTIES, LEVEL_PLAN, THEMES } from '../src/config.ts';
import { readiness } from '../src/game/questions.ts';
import type { Difficulty, Level, Question, ThemeId } from '../src/game/types.ts';

const PAGE = 10;
const root = document.querySelector<HTMLElement>('#review')!;
let drafts: Question[] = [];
let approved: Question[] = [];
let theme = '';
let difficulty = '';
let message = '';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const options = (all: [string, string][], now: string) => all.map(([v, l]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${l}</option>`).join('');
const LEVELS: [string, string][] = [['1', 'Nível 1'], ['2', 'Nível 2'], ['3', 'Nível 3']];
const modes = Object.entries(DIFFICULTIES);
const shown = () => drafts.filter((q) => (!theme || q.category === theme) && (!difficulty || q.difficulty === difficulty));

async function send(body?: object): Promise<void> {
  const response = await fetch('/api/rascunhos', body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  ({ drafts, approved } = data);
}

function card(q: Question): string {
  const item = /^wikidata:[^:]+:(Q\d+)$/.exec(q.source ?? '')?.[1];
  return `<form data-id="${esc(q.id)}"><input class="q" name="question" aria-label="Pergunta" value="${esc(q.question)}"/>
    <div class="opts">${q.options.map((o, i) => `<input name="option" aria-label="${i === 0 ? 'Resposta certa' : `Resposta errada ${i}`}" value="${esc(o)}"/>`).join('')}</div>
    <input name="explanation" aria-label="Explicação" placeholder="Explicação (opcional)" value="${esc(q.explanation ?? '')}"/>
    <div class="foot">${item ? `<a href="https://www.wikidata.org/wiki/${item}" target="_blank" rel="noreferrer">Ver facto na Wikidata</a>` : '<span>Escrita por IA: confirma o facto</span>'}
      <select name="category" aria-label="Tema">${options(Object.entries(THEMES).map(([k, t]) => [k, t.label]), q.category)}</select>
      <select name="difficulty" aria-label="Dificuldade">${options(modes, q.difficulty)}</select>
      <select name="level" aria-label="Nível">${options(LEVELS, String(q.level))}</select>
      <button type="button" class="no" data-do="rejeitar">Rejeitar</button><button type="submit" class="yes">Aprovar</button></div></form>`;
}

function render(): void {
  const list = shown();
  const count = (id: string) => drafts.filter((q) => q.category === id).length;
  const progress = theme
    ? modes.map(([id, label]) => { const r = readiness(approved, theme as ThemeId, id as Difficulty, LEVEL_PLAN); return `${label}: ${r.ready ? 'aberto' : `${r.have} de ${r.need}`}`; }).join(' · ')
    : 'Escolhe um tema para veres quanto falta para o abrir no jogo.';
  root.innerHTML = `<a class="back" href="/">Voltar ao jogo</a><h1>Rever perguntas</h1><p>Por rever: ${drafts.length}. Aprovadas: ${approved.length}. A primeira resposta (verde) é a certa; o jogo baralha.</p>
    <div class="bar"><label>Tema<select id="theme">${options([['', `Todos (${drafts.length})`], ...Object.entries(THEMES).map(([k, t]): [string, string] => [k, `${t.label} (${count(k)})`])], theme)}</select></label>
      <label>Dificuldade<select id="difficulty">${options([['', 'Todas'], ...modes], difficulty)}</select></label>
      ${list.length ? `<button type="button" data-do="ia">Rever estas com IA</button><button type="button" class="yes" data-do="todas">Aprovar as ${Math.min(PAGE, list.length)} visíveis</button>` : ''}</div>
    <p>${progress}</p><p id="msg" role="alert">${esc(message)}</p>
    ${list.slice(0, PAGE).map(card).join('') || '<p>Nada por rever aqui. Cria mais com «npm run gerar».</p>'}`;
}

/** Lê o cartão como está no ecrã, com as correções feitas à mão. */
function fromForm(form: HTMLFormElement): Question {
  const data = new FormData(form);
  const { explanation: _, ...base } = drafts.find((q) => q.id === form.dataset.id)!;
  const text = (k: string) => String(data.get(k)).trim();
  return { ...base, question: text('question'), options: data.getAll('option').map((o) => String(o).trim()), category: text('category') as ThemeId,
    difficulty: text('difficulty') as Difficulty, level: Number(text('level')) as Level, ...(text('explanation') && { explanation: text('explanation') }) };
}

async function act(work: () => Promise<void>): Promise<void> {
  message = '';
  try {
    await work();
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  render();
}

async function approve(forms: HTMLFormElement[]): Promise<void> {
  const edited = forms.map(fromForm);
  for (const question of edited) {
    const before = drafts.find((q) => q.id === question.id);
    if (JSON.stringify(before) !== JSON.stringify(question)) await send({ action: 'editar', question });
  }
  await send({ action: 'aprovar', ids: edited.map((q) => q.id) });
}

root.addEventListener('submit', (event) => {
  event.preventDefault();
  void act(() => approve([event.target as HTMLFormElement]));
});
root.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('[data-do]');
  if (button?.dataset.do === 'rejeitar') void act(() => send({ action: 'rejeitar', ids: [button.closest('form')!.dataset.id] }));
  if (button?.dataset.do === 'ia') {
    button.disabled = true;
    button.textContent = 'A IA está a rever…';
    void act(() => send({ action: 'ia', ids: shown().slice(0, PAGE).map((q) => q.id) }));
  }
  if (button?.dataset.do === 'todas') void act(() => approve([...root.querySelectorAll('form')]));
});
root.addEventListener('change', (event) => {
  const select = event.target as HTMLSelectElement;
  if (select.id === 'theme') theme = select.value;
  else if (select.id === 'difficulty') difficulty = select.value;
  else return;
  render();
});
void act(() => send());
