import { SCENES } from '../game/profile';

/** Desenhados em 400x240, com o chão em baixo. Cortam dos lados e em cima, nunca em baixo. */
const wrap = (art: string) => `<svg class="scene" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${art}</svg>`;
/** Parece ao acaso, mas sai sempre igual. */
const noise = (i: number) => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1;
const spread = (n: number, item: (x: number, y: number, i: number) => string) =>
  Array.from({ length: n }, (_, i) => item(Math.round(noise(i) * 392 + 2), Math.round(noise(i + 60) * 196 + 4), i)).join('');
const CONFETTI = ['#f5b83d', '#ff7a5c', '#6fd0cf', '#4fcf95'];

/** Pela mesma ordem de SCENES. O estúdio é o fundo normal do palco. */
const ART: readonly string[] = [
  '',
  '<path d="M0 0h400v240H0z" fill="#0d2f3a"/><g fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M28 210V92l44-40 44 40v118" stroke="#ff7a5c"/><path d="M46 210V102l26-24 26 24v108" stroke="#8f3a2c"/><path d="M284 210V92l44-40 44 40v118" stroke="#6fd0cf"/><path d="M302 210V102l26-24 26 24v108" stroke="#3a7f78"/><path d="M148 34l14 14 14-14 14 14 14-14 14 14 14-14 14 14" stroke="#f5b83d"/></g><path d="M0 212h400v28H0z" fill="#123a42"/><path d="M0 212h400" stroke="#ff7a5c" stroke-width="4"/>',
  '<path d="M0 0h400v240H0z" fill="#8a3f3a"/><path d="M0 60h400v110H0z" fill="#cf573b"/><path d="M0 110h400v60H0z" fill="#f0885a"/><circle cx="296" cy="150" r="46" fill="#f5b83d"/><path d="M0 150h400v60H0z" fill="#2a7d86"/><path d="M262 162h68M274 176h44M284 190h24" stroke="#f5b83d" stroke-width="6" stroke-linecap="round"/><path d="M0 206q100-22 200-6t200-4v44H0z" fill="#e0a85a"/><g stroke="#0a2723" stroke-width="5" stroke-linejoin="round"><path d="M58 214q-8-66 16-112l10 5q-20 48-10 107z" fill="#7b4a22"/><path d="M80 102q-46-28-70 8 38-12 70-8zM80 102q-24-46-62-32 40 6 62 32zM80 102q0-46 40-44-28 14-40 44zM80 102q38-24 62 12-34-14-62-12z" fill="#1f9d63"/></g>',
  '<path d="M0 0h400v240H0z" fill="#0b2b38"/>' + spread(34, (x, y, i) => `<circle cx="${x}" cy="${y}" r="${1.4 + (i % 3) * 0.9}" fill="${i % 5 ? '#fff' : '#f5b83d'}"/>`) + '<path d="M330 30a34 34 0 1 0 34 48 40 40 0 0 1-34-48z" fill="#ffe9a3"/><path d="M60 40l46 22" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><path d="M0 206l56-52 48 40 62-64 66 70 52-46 44 38 72-46v94H0z" fill="#1a4a52"/>',
  '<path d="M0 0h400v240H0z" fill="#b8432a"/><path d="M0 0h50v240H0zM100 0h50v240h-50zM200 0h50v240h-50zM300 0h50v240h-50z" fill="#cf573b"/>' + spread(46, (x, y, i) => `<path d="M${x} ${y}h11v7h-11z" transform="rotate(${i * 41} ${x} ${y})" fill="${CONFETTI[i % 4]}"/>`),
];

export const scene = (index: number): string => (ART[index] ? wrap(ART[index]!) : '');

if (ART.length !== SCENES.length) throw new Error('Falta o desenho de um cenário.');
