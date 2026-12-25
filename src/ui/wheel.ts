import { APP_NAME, DIFFICULTIES, LADDER, THEMES } from '../config';
import type { Difficulty, ThemeId } from '../game/types';
import { mascot, THEME_COLORS } from './mascots';
import { motionOn } from './motion';
import { esc, ICONS, soundButton } from './parts';

/** O tambor: as placas dos temas à volta de um cilindro deitado. Só uma fica de frente. */
export interface WheelState {
  mode: Difficulty;
  themes: readonly ThemeId[];
  /** O tema que está de frente. */
  front: ThemeId;
  /** Quantas vezes já girou nesta partida. */
  spins: number;
}

export const MAX_SPINS = 2;
const SPIN_MS = 3800;

/** Com poucos temas, repetem-se para o tambor não ficar com buracos. */
const platesOf = (themes: readonly ThemeId[]) => Array.from({ length: Math.ceil(14 / themes.length) || 1 }, () => themes).flat();

/** Lâmpadas ao longo do arco do letreiro, em percentagem da caixa. */
const BULBS = Array.from({ length: 11 }, (_, i) => {
  const a = Math.PI * (1 - i / 10);
  return `<i style="--i:${i};left:${(50 + 46.5 * Math.cos(a)).toFixed(1)}%;top:${(94 - 85 * Math.sin(a)).toFixed(1)}%"></i>`;
}).join('');
/** Atalho para quem toca nela. O teclado e os leitores de ecrã usam o botão Girar. */
const LEVER = '<button class="lever" data-action="lever" tabindex="-1" aria-hidden="true"><svg viewBox="0 0 44 128"><path class="stick" d="M20 97V22"/><rect x="-6" y="80" width="34" height="34" rx="9"/><circle class="knob-ball" cx="20" cy="18" r="13"/></svg></button>';
const ARROW = '<svg class="arrow" viewBox="0 0 24 32"><path d="M3 4l17 12L3 28z"/></svg>';

export function wheelView({ mode, themes, front, spins }: WheelState): string {
  const plates = platesOf(themes);
  const step = 360 / plates.length;
  return `<main class="wheel studio lights"><header><button class="quit" data-action="setup" aria-label="Voltar">${ICONS.back}</button>${soundButton()}</header>
    <div class="fair"><div class="sign"><div class="bulbs" aria-hidden="true">${BULBS}</div><h1 tabindex="-1">Roda dos temas</h1></div><div class="cabinet" aria-hidden="true">${ARROW}${ARROW}<div class="window"><div class="reel" style="--step:${step}deg;--r:${(0.5 / Math.tan(Math.PI / plates.length)).toFixed(3)};--a:${-plates.indexOf(front) * step}deg">${plates.map((id, i) =>
      `<div class="slot" data-id="${id}" style="--i:${i};--c:${THEME_COLORS[id]}">${mascot(id, 'ok', '', true)}<span>${THEMES[id].label}</span></div>`).join('')}</div></div></div><p class="base" aria-hidden="true">${esc(APP_NAME)}</p>${LEVER}</div>
    <div class="drawn">${drawnText(spins ? front : null, mode)}</div><div class="spin-buttons">${spinButtons(spins)}</div></main>`;
}

export const drawnText = (theme: ThemeId | null, mode: Difficulty): string => (theme
  ? `<p>Saiu este tema</p><strong>${THEMES[theme].label}</strong>`
  : `<p>Modo ${DIFFICULTIES[mode]}. As ${LADDER.length} perguntas vão ser do tema que sair.</p>`);

export const spinButtons = (spins: number): string => (spins
  ? `<button class="btn" data-action="play-drawn">Jogar com este tema</button>${spins < MAX_SPINS ? '<button class="btn quiet" data-action="spin">Girar outra vez</button>' : ''}`
  : '<button class="btn" data-action="spin">Girar</button>');

/** Instantes, em ms, em que cada placa passa pela frente. A travagem é cúbica: o fim é lento. */
export function tickTimes(steps: number, total = SPIN_MS): number[] {
  const times = Array.from({ length: steps }, (_, k) => total * (1 - (1 - (k + 0.5) / steps) ** (1 / 3)));
  let last = -Infinity;
  return times.filter((t) => t - last >= 55 && (last = t) >= 0); // Mais juntos do que isto, soam a ruído.
}

/** Gira do tema `from` até `to`, com pelo menos uma volta. Resolve quando pára. */
export async function spinTo(root: HTMLElement, themes: readonly ThemeId[], from: ThemeId, to: ThemeId, onTick: () => void): Promise<void> {
  const reel = root.querySelector<HTMLElement>('.reel')!;
  const n = platesOf(themes).length;
  const [a, z] = [themes.indexOf(from), themes.indexOf(to)];
  const steps = n + ((z - a + n) % n);
  const step = 360 / n;
  const turn = (k: number) => `translateZ(calc(var(--r) * var(--slot) * -1)) rotateX(${(-(a + k) * step).toFixed(2)}deg)`;
  root.querySelector('.front')?.classList.remove('front');
  if (motionOn()) {
    const frames = Array.from({ length: 41 }, (_, i) => ({ offset: i / 40, transform: turn(steps * (1 - (1 - i / 40) ** 3)) }));
    const timers = tickTimes(steps).map((t) => setTimeout(() => reel.isConnected && onTick(), t));
    root.classList.add('spinning');
    await reel.animate(frames, { duration: SPIN_MS, fill: 'forwards' }).finished.catch(() => timers.forEach(clearTimeout));
    root.classList.remove('spinning');
  }
  reel.getAnimations().forEach((x) => x.cancel());
  reel.style.setProperty('--a', `${-z * step}deg`);
  const plate = reel.children[z]!;
  plate.classList.add('front');
  plate.querySelector('svg')!.outerHTML = mascot(to, 'happy', '', true);
}
