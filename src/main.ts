import '@fontsource-variable/fredoka';
import '@fontsource/caprasimo/latin-400.css';
import './ui/styles.css';
import { APP_NAME, DIFFICULTIES, LADDER, LEVEL_PLAN, REVEAL_DELAY_MS, THEMES } from './config';
import { QUESTIONS } from './data/questions';
import { advance, createMatch, currentQuestion, isCorrect, revealAnswer, scoreFor, submitAnswer } from './game/match';
import { beginDaily, dailyDifficulty, dailyQuestions, dayOf, EMPTY_DAILY, loadDaily, playedToday, saveDaily, streakOf, weekTheme } from './game/calendar';
import { drawTheme } from './game/draw';
import { applyHelp } from './game/helps';
import { applyFixes, fixesAreOld, loadFixes, parseFixes, saveFixes } from './game/fixes';
import { rememberReport, reported, type Reason } from './game/reports';
import { NotEnoughQuestionsError, pickQuestions, readiness, validateQuestions } from './game/questions';
import { log } from './log';
import { ACCESSORIES, CHARACTERS, COLORS, cleanName, EMPTY_PROFILE, loadProfile, nameError, saveProfile, SCENES } from './game/profile';
import { addMatch, EMPTY_PROGRESS, fromRecords, levelOf, loadProgress, lockOf, saveProgress, type Part } from './game/progress';
import { aimQuestion, EMPTY_RANKED, loadRanked, rankedMatch, saveRanked, settle, settleOpen, stakes, valueOf, type Ranked } from './game/ranked';
import { addResult, EMPTY_RECORDS, loadRecords, saveRecords, type AllRecords } from './game/records';
import type { Difficulty, Help, Match, Question, ThemeId } from './game/types';
import type { Game } from './game/save';
import { createAccount } from './account';
import { accountError, accountView, openInvite, type AccountMode } from './ui/account-view';
import { openReport } from './ui/report';
import { openLegal, type LegalId } from './ui/legal';
import { avatar } from './ui/avatars';
import { feedbackText, sendFeedback } from './ui/feedback';
import { setLook } from './ui/look';
import { motionOn, setMotion, startMotion } from './ui/motion';
import { playCut } from './ui/cut';
import { accessoryPicks } from './ui/profile-view';
import { scene } from './ui/scenes';
import { soundButton } from './ui/parts';
import { changeSound, playEffect, setMusic, setSound, soundSettings, startSound, toggleMute, vibrate, type SongName } from './ui/sound';
import { drawnText, MAX_SPINS, spinButtons, spinTo, wheelView, type WheelState } from './ui/wheel';
import { dailyGate, errorView, homeView, matchView, rankedGate, rankedResult, resultView, setupView, type Choice, type RankView, type Tab } from './ui/views';

const app = document.querySelector<HTMLDivElement>('#app')!;
const live = document.querySelector<HTMLDivElement>('#live')!;
document.title = APP_NAME;

const { valid: bank, errors } = validateQuestions(QUESTIONS);
/** Correções feitas na administração, as últimas que este dispositivo recebeu. */
let fixesAt = loadFixes().at;
let pool = applyFixes(bank, parseFixes(loadFixes().text));
if (errors.length) log('Perguntas inválidas ignoradas:\n' + errors.join('\n'));

let tab: Tab = 'jogar';
let mode: Difficulty = 'facil';
let choice: Choice = null;
/** O tema da partida: o escolhido ou o que saiu na roda. null: todos. */
let theme: ThemeId | null = null;
let wheel: WheelState | null = null;
let match: Match | null = null;
let kind: 'livre' | 'dia' | 'liga' = 'livre';
let records = loadRecords();
let profile = loadProfile();
let progress = loadProgress() ?? fromRecords(records, profile);
saveProgress(progress); // Fica já guardado: as peças vestidas antes de haver prémios só se oferecem uma vez.
let daily = loadDaily();
let ranked = loadRanked();
/** Nesta partida competitiva: pontos à entrada, valores da pergunta atual e perguntas trocadas. */
let rankStart = 0;
let rank: RankView | null = null;
let dropped: Question[] = [];
keepRanked(settleOpen(ranked)); // O jogo fechou a meio de uma pergunta.

function keepRanked(next: Ranked): void {
  if (next === ranked) return;
  ranked = next;
  if (!saveRanked(ranked)) log('Não foi possível guardar os pontos.');
}

const playing = () => match !== null && ['question', 'submitted', 'revealed'].includes(match.phase);

const account = createAccount({
  game: () => ({ profile, records, progress, ranked, daily }),
  apply: useGame,
  busy: playing,
  refresh: refreshHome,
  fixesDue: () => fixesAreOld(fixesAt, Date.now()),
  fixes: useFixes,
  reset: () => useGame({
    profile: EMPTY_PROFILE, progress: EMPTY_PROGRESS, ranked: EMPTY_RANKED, daily: EMPTY_DAILY,
    records: Object.fromEntries(Object.keys(DIFFICULTIES).map((d) => [d, EMPTY_RECORDS])) as AllRecords,
  }),
});

function useFixes(text: string): void {
  fixesAt = Date.now();
  pool = applyFixes(bank, parseFixes(text));
  saveFixes(text, fixesAt);
}

function useGame(game: Game): void {
  ({ profile, records, progress, ranked, daily } = game);
  if (![saveProfile(profile), saveRecords(records), saveProgress(progress), saveRanked(ranked), saveDaily(daily)].every(Boolean)) log('Não foi possível guardar os dados da conta.');
}

/** Redesenha o separador aberto, sem estragar o que o jogador esteja a escrever nem fechar uma pergunta aberta. */
function refreshHome(): void {
  const form = app.querySelector<HTMLFormElement>('#profile');
  if (!app.querySelector('.tabs') || app.querySelector('dialog[open]') || form?.dataset.touched) return;
  const top = window.scrollY;
  goHome(tab, form && profile.name && form.dataset.editing ? { editing: true } : {});
  window.scrollTo(0, top);
}

const today = () => dayOf(new Date());
const todayState = () => ({ done: playedToday(daily, today()), correct: daily.correct, streak: streakOf(daily, today()) });
/** Larga a partida atual. No Competitivo, a pergunta aberta conta como errada. */
function dropMatch(): void {
  const counted = playing() && kind !== 'livre'; // Sair a meio também conta para a conta.
  match = null;
  rank = null;
  keepRanked(settleOpen(ranked));
  if (counted) saveOnline();
}

/** Uma escrita na conta, se houver sessão: só no fim de uma partida ou ao mudar o perfil. */
function saveOnline(): void {
  account.changed();
  account.sync();
}
const drawMatch = (m: Match, still = false) => matchView(m, still, rank, kind === 'dia', account.state.status !== 'dentro' ? null : reported().includes(currentQuestion(m).id) ? 'feita' : 'sim');

function show(html: string, focus = 'h1'): void {
  app.innerHTML = html;
  app.querySelector<HTMLElement>(focus)?.focus({ preventScroll: !focus.startsWith('[') });
}

function goHome(next: Tab = 'jogar', { editing = !profile.name, notice = '' } = {}): void {
  dropMatch();
  wheel = null;
  tab = next;
  show(homeView(tab, { records, profile, progress, editing, notice, ranked, today: todayState(), account: account.state }));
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
  saveOnline();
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
  dropMatch();
  wheel = null;
  if (choice && choice !== 'roda' && !readyFor(choice).ready) choice = null;
  setMusic('menu');
  show(setupView({ mode, choice, favourite: profile.favourite, week: weekTheme(today()), readiness: readyFor }, records), focus);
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
  dropMatch();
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

function openGate(html: string): void {
  dropMatch();
  setMusic('menu');
  show(html);
  window.scrollTo(0, 0);
}

function playDaily(): void {
  const day = today();
  if (playedToday(daily, day)) return openGate(dailyGate(todayState(), dailyDifficulty(day)));
  theme = null;
  play('dia', () => {
    const m = createMatch(dailyQuestions(bank, day, pool));
    daily = beginDaily(daily, day);
    account.changed(); // Fica marcado já, para o caso de o jogo fechar a meio. Envia-se no fim.
    if (!saveDaily(daily)) log('Não foi possível guardar o desafio do dia.');
    return m;
  });
}

function playRanked(): void {
  theme = null;
  dropMatch();
  play('liga', () => {
    const m = rankedMatch(pool, ranked.points);
    rankStart = ranked.points;
    dropped = [];
    account.changed();
    keepRanked({ ...ranked, played: ranked.played + 1 });
    aim(m);
    return m;
  });
}

/** Mostra quanto vale a pergunta, e deixa-a aberta até haver resposta. */
function aim(m: Match): void {
  const value = valueOf(currentQuestion(m));
  rank = { points: ranked.points, change: 0, ...stakes(ranked, value, m.helped) };
  keepRanked({ ...ranked, open: value });
}

function play(as: typeof kind = 'livre', make = () => createMatch(pickQuestions(matchPool(), mode, LEVEL_PLAN))): void {
  dropMatch();
  kind = as;
  wheel = null;
  live.textContent = '';
  try {
    match = make();
    show(drawMatch(match));
    setMusic(suspense(0));
    window.scrollTo(0, 0);
  } catch (error) {
    log(error);
    dropMatch();
    show(errorView(error instanceof NotEnoughQuestionsError ? error.message : 'Tenta outra vez. Se continuar, fecha e abre o jogo.'));
  }
}

function answer(option: number): void {
  if (!match) return;
  const submitted = submitAnswer(match, option);
  if (submitted === match) return;
  match = submitted;
  show(drawMatch(match));
  if (kind === 'liga') keepRanked(settle(ranked, valueOf(currentQuestion(match)), isCorrect(match), match.helped)); // Já conta, mesmo que feche o jogo agora.
  setMusic(null);
  playEffect('lock');
  vibrate(20);
  setTimeout(() => {
    if (match !== submitted) return; // O jogador saiu entretanto.
    const quitOpen = app.querySelector<HTMLDialogElement>('#quit')?.open;
    match = revealAnswer(submitted);
    if (rank) rank = { ...rank, points: ranked.points, change: ranked.points - rank.points };
    if (kind === 'dia') saveDaily((daily = { ...daily, correct: match.correctCount }));
    show(drawMatch(match), '.feedback .btn');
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

function help(kindOfHelp: Help): void {
  if (!match) return;
  try {
    const after = applyHelp(match, kindOfHelp, matchPool());
    if (after === match) return;
    if (kind === 'liga' && kindOfHelp === 'trocar') dropped.push(currentQuestion(match));
    match = after;
    if (kind === 'liga') aim(match);
  } catch (error) {
    log(error);
    live.textContent = 'Esta ajuda não está disponível.';
    return;
  }
  const before = [...app.querySelectorAll<HTMLElement>('.option')];
  show(drawMatch(match, kindOfHelp !== 'trocar'));
  playEffect(({ metade: 'half', publico: 'crowd', trocar: 'swap' } as const)[kindOfHelp]);
  vibrate(20);
  if (kindOfHelp === 'metade') playCut(before, app.querySelector<HTMLElement>('.options')!);
  live.textContent = { metade: 'Duas respostas erradas eliminadas.', publico: 'O público votou.', trocar: 'Pergunta trocada.' }[kindOfHelp];
}

function next(): void {
  if (!match) return;
  const after = advance(match);
  if (after === match) return;
  match = after;
  live.textContent = '';
  if (match.phase === 'done') {
    const { progress: grown, gains } = addMatch(progress, records, match, weekTheme(today()));
    progress = grown;
    if (!saveProgress(progress)) log('Não foi possível guardar o progresso.');
    show(rankedResult(match, profile, rankStart, ranked, progress, gains));
    playEffect(ranked.points > rankStart ? 'level' : 'end');
    setMusic('menu', 1800);
    saveOnline();
  } else if (match.phase === 'won' || match.phase === 'lost') {
    const score = scoreFor(match.correctCount, LADDER);
    const { difficulty } = currentQuestion(match);
    const isRecord = score > records[difficulty].bestScore;
    records = { ...records, [difficulty]: addResult(records[difficulty], { score, correct: match.correctCount, won: match.phase === 'won' }) };
    if (!saveRecords(records)) log('Não foi possível guardar o recorde.');
    const after = addMatch(progress, records, match, weekTheme(today()));
    progress = after.progress;
    if (!saveProgress(progress)) log('Não foi possível guardar o progresso.');
    show(resultView(match, profile, isRecord, progress, after.gains, kind === 'dia' ? daily.streak : 0));
    const won = match.phase === 'won';
    const news = after.gains.medals.length > 0 || levelOf(progress.xp) > levelOf(after.gains.before);
    playEffect(won ? 'win' : news ? 'level' : 'end');
    if (won) vibrate([60, 50, 60, 50, 220]);
    else if (news) vibrate(120);
    setMusic('menu', won ? 3200 : 1800);
    saveOnline();
  } else {
    if (kind === 'liga') {
      match = aimQuestion(match, pool, ranked.points, dropped);
      aim(match);
    }
    show(drawMatch(match));
    playEffect('tap');
    setMusic(suspense(match.index));
  }
  window.scrollTo(0, 0);
}

/** O menu só se descarrega aqui. Abrir não dá licença nenhuma: isso é com o firestore.rules. */
async function adminMenu(): Promise<void> {
  await ask('#logout-error', async () => {
    const { openAdmin } = await import('./admin');
    dropMatch();
    openAdmin(app, { bank, apply: useFixes });
  });
}

async function sendReport(button: HTMLButtonElement): Promise<void> {
  const box = button.closest('dialog')!;
  const buttons = box.querySelectorAll('button');
  if (!match) return box.close();
  const { id } = currentQuestion(match);
  buttons.forEach((b) => (b.disabled = true));
  try {
    await account.report(id, button.dataset.reason as Reason);
    rememberReport(id);
    box.close();
    const flag = app.querySelector<HTMLButtonElement>('.flag');
    if (flag && match && currentQuestion(match).id === id) {
      flag.disabled = true;
      flag.setAttribute('aria-label', 'Pergunta assinalada');
    }
    live.textContent = 'Obrigado. Vamos rever esta pergunta.';
  } catch (error) {
    log(error);
    buttons.forEach((b) => (b.disabled = false));
    box.querySelector('.error')!.textContent = 'Não deu para enviar. Tenta outra vez.';
  }
}

function openAccount(as: AccountMode): void {
  dropMatch();
  account.prepare();
  show(accountView(as));
  window.scrollTo(0, 0);
}

/** Corre um pedido à conta: um de cada vez, com o erro escrito no próprio ecrã. */
async function ask(errorBox: string, work: () => Promise<void>): Promise<void> {
  const root = app.firstElementChild!;
  if (root.hasAttribute('data-wait')) return;
  const say = (text: string) => {
    const box = app.querySelector(errorBox);
    if (!box) return;
    box.textContent = text;
    box.classList.remove('good');
  };
  say('');
  root.setAttribute('data-wait', '');
  root.setAttribute('aria-busy', 'true');
  try {
    await work();
  } catch (error) {
    say(accountError(error));
  } finally {
    root.removeAttribute('data-wait');
    root.removeAttribute('aria-busy');
  }
}

/** Depois de entrar. Se o jogador já saiu deste ecrã, não o puxa para o Perfil. */
async function entering(how: () => Promise<boolean>): Promise<void> {
  const root = app.firstElementChild;
  const saved = await how();
  if (app.firstElementChild === root) goHome('perfil', { notice: saved ? 'Já entraste. O teu progresso está guardado.' : 'Já entraste. O progresso ainda não foi guardado: tentamos outra vez.' });
}

/** No registo, seja por email ou Google, é obrigatório aceitar os termos. */
function accepted(): boolean {
  const box = app.querySelector<HTMLInputElement>('#accept');
  if (!box) return true;
  app.querySelector('#accept-error')!.textContent = box.checked ? '' : 'Para criar conta, tens de confirmar a idade e aceitar os termos e a política.';
  box.setAttribute('aria-invalid', String(!box.checked));
  if (!box.checked) box.focus();
  return box.checked;
}

function withGoogle(): void {
  if (!accepted()) return;
  const joining = app.querySelector('#accept') !== null;
  void ask('#account-error', async () => {
    try {
      await entering(() => account.google(joining));
    } catch (error) {
      if ((error as { code?: string }).code !== 'conta/nova' || !app.querySelector('#account')) throw error;
      openAccount('criar');
      app.querySelector('#accept-error')!.textContent = accountError(error);
      app.querySelector<HTMLElement>('#accept')!.focus();
    }
  });
}

function submitAccount(form: HTMLFormElement): void {
  if (!accepted()) return;
  const data = new FormData(form);
  const email = String(data.get('email') ?? '').trim();
  const password = String(data.get('password') ?? '');
  void ask('#account-error', async () => {
    if (!email) throw { code: 'auth/missing-email' };
    if (!password) throw { code: 'auth/missing-password' };
    if (form.dataset.mode === 'criar' && password.length < 8) throw { code: 'auth/weak-password' };
    await entering(() => (form.dataset.mode === 'criar' ? account.register(email, password) : account.signIn(email, password)));
  });
}

const forgot = () => ask('#account-error', async () => {
  const email = app.querySelector<HTMLInputElement>('#email')!.value.trim();
  if (!email) throw { code: 'auth/missing-email' };
  await account.forgot(email);
  const box = app.querySelector('#account-error');
  box?.classList.add('good');
  if (box) box.textContent = 'Se houver conta com este email, enviámos uma mensagem para mudares a palavra-passe. Vê também o spam.';
});

const logout = () => ask('#logout-error', async () => {
  if (await account.leave()) return goHome('jogar');
  app.querySelector('#logout-error')!.textContent = 'Há resultados por guardar. Liga-te à internet antes de sair, para não os perderes.';
});

function submitErase(form: HTMLFormElement): void {
  const password = String(new FormData(form).get('password') ?? '');
  void ask('#erase-error', async () => {
    if (account.state.password && !password) throw { code: 'auth/missing-password' };
    await account.erase(password);
    goHome('perfil', { notice: 'Conta eliminada.' });
  });
}

async function giveFeedback(box: HTMLElement): Promise<void> {
  const text = feedbackText({ agent: navigator.userAgent, screen: `${innerWidth} x ${innerHeight}`, match, theme });
  const done = await sendFeedback(text);
  if (done === 'partilhado' || done === 'cancelado' || !box.isConnected) return;
  const note = box.querySelector<HTMLElement>('.note')!;
  note.hidden = false;
  note.textContent = done === 'copiado' ? 'Texto copiado. Cola numa mensagem.' : 'Copia este texto para uma mensagem.';
  live.textContent = note.textContent;
  if (done === 'copiado' || box.querySelector('textarea')) return;
  const area = document.createElement('textarea');
  area.readOnly = true;
  area.rows = 8;
  area.value = text;
  area.setAttribute('aria-label', 'Texto da opinião');
  box.append(area);
  area.select();
}

app.addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (!button) return;
  const { tab: toTab, option, help: helpId, theme: toTheme, action } = button.dataset;
  // Os que têm som próprio não levam o toque.
  if (!option && !helpId && !['next', 'spin', 'lever', 'mute'].includes(action ?? '')) playEffect('tap');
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
  } else if (action === 'edit') {
    goHome('perfil', { editing: true });
    app.querySelector<HTMLElement>('#profile')!.dataset.editing = 'true';
  }
  else if (action === 'random') randomLook(button.closest('form')!);
  else if (action === 'start') start();
  else if (action === 'daily-gate') openGate(dailyGate(todayState(), dailyDifficulty(today())));
  else if (action === 'daily') playDaily();
  else if (action === 'ranked-gate') openGate(rankedGate(ranked));
  else if (action === 'ranked') playRanked();
  else if (action === 'spin' || action === 'lever') void spin();
  else if (action === 'play-drawn' && wheel) {
    theme = wheel.front;
    play();
  } else if (action === 'mute') {
    changeSound(toggleMute(soundSettings()));
    playEffect('tap');
    button.outerHTML = soundButton();
    app.querySelector<HTMLElement>('.sound')?.focus();
  }
  else if (action === 'feedback') void giveFeedback(button.parentElement!);
  else if (action === 'account') openAccount(button.dataset.mode as AccountMode);
  else if (action === 'google') withGoogle();
  else if (action === 'admin') void adminMenu();
  else if (action === 'report') openReport(app);
  else if (action === 'report-send') void sendReport(button);
  else if (action === 'legal') openLegal(app, button.dataset.doc as LegalId);
  else if (action === 'invite-close' || action === 'legal-close' || action === 'report-close') button.closest('dialog')!.close();
  else if (action === 'forgot') void forgot();
  else if (action === 'logout') void logout();
  else if (action === 'erase') app.querySelector<HTMLDialogElement>('#erase')?.showModal();
  else if (action === 'keep-account') app.querySelector<HTMLDialogElement>('#erase')?.close();
  else if (action === 'next') next();
  else if (action === 'home') goHome();
  else if (action === 'quit') app.querySelector<HTMLDialogElement>('#quit')?.showModal();
  else if (action === 'stay') app.querySelector<HTMLDialogElement>('#quit')?.close();
});

app.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.id === 'accept') accepted();
  else if (input.name === 'mode' && Object.hasOwn(DIFFICULTIES, input.value)) {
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
  if (input.form?.id === 'profile') input.form.dataset.touched = 'true';
  if (input.id === 'name') app.querySelector('#plate')!.textContent = cleanName(input.value) || 'O teu nome';
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target as HTMLFormElement;
  if (form.id === 'account') submitAccount(form);
  else if (form.id === 'erase-form') submitErase(form);
  else if (form.id === 'profile') submitProfile(form);
});
startMotion();
startSound();
goHome();
if (account.state.status === 'fora') openInvite(app, today());
void account.start();
window.addEventListener('online', () => (account.state.status === 'espera' ? void account.start() : account.sync()));
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 5 * 60_000) account.stale(); // Pode ter jogado noutro telemóvel.
});
