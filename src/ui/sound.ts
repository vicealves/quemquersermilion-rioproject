/**
 * Som, música e vibração. Tudo sintetizado aqui: não há ficheiros de som.
 * As melodias são originais. Não aproximar da música nem dos toques de nenhum programa de televisão.
 */
export interface SoundSettings {
  music: boolean;
  effects: boolean;
  vibration: boolean;
  /** Cala música e efeitos sem perder as escolhas. */
  mute: boolean;
}

export const DEFAULT_SOUND: SoundSettings = { music: true, effects: true, vibration: true, mute: false };
const KEY = 'quiz.sound.v1';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store => window.localStorage;

export function loadSound(getStore: () => Store = browserStore): SoundSettings {
  try {
    const raw = JSON.parse(getStore().getItem(KEY) ?? 'null') as Record<string, unknown> | null;
    const read = (k: keyof SoundSettings) => (typeof raw?.[k] === 'boolean' ? raw[k] : DEFAULT_SOUND[k]);
    return { music: read('music'), effects: read('effects'), vibration: read('vibration'), mute: read('mute') };
  } catch {
    return DEFAULT_SOUND;
  }
}

export function saveSound(s: SoundSettings, getStore: () => Store = browserStore): boolean {
  try {
    getStore().setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

/** Ouve-se alguma coisa? */
export const audible = (s: SoundSettings) => !s.mute && (s.music || s.effects);

/** O botão do altifalante. Se estava tudo desligado à mão, volta a ligar os dois. */
export const toggleMute = (s: SoundSettings): SoundSettings =>
  audible(s) ? { ...s, mute: true } : { ...s, mute: false, ...(s.music || s.effects ? {} : { music: true, effects: true }) };

/** Um interruptor do perfil. Com tudo calado, ligar um não liga o outro. */
export function setSound(s: SoundSettings, key: 'music' | 'effects' | 'vibration', on: boolean): SoundSettings {
  if (key === 'vibration' || !s.mute) return { ...s, [key]: on };
  return { ...s, music: false, effects: false, mute: false, [key]: on };
}

/* ---------- Instrumentos ---------- */

type Ctx = BaseAudioContext;
interface Note { t: number; f: number; to?: number; dur: number; gain: number; type?: OscillatorType; attack?: number }

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function tone(ctx: Ctx, out: AudioNode, { t, f, to, dur, gain, type = 'sine', attack = 0.005 }: Note): void {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(gain, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.01));
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const noises = new WeakMap<Ctx, AudioBuffer>();
function noise(ctx: Ctx, out: AudioNode, { t, dur, f, to, gain, q = 1, attack = 0.004, type = 'bandpass' }: { t: number; dur: number; f: number; to?: number; gain: number; q?: number; attack?: number; type?: BiquadFilterType }): void {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  src.buffer = buffer;
  src.loop = true;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f, t);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(gain, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(env).connect(out);
  src.start(t);
  src.stop(t + dur + 0.05);
}

/** Marimba: fundamental e um harmónico curto. */
function wood(ctx: Ctx, out: AudioNode, t: number, midi: number, gain = 0.2, dur = 0.4): void {
  tone(ctx, out, { t, f: hz(midi), dur, gain });
  tone(ctx, out, { t, f: hz(midi) * 4, dur: dur * 0.25, gain: gain * 0.3 });
}
/** Contrabaixo beliscado. */
function bass(ctx: Ctx, out: AudioNode, t: number, midi: number, gain = 0.3, dur = 0.35): void {
  tone(ctx, out, { t, f: hz(midi), dur, gain, type: 'triangle' });
  noise(ctx, out, { t, dur: 0.03, f: 900, gain: gain * 0.25 });
}
/** Sopro de metal curto, para as fanfarras. */
function brass(ctx: Ctx, out: AudioNode, t: number, midi: number, dur: number, gain = 0.1): void {
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 2200;
  soft.connect(out);
  tone(ctx, soft, { t, f: hz(midi), dur, gain, type: 'sawtooth', attack: 0.03 });
  tone(ctx, soft, { t, f: hz(midi) * 1.004, dur, gain: gain * 0.8, type: 'sawtooth', attack: 0.03 });
}
const snap = (ctx: Ctx, out: AudioNode, t: number, gain = 0.12) => noise(ctx, out, { t, dur: 0.07, f: 2300, gain, q: 2 });
const shaker = (ctx: Ctx, out: AudioNode, t: number, gain = 0.04) => noise(ctx, out, { t, dur: 0.05, f: 7000, gain, q: 0.8 });

/* ---------- Efeitos ---------- */

type Effect = (ctx: Ctx, out: AudioNode, t: number) => void;

export const EFFECTS = {
  tap: (c, o, t) => { tone(c, o, { t, f: 620, to: 880, dur: 0.07, gain: 0.16 }); },
  lock: (c, o, t) => { tone(c, o, { t, f: 170, to: 70, dur: 0.28, gain: 0.5 }); noise(c, o, { t, dur: 0.05, f: 1400, gain: 0.25 }); },
  right: (c, o, t) => { [72, 76, 79, 84].forEach((m, i) => wood(c, o, t + i * 0.075, m, 0.28, 0.5)); tone(c, o, { t: t + 0.3, f: hz(96), dur: 0.6, gain: 0.05 }); },
  wrong: (c, o, t) => { [[65, 0], [62, 0.17], [58, 0.34]].forEach(([m, d]) => tone(c, o, { t: t + d!, f: hz(m!), to: hz(m! - 1), dur: 0.42, gain: 0.26, type: 'triangle', attack: 0.02 })); },
  half: (c, o, t) => { noise(c, o, { t, dur: 0.3, f: 900, to: 6500, gain: 0.35, q: 1.5, attack: 0.05 }); [0.38, 0.52].forEach((d) => tone(c, o, { t: t + d, f: 420, to: 90, dur: 0.32, gain: 0.28, type: 'triangle' })); },
  crowd: (c, o, t) => { for (let i = 0; i < 16; i++) noise(c, o, { t: t + i * 0.045 + ((i * 7) % 5) * 0.008, dur: 0.05, f: 1300 + ((i * 370) % 900), gain: 0.13 + (i % 3) * 0.04, q: 1.6 }); },
  swap: (c, o, t) => { [76, 71, 78, 83].forEach((m, i) => wood(c, o, t + i * 0.09, m, 0.22, 0.25)); noise(c, o, { t, dur: 0.35, f: 3500, to: 800, gain: 0.12, attack: 0.08 }); },
  tick: (c, o, t) => { tone(c, o, { t, f: 1150, to: 700, dur: 0.035, gain: 0.2, type: 'triangle' }); noise(c, o, { t, dur: 0.02, f: 3000, gain: 0.12 }); },
  land: (c, o, t) => { [67, 72, 76].forEach((m, i) => wood(c, o, t + i * 0.06, m, 0.28, 0.7)); tone(c, o, { t, f: 120, to: 60, dur: 0.25, gain: 0.35 }); },
  end: (c, o, t) => { [67, 64, 65, 60].forEach((m, i) => wood(c, o, t + i * 0.16, m, 0.24, 0.6)); },
  level: (c, o, t) => { ([[67, 0, 0.14], [67, 0.14, 0.14], [72, 0.28, 0.6], [76, 0.28, 0.6]] as const).forEach(([m, d, len]) => brass(c, o, t + d, m, len, 0.13)); },
  win: (c, o, t) => {
    ([[60, 0, 0.18], [64, 0.18, 0.18], [67, 0.36, 0.18], [69, 0.54, 0.34], [65, 0.54, 0.34], [71, 0.9, 0.16], [72, 1.08, 1.3], [76, 1.08, 1.3], [79, 1.08, 1.3]] as const).forEach(([m, d, len]) => brass(c, o, t + d, m, len, 0.11));
    [84, 88, 91, 96, 91, 96, 100].forEach((m, i) => wood(c, o, t + 1.15 + i * 0.09, m, 0.12, 0.5));
    noise(c, o, { t: t + 1.08, dur: 1.4, f: 6000, gain: 0.12, q: 0.5 });
  },
} satisfies Record<string, Effect>;
export type EffectName = keyof typeof EFFECTS;

/* ---------- Música ---------- */

/** Uma peça em ciclo: `step` toca uma semicolcheia. */
interface Song { bpm: number; steps: number; swing: number; step: (ctx: Ctx, out: AudioNode, t: number, i: number) => void }
const _ = 0;

/** Menus: passeio alegre em fá maior, oito compassos. */
const MENU_BASS = [41, 38, 46, 48, 43, 48, 41, 48];
const MENU_TUNE = [
  [69, _, _, 72, _, _, 74, _, 72, _, _, _, 69, _, 67, _], [65, _, _, 69, _, _, 67, _, 65, _, _, _, _, _, _, _],
  [70, _, _, 74, _, _, 77, _, 74, _, _, _, 72, _, 70, _], [72, _, 72, _, 67, _, _, _, 64, _, _, _, _, _, _, _],
  [70, _, _, 67, _, _, 70, _, 74, _, _, _, 72, _, 70, _], [67, _, _, 64, _, _, 67, _, 70, _, _, _, _, _, _, _],
  [69, _, 72, _, 77, _, _, 76, _, _, 72, _, 69, _, _, _], [67, _, _, _, 64, _, _, _, 60, _, _, _, _, _, _, _],
];
/** Pergunta: passos de quem anda em bicos de pés, em sol menor e com balanço. */
const SNEAK_BASS = [[31, 34, 38, 34], [36, 39, 43, 39], [31, 34, 38, 41], [38, 36, 34, 33]];
const SNEAK_TUNE = [
  [_, _, _, _, 67, _, _, 66, 67, _, _, _, _, _, _, _], [_, _, _, _, 72, _, _, 70, 67, _, _, _, _, _, _, _],
  [_, _, _, _, 67, _, _, 70, 74, _, _, _, 73, _, _, _], [72, _, _, _, 69, _, _, _, 66, _, _, _, _, _, _, _],
];

const sneak = (phase: 1 | 2 | 3): Song => ({
  bpm: 92 + phase * 8, steps: 64, swing: 0.16,
  step(c, o, t, i) {
    const bar = Math.floor(i / 16);
    const s = i % 16;
    if (s % 4 === 0) bass(c, o, t, SNEAK_BASS[bar]![s / 4]!, 0.34);
    if (s % 8 === 4) snap(c, o, t, 0.09);
    const m = SNEAK_TUNE[bar]![s]!;
    if (m) wood(c, o, t, m, 0.13, 0.3);
    if (phase >= 2) {
      if (s % 2 === 0) shaker(c, o, t, s % 4 ? 0.05 : 0.03);
      if (s % 4 === 2) wood(c, o, t, SNEAK_BASS[bar]![(s - 2) / 4]! + 36, 0.07, 0.15);
    }
    if (phase === 3) {
      if (s === 0 || s === 10) tone(c, o, { t, f: 95, to: 48, dur: 0.22, gain: 0.34 });
      if (s % 4 === 3) wood(c, o, t, SNEAK_BASS[bar]![0]! + 43, 0.06, 0.12);
    }
  },
});

export const SONGS = {
  menu: {
    bpm: 108, steps: 128, swing: 0,
    step(c, o, t, i) {
      const bar = Math.floor(i / 16);
      const s = i % 16;
      const root = MENU_BASS[bar]!;
      if (s === 0 || s === 6) bass(c, o, t, root, 0.28);
      if (s === 8 || s === 14) bass(c, o, t, root + 7, 0.22, 0.25);
      if (s % 8 === 4) snap(c, o, t, 0.08);
      if (s % 2 === 0) shaker(c, o, t, s % 4 ? 0.04 : 0.022);
      const m = MENU_TUNE[bar]![s]!;
      if (m) wood(c, o, t, m, 0.15, 0.45);
    },
  },
  calma: sneak(1), atenta: sneak(2), tensa: sneak(3),
} satisfies Record<string, Song>;
export type SongName = keyof typeof SONGS;

const lengthOf = (song: Song) => 60 / song.bpm / 4;
/** Toca as semicolcheias `from` até `to` de uma peça que começou em `start`. */
export function playSteps(ctx: Ctx, out: AudioNode, song: Song, start: number, from: number, to: number): void {
  for (let n = from; n < to; n++) song.step(ctx, out, start + (n + (n % 2 ? song.swing : 0)) * lengthOf(song), n % song.steps);
}

export const MUSIC_GAIN = 0.3;
export const EFFECTS_GAIN = 0.7;

/* ---------- Leitor ---------- */

let settings: SoundSettings = DEFAULT_SOUND;
let ctx: AudioContext | null = null;
let master: AudioNode | null = null;
let wanted: SongName | null = null;
let playing: { name: SongName; bus: GainNode; start: number; next: number } | null = null;
let timer = 0;

export const soundSettings = () => settings;
export const canVibrate = () => typeof navigator !== 'undefined' && 'vibrate' in navigator;

function stopSong(): void {
  if (!playing || !ctx) return;
  const { bus } = playing;
  bus.gain.cancelScheduledValues(ctx.currentTime);
  bus.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
  setTimeout(() => bus.disconnect(), 600);
  playing = null;
}

/** Marca as notas do próximo bocadinho. O relógio do áudio é que manda no tempo. */
function pump(): void {
  if (!ctx || !playing || ctx.state !== 'running') return;
  const song = SONGS[playing.name];
  const size = lengthOf(song);
  // Depois de uma pausa longa do browser, recomeça daqui em vez de tocar tudo de uma vez.
  const behind = Math.ceil((ctx.currentTime - playing.start) / size);
  const from = Math.max(playing.next, behind);
  const to = Math.ceil((ctx.currentTime + 0.35 - playing.start) / size);
  if (to > from) playSteps(ctx, playing.bus, song, playing.start, from, to);
  playing.next = Math.max(from, to);
}

function syncMusic(): void {
  if (!ctx || !master) return;
  const name = settings.music && !settings.mute ? wanted : null;
  if (playing?.name === name) return;
  stopSong();
  if (name) {
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(MUSIC_GAIN, ctx.currentTime + 0.5);
    bus.connect(master);
    playing = { name, bus, start: ctx.currentTime + 0.1, next: 0 };
    pump();
  }
  clearInterval(timer);
  if (name) timer = window.setInterval(pump, 100);
}

let later = 0;
/** Pede uma música, ou silêncio. `delay`: espera que um efeito acabe. */
export function setMusic(name: SongName | null, delay = 0): void {
  clearTimeout(later);
  const go = () => { wanted = name; syncMusic(); };
  if (delay) {
    wanted = null;
    syncMusic();
    later = window.setTimeout(go, delay);
  } else go();
}

export function playEffect(name: EffectName, delay = 0): void {
  if (!ctx || !master || ctx.state !== 'running' || !settings.effects || settings.mute) return;
  const bus = ctx.createGain();
  bus.gain.value = EFFECTS_GAIN;
  bus.connect(master);
  EFFECTS[name](ctx, bus, ctx.currentTime + 0.01 + delay);
  setTimeout(() => bus.disconnect(), 4000 + delay * 1000);
}

export function vibrate(pattern: number | number[]): void {
  if (settings.vibration && canVibrate()) navigator.vibrate(pattern);
}

export function changeSound(next: SoundSettings): void {
  settings = next;
  saveSound(next);
  syncMusic();
}

/** O browser só deixa haver som depois de um toque: tem de ser chamado dentro dele. */
function unlock(): void {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      const limit = ctx.createDynamicsCompressor();
      limit.connect(ctx.destination);
      master = limit;
    }
    if (ctx.state !== 'running' && !document.hidden) void ctx.resume().then(syncMusic, () => {});
  } catch {
    // Sem Web Audio, o jogo segue calado.
  }
}

export function startSound(): void {
  settings = loadSound();
  // Fase de captura: o som já está pronto quando o botão responde ao mesmo toque.
  for (const event of ['pointerup', 'click', 'keydown']) addEventListener(event, unlock, true);
  const hush = () => { void ctx?.suspend(); };
  addEventListener('pagehide', hush);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush();
    else if (ctx) void ctx.resume().then(syncMusic, () => {});
  });
}
