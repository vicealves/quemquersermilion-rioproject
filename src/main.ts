import '@fontsource-variable/fredoka';
import './ui/styles.css';
import { APP_NAME, DIFFICULTIES, LADDER, LEVEL_PLAN, REVEAL_DELAY_MS } from './config';
import { QUESTIONS } from './data/questions';
import { advance, createMatch, currentQuestion, isCorrect, revealAnswer, scoreFor, submitAnswer } from './game/match';
import { applyHelp } from './game/helps';
import { pickQuestions, validateQuestions } from './game/questions';
import { AVATARS, cleanName, loadProfile, nameError, saveProfile } from './game/profile';
import { addResult, loadRecords, saveRecords } from './game/records';
import type { Difficulty, Help, Match, ThemeId } from './game/types';
import { bestText, errorView, homeView, matchView, resultView, type Tab } from './ui/views';

const app = document.querySelector<HTMLDivElement>('#app')!;
const live = document.querySelector<HTMLDivElement>('#live')!;
document.title = APP_NAME;

const { valid: pool, errors } = validateQuestions(QUESTIONS);
if (errors.length) console.error('Perguntas inválidas ignoradas:\n' + errors.join('\n'));

let tab: Tab = 'jogar';
let mode: Difficulty = 'facil';
let match: Match | null = null;
let records = loadRecords();
let profile = loadProfile();

function show(html: string, focus = 'h1'): void {
  app.innerHTML = html;
  app.querySelector<HTMLElement>(focus)?.focus({ preventScroll: focus === 'h1' });
}

function goHome(next: Tab = 'jogar'): void {
  match = null;
  tab = next;
  show(homeView(tab, { records, profile, mode }));
  window.scrollTo(0, 0);
}

/** A bola da escada tem a cor da personagem. */
function paintBall(): void {
  document.documentElement.style.setProperty('--ball', AVATARS[profile.avatar]!.color);
}

function submitProfile(form: HTMLFormElement): void {
  const data = new FormData(form);
  const name = String(data.get('name') ?? '');
  const error = nameError(name);
  const input = form.querySelector<HTMLInputElement>('#name')!;
  const saved = form.querySelector('#saved')!;
  form.querySelector('#name-error')!.textContent = error ?? '';
  input.setAttribute('aria-invalid', String(error !== null));
  saved.textContent = '';
  if (error) return input.focus();
  profile = { name: cleanName(name), avatar: Number(data.get('avatar')), favourite: (data.get('favourite') as ThemeId) || null };
  input.value = profile.name;
  paintBall();
  saved.textContent = saveProfile(profile) ? 'Perfil guardado.' : 'Não foi possível guardar. O perfil dura até fechares o jogo.';
}

function start(): void {
  try {
    match = createMatch(pickQuestions(pool, mode, LEVEL_PLAN));
    show(matchView(match));
    window.scrollTo(0, 0);
  } catch (error) {
    console.error(error);
    match = null;
    show(errorView(error instanceof Error ? error.message : 'Erro desconhecido.'));
  }
}

function answer(option: number): void {
  if (!match) return;
  const submitted = submitAnswer(match, option);
  if (submitted === match) return;
  match = submitted;
  show(matchView(match));
  setTimeout(() => {
    if (match !== submitted) return; // O jogador saiu entretanto.
    const quitOpen = app.querySelector<HTMLDialogElement>('#quit')?.open;
    match = revealAnswer(submitted);
    show(matchView(match), '.feedback .btn');
    if (quitOpen) app.querySelector<HTMLDialogElement>('#quit')?.showModal();
    const q = currentQuestion(match);
    live.textContent = isCorrect(match) ? 'Resposta certa.' : `Resposta errada. A certa é ${q.options[q.correctOptionIndex]}.`;
  }, REVEAL_DELAY_MS);
}

function help(kind: Help): void {
  if (!match) return;
  try {
    const after = applyHelp(match, kind, pool);
    if (after === match) return;
    match = after;
  } catch (error) {
    console.error(error);
    live.textContent = 'Esta ajuda não está disponível.';
    return;
  }
  show(matchView(match, kind !== 'trocar'));
  live.textContent = { metade: 'Duas respostas erradas eliminadas.', publico: 'O público votou.', trocar: 'Pergunta trocada.' }[kind];
}

function next(): void {
  if (!match) return;
  const after = advance(match);
  if (after === match) return;
  match = after;
  live.textContent = '';
  if (match.phase === 'won' || match.phase === 'lost') {
    const score = scoreFor(match.correctCount, LADDER);
    const isRecord = score > records[mode].bestScore;
    records = { ...records, [mode]: addResult(records[mode], { score, correct: match.correctCount, won: match.phase === 'won' }) };
    if (!saveRecords(records)) console.warn('Não foi possível guardar o recorde.');
    show(resultView(match, isRecord));
  } else show(matchView(match));
  window.scrollTo(0, 0);
}

app.addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (!button) return;
  const { tab: toTab, option, help: helpId, action } = button.dataset;
  if (toTab) goHome(toTab as Tab);
  else if (option) answer(Number(option));
  else if (helpId) help(helpId as Help);
  else if (action === 'start') start();
  else if (action === 'next') next();
  else if (action === 'home') goHome();
  else if (action === 'quit') app.querySelector<HTMLDialogElement>('#quit')?.showModal();
  else if (action === 'stay') app.querySelector<HTMLDialogElement>('#quit')?.close();
});

app.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.name !== 'mode' || !Object.hasOwn(DIFFICULTIES, input.value)) return;
  mode = input.value as Difficulty;
  app.querySelector('#best')!.textContent = bestText(records[mode]);
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  submitProfile(event.target as HTMLFormElement);
});

paintBall();
goHome();
