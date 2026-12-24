import '@fontsource-variable/fredoka';
import './ui/styles.css';
import { APP_NAME, DIFFICULTIES, LADDER, LEVEL_PLAN, REVEAL_DELAY_MS, THEMES } from './config';
import { QUESTIONS } from './data/questions';
import { advance, createMatch, currentQuestion, isCorrect, revealAnswer, scoreFor, submitAnswer } from './game/match';
import { drawTheme } from './game/draw';
import { applyHelp } from './game/helps';
import { pickQuestions, readiness, validateQuestions } from './game/questions';
import { ACCESSORIES, CHARACTERS, COLORS, cleanName, loadProfile, nameError, saveProfile, SCENES } from './game/profile';
import { addMatch, fromRecords, levelOf, loadProgress, lockOf, saveProgress, type Part } from './game/progress';
import { addResult, loadRecords, saveRecords } from './game/records';
import type { Difficulty, Help, Match, ThemeId } from './game/types';
import { avatar } from './ui/avatars';
import { setLook } from './ui/look';
import { motionOn, setMotion, startMotion } from './ui/motion';
import { playCut } from './ui/cut';
import { accessoryPicks } from './ui/profile-view';
import { scene } from './ui/scenes';
import { soundButton } from './ui/parts';
import { changeSound, playEffect, setMusic, setSound, soundSettings, startSound, toggleMute, vibrate, type SongName } from './ui/sound';
import { drawnText, MAX_SPINS, spinButtons, spinTo, wheelView, type WheelState } from './ui/wheel';
import { errorView, homeView, matchView, resultView, setupView, type Choice, type Tab } from './ui/views';

const app = document.querySelector<HTMLDivElement>('#app')!;
const live = document.querySelector<HTMLDivElement>('#live')!;
document.title = APP_NAME;

const { valid: pool, errors } = validateQuestions(QUESTIONS);
if (errors.length) console.error('Perguntas inválidas ignoradas:\n' + errors.join('\n'));

let tab: Tab = 'jogar';
let mode: Difficulty = 'facil';
let choice: Choice = null;
/** O tema da partida: o escolhido ou o que saiu na roda. null: todos. */
let theme: ThemeId | null = null;
let wheel: WheelState | null = null;
let match: Match | null = null;
let records = loadRecords();
let profile = loadProfile();
let progress = loadProgress() ?? fromRecords(records, profile);
saveProgress(progress); // Fica já guardado: as peças vestidas antes de haver prémios só se oferecem uma vez.

function show(html: string, focus = 'h1'): void {
  app.innerHTML = html;
  app.querySelector<HTMLElement>(focus)?.focus({ preventScroll: !focus.startsWith('[') });
}

function goHome(next: Tab = 'jogar', { editing = !profile.name, notice = '' } = {}): void {
  match = null;
  wheel = null;
  tab = next;
  show(homeView(tab, { records, profile, progress, editing, notice }));
  setMusic('menu');
  window.scrollTo(0, 0);
}

function submitProfile(form: HTMLFormElement): void {
  const data = new FormData(form);
  const name = String(data.get('name') ?? '');
  const error = nameError(name);
  const input = form.querySelector<HTMLInputElement>('#name')!;
  form.querySelector('#name-error')!.textContent = error ?? '';
  input.setAttribute('aria-invalid', String(error !== null));
  if (error) return input.focus();
  profile = { name: cleanName(name), ...lookIn(form), favourite: (data.get('favourite') as ThemeId) || null };
  goHome('perfil', { notice: saveProfile(profile) ? 'Perfil guardado.' : 'Não foi possível guardar. O perfil dura até fechares o jogo.' });
}

/** O concorrente que está a ser desenhado no formulário. */
function lookIn(form: HTMLFormElement) {
  const data = new FormData(form);
  return { icon: Number(data.get('icon')), color: Number(data.get('color')), extra: Number(data.get('extra')), scene: Number(data.get('scene')) };
}

function refreshLook(form: HTMLFormElement): void {
  const look = lookIn(form);
  form.style.setProperty('--c', COLORS[look.color]!.color);
  form.querySelector('#preview')!.innerHTML = avatar(look, 'ok', 'wave enter');
  form.querySelector('#scene')!.innerHTML = scene(look.scene);
}

/** Os acessórios mostram-se na personagem escolhida. */
function refreshExtras(form: HTMLFormElement): void {
  const box = form.querySelector('#extras')!;
  box.innerHTML = box.querySelector('legend')!.outerHTML + accessoryPicks(lookIn(form), progress);
}

function randomLook(form: HTMLFormElement): void {
  for (const [name, list] of Object.entries({ icon: CHARACTERS, color: COLORS, extra: ACCESSORIES, scene: SCENES })) {
    const open = [...list.keys()].filter((i) => name === 'color' || !lockOf(progress, name as Part, i));
    form.querySelector<HTMLInputElement>(`[name=${name}][value="${open[Math.floor(Math.random() * open.length)]}"]`)!.checked = true;
  }
  refreshLook(form);
  refreshExtras(form);
}

const readyFor = (id: ThemeId | null) => readiness(pool, id, mode, LEVEL_PLAN);

function setup(focus = 'h1'): void {
  match = null;
  wheel = null;
  if (choice && choice !== 'roda' && !readyFor(choice).ready) choice = null;
  setMusic('menu');
  show(setupView({ mode, choice, favourite: profile.favourite, readiness: readyFor }, records), focus);
}

/** Perguntas possíveis nesta partida: um tema ou todos. */
const matchPool = () => (theme ? pool.filter((q) => q.category === theme) : pool);

/** Começa a partida, ou leva primeiro ao tambor. */
function start(): void {
  if (choice === 'roda') return openWheel();
  theme = choice;
  play();
}

function openWheel(): void {
  const themes = (Object.keys(THEMES) as ThemeId[]).filter((id) => readyFor(id).ready);
  if (!themes.length) return play();
  match = null;
  wheel = { mode, themes, front: theme && themes.includes(theme) ? theme : drawTheme(themes), spins: 0 };
  setMusic('menu');
  show(wheelView(wheel));
  window.scrollTo(0, 0);
}

async function spin(): Promise<void> {
  if (!wheel || wheel.spins >= MAX_SPINS) return;
  const root = app.querySelector<HTMLElement>('.wheel')!;
  if (root.classList.contains('busy')) return;
  root.classList.add('busy');
  const { front, themes, spins } = wheel;
  const drawn = drawTheme(themes, [theme, front]); // Decidido já: a animação só o mostra.
  const now: WheelState = { ...wheel, front: drawn, spins: spins + 1 };
  wheel = now;
  root.querySelector('.drawn')!.innerHTML = '<p>A girar…</p>';
  root.querySelector('.spin-buttons')!.innerHTML = '<button class="btn" disabled>Girar</button>';
  setMusic(null);
  vibrate(15);
  await spinTo(root, themes, front, drawn, () => playEffect('tick'));
  if (wheel !== now) return; // O jogador saiu entretanto.
  root.classList.remove('busy');
  playEffect('land');
  vibrate(40);
  setMusic('menu', 1400);
  root.querySelector('.drawn')!.innerHTML = drawnText(drawn, mode);
  root.querySelector('.spin-buttons')!.innerHTML = spinButtons(now.spins);
  root.querySelector<HTMLElement>('.spin-buttons .btn')!.focus({ preventScroll: true });
  live.textContent = `Saiu o tema ${THEMES[drawn].label}.`;
}

/** A música aperta de quatro em quatro perguntas. */
const suspense = (index: number): SongName => (['calma', 'atenta', 'tensa'] as const)[Math.min(2, Math.floor(index / 4))]!;

function play(): void {
  wheel = null;
  live.textContent = '';
  try {
    match = createMatch(pickQuestions(matchPool(), mode, LEVEL_PLAN));
    show(matchView(match));
    setMusic(suspense(0));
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
  setMusic(null);
  playEffect('lock');
  vibrate(20);
  setTimeout(() => {
    if (match !== submitted) return; // O jogador saiu entretanto.
    const quitOpen = app.querySelector<HTMLDialogElement>('#quit')?.open;
    match = revealAnswer(submitted);
    show(matchView(match), '.feedback .btn');
    const good = isCorrect(match);
    playEffect(good ? 'right' : 'wrong');
    vibrate(good ? 30 : [50, 60, 50]);
    // Em ecrãs baixos: primeiro a reação da mascote, depois todas as respostas.
    const revealed = match;
    const calm = !motionOn();
    setTimeout(() => {
      if (match === revealed) window.scrollTo({ top: document.documentElement.scrollHeight, behavior: calm ? 'auto' : 'smooth' });
    }, calm ? 0 : 1100);
    if (quitOpen) app.querySelector<HTMLDialogElement>('#quit')?.showModal();
    const q = currentQuestion(match);
    live.textContent = isCorrect(match) ? 'Resposta certa.' : `Resposta errada. A certa é ${q.options[q.correctOptionIndex]}.`;
  }, REVEAL_DELAY_MS);
}

function help(kind: Help): void {
  if (!match) return;
  try {
    const after = applyHelp(match, kind, matchPool());
    if (after === match) return;
    match = after;
  } catch (error) {
    console.error(error);
    live.textContent = 'Esta ajuda não está disponível.';
    return;
  }
  const before = [...app.querySelectorAll<HTMLElement>('.option')];
  show(matchView(match, kind !== 'trocar'));
  playEffect(({ metade: 'half', publico: 'crowd', trocar: 'swap' } as const)[kind]);
  vibrate(20);
  if (kind === 'metade') playCut(before, app.querySelector<HTMLElement>('.options')!);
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
    const after = addMatch(progress, records, match);
    progress = after.progress;
    if (!saveProgress(progress)) console.warn('Não foi possível guardar o progresso.');
    show(resultView(match, profile, isRecord, progress, after.gains));
    const won = match.phase === 'won';
    const news = after.gains.medals.length > 0 || levelOf(progress.xp) > levelOf(after.gains.before);
    playEffect(won ? 'win' : news ? 'level' : 'end');
    if (won) vibrate([60, 50, 60, 50, 220]);
    else if (news) vibrate(120);
    setMusic('menu', won ? 3200 : 1800);
  } else {
    show(matchView(match));
    playEffect('tap');
    setMusic(suspense(match.index));
  }
  window.scrollTo(0, 0);
}

app.addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (!button) return;
  const { tab: toTab, option, help: helpId, theme: toTheme, action } = button.dataset;
  // Os que têm som próprio não levam o toque.
  if (!option && !helpId && !['next', 'spin', 'mute'].includes(action ?? '')) playEffect('tap');
  if (toTab) goHome(toTab as Tab);
  else if (option) answer(Number(option));
  else if (helpId) help(helpId as Help);
  else if (toTheme) {
    choice = toTheme as ThemeId;
    setup();
    window.scrollTo(0, 0);
  }
  else if (action === 'setup') {
    setup();
    window.scrollTo(0, 0);
  } else if (action === 'edit') goHome('perfil', { editing: true });
  else if (action === 'random') randomLook(button.closest('form')!);
  else if (action === 'start') start();
  else if (action === 'spin') void spin();
  else if (action === 'play-drawn' && wheel) {
    theme = wheel.front;
    play();
  } else if (action === 'mute') {
    changeSound(toggleMute(soundSettings()));
    playEffect('tap');
    button.outerHTML = soundButton();
    app.querySelector<HTMLElement>('.sound')?.focus();
  }
  else if (action === 'next') next();
  else if (action === 'home') goHome();
  else if (action === 'quit') app.querySelector<HTMLDialogElement>('#quit')?.showModal();
  else if (action === 'stay') app.querySelector<HTMLDialogElement>('#quit')?.close();
});

app.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.name === 'mode' && Object.hasOwn(DIFFICULTIES, input.value)) {
    mode = input.value as Difficulty;
    setup('[name=mode]:checked'); // Os temas abertos mudam com a dificuldade.
  } else if (input.name === 'look') setLook(input.value);
  else if (input.name === 'motion') setMotion(input.checked);
  else if (input.name === 'sound') {
    changeSound(setSound(soundSettings(), input.value as 'music' | 'effects' | 'vibration', input.checked));
    if (input.value === 'effects') playEffect('right');
    if (input.value === 'vibration') vibrate(60);
  } else if (input.name === 'theme') choice = (input.value as Choice) || null;
  else if (input.name === 'color' || input.name === 'icon' || input.name === 'extra' || input.name === 'scene') {
    refreshLook(input.form!);
    if (input.name === 'icon') refreshExtras(input.form!);
  }
});

app.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.id === 'name') app.querySelector('#plate')!.textContent = cleanName(input.value) || 'O teu nome';
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  submitProfile(event.target as HTMLFormElement);
});
startMotion();
startSound();
goHome();
