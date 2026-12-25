import { THEMES } from '../config';
import { ACCESSORIES, CHARACTERS, COLORS, NAME_MAX, SCENES, type Profile } from '../game/profile';
import { levelOf, lockOf, MAX_LEVEL, MEDALS, nextReward, titleOf, xpFor, type Gains, type MedalId, type Part, type Progress, type Reward } from '../game/progress';
import type { AllRecords } from '../game/records';
import type { ThemeId } from '../game/types';
import { totalPoints } from '../game/save';
import { accountBox, type AccountState } from './account-view';
import { avatar, avatarHead, type Look } from './avatars';
import { currentLook, LOOKS } from './look';
import { mascot } from './mascots';
import { motionOn } from './motion';
import { esc, icon, ICONS, pts, SPOT } from './parts';
import { scene } from './scenes';
import { canVibrate, soundSettings } from './sound';

const NAMES: Record<Part, readonly string[]> = { icon: CHARACTERS, extra: ACCESSORIES, scene: SCENES };

/** Uma peça desenhada em pequeno. Os acessórios mostram-se na personagem do jogador. */
const partArt = (part: Part, i: number, look: Look, inherit: boolean): string =>
  part === 'scene' ? `<i class="view">${scene(i)}</i>` : avatarHead(part === 'icon' ? { ...look, icon: i, extra: 0 } : { ...look, extra: i }, inherit);

/** Grelha de escolhas do concorrente. As peças fechadas dizem como se ganham. */
function picks(part: Part, look: Look & { scene: number }, progress: Progress): string {
  return NAMES[part].map((label, i) => {
    const lock = lockOf(progress, part, i);
    return `<label ${lock ? 'class="locked"' : ''}><input type="radio" name="${part}" value="${i}" ${i === look[part] ? 'checked' : ''} ${lock ? 'disabled' : ''}/>
      ${partArt(part, i, look, true)}${lock ? `<i class="lock">${ICONS.cadeado}</i>` : ''}<span>${lock ? `<b class="sr-only">${label}, fechado: </b>${lock.how}` : label}</span></label>`;
  }).join('');
}
export const accessoryPicks = (look: Look & { scene: number }, progress: Progress) => picks('extra', look, progress);

const PARTS = { icon: 'Boneco', color: 'Cor', extra: 'Acessório', scene: 'Cenário' };

function switchBox(): string {
  const s = soundSettings();
  const rows: [name: string, value: string, label: string, on: boolean][] = [['sound', 'music', 'Música', s.music && !s.mute], ['sound', 'effects', 'Efeitos', s.effects && !s.mute]];
  if (canVibrate()) rows.push(['sound', 'vibration', 'Vibração', s.vibration]);
  rows.push(['motion', 'motion', 'Animações', motionOn()]);
  return `<fieldset class="switches"><legend>Som e animações</legend><div>${rows.map(([name, value, label, on]) =>
    `<label><span>${label}</span><input type="checkbox" role="switch" name="${name}" value="${value}" ${on ? 'checked' : ''}/><i></i></label>`).join('')}</div></fieldset>`;
}

const optionsBox = (account: AccountState) => `${accountBox(account)}${switchBox()}<fieldset class="look"><legend>Aparência</legend><div class="modes three">${Object.entries(LOOKS).map(([id, label]) =>
  `<label><input type="radio" name="look" value="${id}" ${id === currentLook() ? 'checked' : ''}/>${label}</label>`).join('')}</div></fieldset>`;

function editor(p: Profile, progress: Progress, account: AccountState, notice: string): string {
  return `${notice ? `<p class="saved" role="status">${notice}</p>` : ''}<h1 tabindex="-1">${p.name ? 'Muda o teu concorrente' : 'Cria o teu concorrente'}</h1>${!p.name && account.status === 'fora' ? '<button class="btn quiet slim" data-action="account" data-mode="entrar">Já tens conta? Entra</button>' : ''}
    <form id="profile" class="profile" style="--c:${COLORS[p.color]!.color}" novalidate>
      <div class="booth studio"><div class="set"><div id="scene">${scene(p.scene)}</div>${SPOT}<div class="lone"><div id="preview">${avatar(p, 'ok', 'wave')}</div><i></i></div></div>
        <p class="plate" id="plate">${esc(p.name || 'O teu nome')}</p><button class="dice" type="button" data-action="random">${ICONS.dado}<span>Surpresa</span></button></div>
      <fieldset class="parts"><legend class="sr-only">O que queres mudar</legend><div class="modes">${Object.entries(PARTS).map(([id, label], i) => `<label><input type="radio" name="part" value="${id}" ${i ? '' : 'checked'}/>${label}</label>`).join('')}</div></fieldset>
      <fieldset class="picks" data-part="icon"><legend class="sr-only">Personagem</legend>${picks('icon', p, progress)}</fieldset>
      <fieldset class="picks" data-part="color"><legend class="sr-only">Cor</legend>${COLORS.map((c, i) =>
        `<label><input type="radio" name="color" value="${i}" ${i === p.color ? 'checked' : ''}/><i class="swatch" style="background:${c.color}"></i><span>${c.label}</span></label>`).join('')}</fieldset>
      <fieldset class="picks" data-part="extra" id="extras"><legend class="sr-only">Acessório</legend>${accessoryPicks(p, progress)}</fieldset>
      <fieldset class="picks wide" data-part="scene"><legend class="sr-only">Cenário</legend>${picks('scene', p, progress)}</fieldset>
      <div class="field"><label for="name">Nome ou alcunha</label>
        <input id="name" name="name" value="${esc(p.name)}" maxlength="${NAME_MAX}" autocomplete="nickname" aria-describedby="name-error"/>
        <p id="name-error" class="error" role="alert"></p></div>
      <div class="field"><label for="favourite">Tema favorito</label>
        <select id="favourite" name="favourite"><option value="">Nenhum</option>${Object.entries(THEMES).map(([id, { label }]) =>
          `<option value="${id}" ${id === p.favourite ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
      <div><button class="btn" type="submit">${p.name ? 'Guardar' : 'Entrar no estúdio'}</button>${p.name ? '<button class="btn quiet" type="button" data-tab="perfil">Cancelar</button>' : ''}</div>
    </form>`;
}

/** Quanto do nível atual já está feito, de 0 a 1. */
function filled(xp: number, level: number): number {
  return level >= MAX_LEVEL ? 1 : Math.min(1, Math.max(0, (xp - xpFor(level)) / (xpFor(level + 1) - xpFor(level))));
}
const toNext = (xp: number, level: number) => (level >= MAX_LEVEL ? 'Chegaste ao nível máximo.' : `Faltam ${pts(xpFor(level + 1) - xp)} de experiência para o nível ${level + 1}.`);

const MEDAL_ICONS: Record<MedalId, string> = {
  luz: '<path d="M9 17h6M10 20h4M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.1A6 6 0 0 0 12 3z"/>',
  meio: '<path d="M4 20V15h4v-4h4V7h4V3h4"/>',
  quase: '<path d="M12 4v10M12 19v.01"/>',
  topo: '<path d="M6 21V4M6 4h12l-3 4 3 4H6"/>',
  topo3: '<path d="M4 20v-6h5V9h6v7h5v4zM12 3v2"/>',
  sozinho: '<circle cx="12" cy="7" r="3.5"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/>',
  dificil: '<path d="M4 19l6-11 4 6 2-3 4 8z"/>',
  expert: '<path d="M7 4h10l4 5-9 11L3 9zM3 9h18M12 20L8 9l2-5M12 20l4-11-2-5"/>',
  todas: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  partidas10: '<path d="M4 11l8-7 8 7v9h-5v-5H9v5H4z"/>',
  partidas50: '<path d="M6 12V6h12v6M4 12h16v5H4zM6 17v3M18 17v3"/>',
  certas100: '<path d="M4 13l5 5L20 6"/>',
  certas1000: '<path d="M2 13l4 4 8-10M11 15l2 2 8-10"/>',
  temas10: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  temas22: '<path d="M4 5h7v15H4zM13 5h7v15h-7M7 9h1M16 9h1"/>',
  mestre: '<path d="M2 9l10-5 10 5-10 5zM6 11.5V16q6 4 12 0v-4.5"/>',
};
const medalArt = (id: MedalId, won: boolean) => `<i class="medal ${won ? '' : 'off'}">${icon(MEDAL_ICONS[id])}</i>`;

const rewardName = (r: Reward) => (r.part === 'scene' ? 'Cenário: ' : '') + NAMES[r.part][r.index]!;

function summary(p: Profile, records: AllRecords, progress: Progress, account: AccountState): string {
  const all = Object.values(records);
  const stats: [string, string][] = [['Partidas', pts(all.reduce((n, r) => n + r.played, 0))], ['Vitórias', pts(all.reduce((n, r) => n + r.won, 0))], ['Recorde', pts(Math.max(...all.map((r) => r.bestScore)))]];
  const next = nextReward(progress);
  return `<dl class="stats">${stats.map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl><p class="count"><strong>${pts(totalPoints({ progress, records }))}</strong> pontos somados</p>
    ${next ? `<div class="prize">${partArt(next.part, next.index, p, false)}<p>Próximo prémio<strong>${rewardName(next)}</strong>${next.how}</p></div>` : '<p class="prize done">Já tens todos os prémios.</p>'}
    <button class="btn" data-action="edit">Mudar o concorrente</button>${optionsBox(account)}`;
}

function medals(records: AllRecords, progress: Progress): string {
  const won = (id: MedalId) => progress.medals.includes(id);
  const list = [...MEDALS].sort((a, b) => Number(won(b.id)) - Number(won(a.id)));
  return `<p class="count"><strong>${progress.medals.length}</strong> de ${MEDALS.length} conquistas</p><ul class="medals">${list.map((m) => {
    const have = Math.min(m.goal, m.value({ progress, records }));
    return `<li class="${won(m.id) ? 'won' : ''}">${medalArt(m.id, won(m.id))}<div><strong>${m.label}</strong><p>${m.how}</p>
      ${won(m.id) ? '<em>Ganha</em>' : m.goal > 1 ? `<div class="bar" style="--p:${have / m.goal}"><i></i></div><small>${pts(have)} de ${pts(m.goal)}</small>` : ''}</div></li>`;
  }).join('')}</ul>`;
}

/** Respostas precisas para um tema contar como o melhor ou o que falta treinar. */
const ENOUGH = 10;

function themes(p: Profile, progress: Progress): string {
  const rows = (Object.keys(THEMES) as ThemeId[]).map((id) => {
    const { seen, right } = progress.themes[id] ?? { seen: 0, right: 0 };
    return { id, seen, right, rate: seen ? right / seen : -1 };
  }).sort((a, b) => b.rate - a.rate || b.seen - a.seen);
  const ranked = rows.filter((r) => r.seen >= ENOUGH);
  const top = ranked[0];
  const low = ranked.at(-1);
  const percent = (r: { rate: number }) => `${Math.round(r.rate * 100)}%`;
  const card = (title: string, r: typeof rows[number]) => `<button data-theme="${r.id}">${mascot(r.id, 'ok', '', true)}<span>${title}<strong>${THEMES[r.id].label}</strong>${percent(r)} certas</span></button>`;
  return `${top ? `<div class="picked-themes">${card('O teu melhor', top)}${low && low.rate < top.rate ? card('A treinar', low) : ''}</div>`
    : `<p class="note">Responde a ${ENOUGH} perguntas de um tema para veres aqui o teu melhor.</p>`}
    <ul class="rates">${rows.map((r) => `<li><button data-theme="${r.id}">${mascot(r.id, 'ok', '', true)}<span class="name">${THEMES[r.id].label}${r.id === p.favourite ? '<small>O teu favorito</small>' : ''}</span>
      <span class="rate">${r.seen ? `<strong>${percent(r)}</strong><small>${r.right} de ${r.seen}</small>` : '<small>Por jogar</small>'}</span>${r.seen ? `<span class="bar" style="--p:${r.rate}"><i></i></span>` : ''}</button></li>`).join('')}</ul>
    <p class="note">Toca num tema para jogar.</p>`;
}

const SECTIONS = { resumo: 'Resumo', medalhas: 'Conquistas', temas: 'Temas' };

function playerCard(p: Profile, records: AllRecords, progress: Progress, account: AccountState, notice: string): string {
  const level = levelOf(progress.xp);
  const body = { resumo: summary(p, records, progress, account), medalhas: medals(records, progress), temas: themes(p, progress) };
  return `<section class="card studio"><div class="set">${scene(p.scene)}${SPOT}<div class="lone">${avatar(p, notice ? 'happy' : 'ok', 'wave')}<i></i></div></div>
      <h1 class="plate" tabindex="-1">${esc(p.name)}</h1>
      <div class="rank"><b>Nível ${level}</b><strong>${titleOf(level)}</strong></div>
      <div class="bar" style="--p:${filled(progress.xp, level)}"><i></i></div><p class="next">${toNext(progress.xp, level)}</p></section>
    <p class="saved" role="status">${notice}</p>
    <div class="sections"><fieldset><legend class="sr-only">O que queres ver</legend><div class="modes three">${Object.entries(SECTIONS).map(([id, label], i) =>
      `<label><input type="radio" name="section" value="${id}" ${i ? '' : 'checked'}/>${label}</label>`).join('')}</div></fieldset>
    ${Object.entries(body).map(([id, html]) => `<section data-section="${id}" aria-label="${SECTIONS[id as keyof typeof SECTIONS]}">${html}</section>`).join('')}</div>`;
}

export function profileTab({ profile, records, progress, account, editing, notice }: { profile: Profile; records: AllRecords; progress: Progress; account: AccountState; editing: boolean; notice: string }): string {
  return editing ? editor(profile, progress, account, notice) + optionsBox(account) : playerCard(profile, records, progress, account, notice);
}

/** No resultado: a experiência ganha, o nível e o que ficou aberto. */
export function gainsBox(progress: Progress, gains: Gains, look: Look): string {
  const level = levelOf(progress.xp);
  const up = level > levelOf(gains.before);
  const title = titleOf(level);
  const news = [
    ...gains.medals.map((m) => `<li>${medalArt(m.id, true)}<span>Conquista<strong>${m.label}</strong></span></li>`),
    ...gains.rewards.map((r) => `<li>${partArt(r.part, r.index, look, false)}<span>Prémio<strong>${rewardName(r)}</strong></span></li>`),
  ];
  return `<section class="gains"><div class="rank"><b>Nível ${level}</b><strong>${up ? (title === titleOf(levelOf(gains.before)) ? 'Subiste de nível!' : `Novo título: ${title}`) : `+${pts(gains.xp)} de experiência`}</strong></div>
    <div class="bar fresh" style="--p:${filled(progress.xp, level)};--from:${up ? 0 : filled(gains.before, level)}"><i></i></div>
    <p class="next">${up ? `Mais ${pts(gains.xp)} de experiência. ` : ''}${toNext(progress.xp, level)}</p>${news.length ? `<ul>${news.join('')}</ul>` : ''}</section>`;
}
