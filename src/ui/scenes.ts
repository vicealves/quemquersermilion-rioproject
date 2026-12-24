import { SCENES } from '../game/profile';

/** Desenhados em 400x240, com o chão em baixo. Cortam dos lados e em cima, nunca em baixo. */
const wrap = (art: string) => `<svg class="scene" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${art}</svg>`;
/** Parece ao acaso, mas sai sempre igual. */
const noise = (i: number) => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1;
const spread = (n: number, item: (x: number, y: number, i: number) => string) =>
  Array.from({ length: n }, (_, i) => item(Math.round(noise(i) * 392 + 2), Math.round(noise(i + 60) * 196 + 4), i)).join('');
const CONFETTI = ['#ffd23f', '#ff4f9a', '#35d6f2', '#2edb84'];

/** Pela mesma ordem de SCENES. O estúdio é o fundo normal do palco. */
const ART: readonly string[] = [
  '',
  '<path d="M0 0h400v240H0z" fill="#1b0f4d"/><g fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M28 210V92l44-40 44 40v118" stroke="#ff4f9a"/><path d="M46 210V102l26-24 26 24v108" stroke="#7a2a86"/><path d="M284 210V92l44-40 44 40v118" stroke="#35d6f2"/><path d="M302 210V102l26-24 26 24v108" stroke="#22659c"/><path d="M148 34l14 14 14-14 14 14 14-14 14 14 14-14 14 14" stroke="#ffd23f"/></g><path d="M0 212h400v28H0z" fill="#2b1a73"/><path d="M0 212h400" stroke="#ff4f9a" stroke-width="4"/>',
  '<path d="M0 0h400v240H0z" fill="#5b2d8f"/><path d="M0 60h400v110H0z" fill="#a83a86"/><path d="M0 110h400v60H0z" fill="#d9566f"/><circle cx="296" cy="150" r="46" fill="#ffd23f"/><path d="M0 150h400v60H0z" fill="#1f5fb0"/><path d="M262 162h68M274 176h44M284 190h24" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/><path d="M0 206q100-22 200-6t200-4v44H0z" fill="#e0a85a"/><g stroke="#0b0930" stroke-width="5" stroke-linejoin="round"><path d="M58 214q-8-66 16-112l10 5q-20 48-10 107z" fill="#7b4a22"/><path d="M80 102q-46-28-70 8 38-12 70-8zM80 102q-24-46-62-32 40 6 62 32zM80 102q0-46 40-44-28 14-40 44zM80 102q38-24 62 12-34-14-62-12z" fill="#1f9d63"/></g>',
  '<path d="M0 0h400v240H0z" fill="#0d1040"/>' + spread(34, (x, y, i) => `<circle cx="${x}" cy="${y}" r="${1.4 + (i % 3) * 0.9}" fill="${i % 5 ? '#fff' : '#ffd23f'}"/>`) + '<path d="M330 30a34 34 0 1 0 34 48 40 40 0 0 1-34-48z" fill="#ffe9a3"/><path d="M60 40l46 22" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><path d="M0 206l56-52 48 40 62-64 66 70 52-46 44 38 72-46v94H0z" fill="#262a78"/>',
  '<path d="M0 0h400v240H0z" fill="#3a1f86"/><path d="M0 0h50v240H0zM100 0h50v240h-50zM200 0h50v240h-50zM300 0h50v240h-50z" fill="#4a2aa0"/>' + spread(46, (x, y, i) => `<path d="M${x} ${y}h11v7h-11z" transform="rotate(${i * 41} ${x} ${y})" fill="${CONFETTI[i % 4]}"/>`),
];

export const scene = (index: number): string => (ART[index] ? wrap(ART[index]!) : '');

if (ART.length !== SCENES.length) throw new Error('Falta o desenho de um cenário.');
