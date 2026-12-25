import { ACCESSORIES, CHARACTERS, COLORS, type Profile } from '../game/profile';
import { draw, OPEN_SMILE, shade, shine, SMIRK, TOOTH_SMILE, type Design, type Mood } from './character';

export type Look = Pick<Profile, 'icon' | 'color' | 'extra'>;

const EYES = [{ x: 56, y: 66, rx: 12, ry: 14 }, { x: 84, y: 66, rx: 12, ry: 14 }];
const BLOB = '<path d="M70 28c29 0 45 20 45 47 0 29-16 45-45 45S25 104 25 75c0-27 16-47 45-47z" class="c"/>' + shade('M26 86q3 34 44 34t44-34q-44 30-88 0z') + shine('M35 56q7-14 20-18');
const nose = (color = '#0a2723') => `<path d="M65 80h10l-5 5z" fill="${color}" class="thin"/>`;
const SNOUT_SMILE = '<path d="M70 85q-1 8-9 7M70 85q1 8 9 7" fill="none" class="thin"/>';
const base = { eyes: EYES, cheeks: '#ff7f9a' };

/** Pela mesma ordem de CHARACTERS. */
const DESIGNS: Design[] = [
  { ...base, shoes: '#ff7a5c', body: '<path d="M70 30q-14-22 4-24 14-1 8 11" fill="none"/>' + BLOB, smile: OPEN_SMILE }, // Bolha
  { ...base, shoes: '#6fd0cf', body: '<path d="M30 58L27 15l29 19zM110 58l3-43-29 19z" class="c"/><path d="M35 40l-1-13 11 8zM105 40l1-13-11 8z" fill="#ff8fb5" stroke="none"/>' + BLOB, front: nose('#f58a7e') + '<path d="M36 82l-20-4M36 89l-19 4M104 82l20-4M104 89l19 4" class="thin"/>', smile: SNOUT_SMILE }, // Gato
  { ...base, shoes: '#f5b83d', body: '<path d="M50 42Q32 4 46-2q16 0 16 38zM90 42q18-38 4-44-16 0-16 38z" class="c"/><path d="M51 28q-6-18-3-22M89 28q6-18 3-22" stroke="#ff8fb5" stroke-width="6" fill="none"/>' + BLOB, front: nose('#f58a7e') + '<path d="M63 95h14v9H63zM70 95v9" fill="#fff" class="thin"/>', smile: '<path d="M58 88q6 7 12 2 6 5 12-2" fill="none" class="thin"/>' }, // Coelho
  { ...base, shoes: '#4fcf95', body: '<circle cx="36" cy="36" r="14" class="c"/><circle cx="104" cy="36" r="14" class="c"/><circle cx="36" cy="36" r="6" fill="#ff8fb5" stroke="none"/><circle cx="104" cy="36" r="6" fill="#ff8fb5" stroke="none"/>' + BLOB + '<ellipse cx="70" cy="93" rx="23" ry="18" fill="#fff6df" class="thin"/>', front: '<ellipse cx="70" cy="83" rx="7" ry="5" fill="#0a2723"/>', smile: '<path d="M70 88v5q-1 6-9 5M70 93q1 6 9 5" fill="none" class="thin"/>' }, // Urso
  { ...base, shoes: '#ff9f43', body: BLOB + '<path d="M70 50c-8-10-34-8-34 18 0 30 12 45 34 45s34-15 34-45c0-26-26-28-34-18z" fill="#fff" class="thin"/>', smile: '<path d="M58 84h24l-12 13z" fill="#ff9f43"/><path d="M58 84h24" class="thin"/>' }, // Pinguim
  { ...base, shoes: '#ff7a5c', body: '<path d="M70 32V16"/><circle cx="70" cy="11" r="7" fill="#e8503f"/><rect x="14" y="58" width="14" height="26" rx="5" fill="#f5b83d"/><rect x="112" y="58" width="14" height="26" rx="5" fill="#f5b83d"/><rect x="25" y="30" width="90" height="88" rx="18" class="c"/>' + shade('M27 100q0 18 18 18h50q18 0 18-18-43 14-86 0z') + shine('M34 56q0-16 14-17') + '<rect x="36" y="44" width="68" height="62" rx="13" fill="#d8f6ff" class="thin"/>', smile: '<path d="M56 88h28v9H56zM63 88v9M70 88v9M77 88v9" fill="#fff" class="thin"/>' }, // Robô
  { ...base, shoes: '#b9a0dc', body: '<path d="M25 118V72c0-28 18-46 45-46s45 18 45 46v46l-11-9-11 9-12-9-11 9-11-9-12 9-11-9z" class="c"/>' + shade('M26 92v24l11-7 11 9 12-9 11 9 11-9 12 9 11-9 9 7V92q-43 20-88 0z') + shine('M35 58q7-16 20-20'), smile: '<ellipse cx="70" cy="91" rx="7" ry="8" fill="#6d0f3d"/>' }, // Fantasma
  { shoes: '#f5b83d', cheeks: '#ff7f9a', body: '<path d="M50 34Q46 14 32 10M90 34q4-20 18-24" fill="none"/><circle cx="31" cy="9" r="7" fill="#f5b83d"/><circle cx="109" cy="9" r="7" fill="#f5b83d"/>' + BLOB, eyes: [{ x: 46, y: 70, rx: 10, ry: 12 }, { x: 70, y: 60, rx: 13, ry: 15 }, { x: 94, y: 70, rx: 10, ry: 12 }], smile: TOOTH_SMILE }, // Marciano
  { ...base, shoes: '#ff6b6b', body: '<path d="M38 42L36 20l16 11 6-21 12 17 12-17 6 21 16-11-2 22z" fill="#f5b83d"/>' + BLOB + '<ellipse cx="70" cy="92" rx="30" ry="18" class="c thin"/><circle cx="62" cy="83" r="2.5" fill="#0a2723" stroke="none"/><circle cx="78" cy="83" r="2.5" fill="#0a2723" stroke="none"/>', smile: '<path d="M50 93q20 13 40 0" fill="none"/><path d="M56 97l4 6 4-4M76 99l4 4 4-6" fill="#fff" class="thin"/>' }, // Dinossauro
  { ...base, shoes: '#6fa8dc', body: '<path d="M28 60L22 12l36 21zM112 60l6-48-36 21z" class="c"/><path d="M33 40l-3-16 14 9zM107 40l3-16-14 9z" fill="#fff" stroke="none"/>' + BLOB + '<path d="M27 82q22-4 43 8 21-12 43-8-3 38-43 38T27 82z" fill="#fff6df" class="thin"/>', front: '<ellipse cx="70" cy="88" rx="7" ry="5" fill="#0a2723"/>', smile: '<path d="M58 98q12 9 24-1" fill="none"/>' }, // Raposa
  { ...base, shoes: '#8a6fc4', body: '<path d="M70 12q5 0 8 7l10 20 23 3q14 3 5 14l-14 18 5 26q1 15-13 11L70 101l-24 10q-14 4-13-11l5-26-14-18q-9-11 5-14l23-3 10-20q3-7 8-7z" class="c" stroke-width="5"/>' + shade('M34 96q-3 18 12 15l24-10 24 10q15 3 12-15-36 12-72 0z') + shine('M58 36q3-9 9-14'), eyes: [{ x: 58, y: 62, rx: 10, ry: 12 }, { x: 82, y: 62, rx: 10, ry: 12 }], smile: '<path d="M58 80q12 5 24 0 0 14-12 14T58 80z" fill="#6d0f3d"/><path d="M61 82q9 2 18 0l-1 4q-8 1-16 0z" fill="#fff" stroke="none"/>' }, // Estrela
  { ...base, shoes: '#ff9f43', body: '<path d="M70 20c22 0 36 16 36 42v44q0 14-14 14H48q-14 0-14-14V62c0-26 14-42 36-42z" class="c"/>' + shade('M35 96v10q0 14 14 14h43q14 0 14-14V96q-36 16-71 0z') + shine('M43 52q5-14 15-18') + '<path d="M70 20q-12-4-9-13 8-3 9 5 1-8 9-5 3 9-9 13z" fill="#f2708f"/><path d="M42 46l-5-3M98 46l5-3M44 104l-5 2M96 104l5 2M70 34v-4M88 108l3 4" class="thin"/>', smile: SMIRK, lids: true }, // Cato
];

/** Duas filas de folhas, abertas em cima. */
const LAUREL = [-1, 1].map((s) => [0, 1, 2, 3, 4].map((i) => {
  const a = (18 + i * 17) * Math.PI / 180;
  return `<path d="M0 0q-9-9 0-21 9 12 0 21z" transform="translate(${(70 + s * 42 * Math.sin(a)).toFixed(1)} ${(66 - 44 * Math.cos(a)).toFixed(1)}) rotate(${s * (i * 17 - 32)})" fill="${i % 2 ? '#8be04e' : '#3fbf5a'}" stroke-width="4"/>`;
}).join('')).join('');

/** Pela mesma ordem de ACCESSORIES. Recebe os olhos, para os óculos assentarem em qualquer cara. */
const EXTRAS: ((eyes: Design['eyes']) => string)[] = [
  () => '',
  (eyes) => {
    const y = eyes[0]!.y - 2;
    return `<path d="M${eyes[0]!.x - 20} ${y - 8}H${eyes.at(-1)!.x + 20}" stroke-width="7"/>` + eyes.map((e) => `<path d="M${e.x - e.rx - 3} ${e.y - 11}h${e.rx * 2 + 6}v9q0 14-${e.rx + 3} 14t-${e.rx + 3}-14z" fill="#0a2723"/><path d="M${e.x - 6} ${e.y - 6}l-4 9" class="shine" stroke-width="4"/>`).join('');
  },
  (eyes) => eyes.map((e) => `<circle cx="${e.x}" cy="${e.y}" r="${Math.max(e.rx, e.ry) + 3}" fill="#bff3ff" fill-opacity=".2" stroke-width="6"/><circle cx="${e.x}" cy="${e.y}" r="${Math.max(e.rx, e.ry) + 3}" stroke="#ff7a5c" stroke-width="2.8"/>`).join(''),
  () => '<path d="M36 44q0-32 34-32t34 32q-34-10-68 0z" fill="#e8503f"/><path d="M80 40q32-4 46 8-20 8-46 0z" fill="#d42f52"/><path d="M70 12v24" class="thin"/><circle cx="70" cy="11" r="4" fill="#fff" class="thin"/>',
  () => '<path d="M70-8l24 46q-24 9-48 0z" fill="#6fd0cf"/><path d="M61 12l20 9M54 25l34 13" stroke="#ff7a5c" stroke-width="6"/><circle cx="70" cy="-6" r="8" fill="#f5b83d"/>',
  () => '<path d="M23 68Q20 14 70 14t47 54" stroke-width="13"/><path d="M23 68Q20 14 70 14t47 54" stroke="#fff6e4" stroke-width="5"/><rect x="12" y="54" width="20" height="32" rx="9" fill="#ff7a5c"/><rect x="108" y="54" width="20" height="32" rx="9" fill="#ff7a5c"/>',
  () => '<path d="M94 32L72 20q-6 12 2 26zM98 32l22-14q7 14-1 27z" fill="#ff7a5c"/><circle cx="96" cy="33" r="7" fill="#f5b83d"/>',
  () => '<path d="M46 34V2h48v32z" fill="#14524a"/><path d="M46 24h48v9H46z" fill="#ff7a5c" class="thin"/><path d="M32 36q38 10 76 0" stroke-width="13"/><path d="M34 36q36 9 72 0" stroke="#2f7a6b" stroke-width="4"/>',
  () => '<path d="M46 40V21Q25 19 29 4 35-8 50-4 57-14 70-13 83-14 90-4 105-8 111 4 115 19 94 21V40q-24 7-48 0z" fill="#fff"/><path d="M46 31q24 7 48 0M59 12v10M81 12v10" fill="none" class="thin"/>',
  () => '<path d="M50 33q-10-6-1-12t-2-13M90 33q10-6 1-12t2-13" fill="none" stroke-width="4"/><path d="M30 50Q70 14 110 50" fill="none" stroke-width="13"/><path d="M30 50Q70 14 110 50" fill="none" stroke="#6fd0cf" stroke-width="5"/><circle cx="46" cy="2" r="10" fill="#ff7a5c"/><circle cx="94" cy="2" r="10" fill="#ff7a5c"/><path d="M41-1q2-4 6-4M89-1q2-4 6-4" class="shine" stroke-width="3"/>',
  (eyes) => {
    const [a, z] = [eyes[0]!, eyes.at(-1)!];
    const holes = eyes.map((e) => `M${e.x - e.rx} ${e.y}a${e.rx} ${e.ry} 0 1 0 ${e.rx * 2} 0a${e.rx} ${e.ry} 0 1 0-${e.rx * 2} 0z`).join('');
    const [top, low, peak] = [a.y - 16, a.y + 18, Math.min(...eyes.map((e) => e.y - e.ry)) - 18];
    return `<path d="M${a.x - 28} ${top}Q70 ${peak} ${z.x + 28} ${top}Q${z.x + 28} ${low} ${z.x + 2} ${low}Q76 ${low} 70 ${low - 9}Q64 ${low} ${a.x - 2} ${low}Q${a.x - 28} ${low} ${a.x - 28} ${top}z${holes}" fill="#e0314f" fill-rule="evenodd" stroke-width="5"/>`;
  },
  (eyes) => {
    const e = eyes.at(-1)!;
    const r = Math.max(e.rx, e.ry) + 3;
    return `<path d="M${e.x + r - 2} ${e.y + 6}q12 16 2 36" fill="none" stroke-width="3"/><circle cx="${e.x}" cy="${e.y}" r="${r}" fill="#bff3ff" fill-opacity=".25" stroke-width="7"/><circle cx="${e.x}" cy="${e.y}" r="${r}" fill="none" stroke="#f5b83d" stroke-width="3.5"/>`;
  },
  () => '<path d="M33 40Q33 6 70 6t37 34Q70 24 33 40z" fill="#b9793f"/><path d="M52 11q-6 10-5 22M88 11q6 10 5 22M37 24q33-14 66 0" fill="none" stroke="#7b4a22" stroke-width="3"/><path d="M35 34Q8 38 14 54q18-2 34-19zM105 34q27 4 21 20-18-2-34-19z" fill="#8f5a2b"/><path d="M70 7q-14-12-16-2 2 9 16 2zM70 7q14-12 16-2-2 9-16 2z" fill="#d99a5b" stroke-width="4"/>',
  () => LAUREL,
];

function design({ icon, extra }: Look): Design {
  const d = DESIGNS[icon] ?? DESIGNS[0]!;
  return { ...d, front: (d.front ?? '') + (EXTRAS[extra] ?? EXTRAS[0]!)(d.eyes) };
}

/** O concorrente de corpo inteiro. */
export const avatar = (look: Look, mood: Mood = 'ok', extra = ''): string => draw(design(look), COLORS[look.color]!.color, mood, extra);

/** Só a cabeça. `inherit`: usa a cor da grelha, para mudar todas de uma vez. */
export const avatarHead = (look: Look, inherit = false): string => draw(design(look), inherit ? null : COLORS[look.color]!.color, 'ok', 'head', true);

if (DESIGNS.length !== CHARACTERS.length || EXTRAS.length !== ACCESSORIES.length) throw new Error('Falta o desenho de uma personagem.');
