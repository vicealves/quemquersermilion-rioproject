import type { ThemeId } from '../game/types';
import { draw, OPEN_SMILE, shade, shine, SMIRK, TOOTH_SMILE, type Design, type Mood } from './character';

/** Cor de luz de cada tema: moldura do ecrã e corpo da mascote. */
export const THEME_COLORS: Record<ThemeId, string> = {
  historia: '#ffb45e', geografia: '#ffb02e', ciencia: '#2fd48f', natureza: '#8ddb4a', astronomia: '#a78bff', literatura: '#ff8f5c',
  arte: '#ff6f91', musica: '#ff5fa8', cinema: '#ff6b6b', desporto: '#4fc3ff', portugal: '#3ddc84', cultura: '#ffd23f',
  tecnologia: '#35d6f2', invencoes: '#ffe066', mitologia: '#c77dff', lingua: '#5aa9ff', comida: '#ff9f43', corpo: '#ff7b9c',
  politica: '#6fa8ff', matematica: '#45e0d0', celebridades: '#ffcf5c', misterios: '#9d8cff',
};

const speaker = (x: number) => `<g class="speaker"><circle cx="${x}" cy="97" r="15" fill="#4a1550"/><circle cx="${x}" cy="97" r="8.5" fill="#7d2a80" class="thin"/><circle cx="${x}" cy="97" r="3" fill="#ffd23f" class="thin"/></g>`;

/** Peça que mexe; `x y` é o eixo. Os gestos (wag, hop, glow, fall, rise, thump, post) estão no CSS. */
const part = (cls: string, x: number, y: number, art: string) => `<g class="${cls}" style="transform-origin:${x}px ${y}px">${art}</g>`;
const later = (s: number, art: string) => art.replace('style="', `style="animation-delay:-${s}s;`);
/** Letra em traço, com contorno. */
const letter = (d: string, color: string) => `<path d="${d}" fill="none" stroke-width="11"/><path d="${d}" fill="none" stroke="${color}" stroke-width="5"/>`;
const EYES = [{ x: 56, y: 66, rx: 12, ry: 14 }, { x: 84, y: 66, rx: 12, ry: 14 }];
const star = (x: number, y: number) => `<path d="M${x} ${y - 9}q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9z" fill="#fff" class="thin"/>`;

const DESIGNS: Record<ThemeId, Design> = {
  // Ampulheta avó: óculos redondos e areia a cair.
  historia: {
    shoes: '#8b5cff', eyes: EYES, smile: TOOTH_SMILE,
    body: `<path d="M42 16h56q0 18-20 26 36 6 36 38 0 24-14 32H40q-14-8-14-32 0-32 36-38-20-8-20-26z" fill="#e4f6ff"/><path d="M48 24h44q-5 10-22 16-17-6-22-16z" class="c thin"/>
      ${part('fall', 70, 40, '<path d="M70 38v8" stroke="#ff9f1a" stroke-width="4"/>')}<path d="M28 90q42-10 84 0-1 15-12 22H40q-11-7-12-22z" class="c thin"/>
      <rect x="32" y="4" width="76" height="14" rx="6" fill="#b5642a"/><rect x="24" y="108" width="92" height="14" rx="6" fill="#b5642a"/>${shine('M34 74q2-12 11-18')}`,
    front: '<g fill="none" stroke="#b5642a" stroke-width="3.5"><circle cx="55" cy="67" r="17"/><circle cx="85" cy="67" r="17"/></g>',
  },
  // Bússola aventureira: a agulha gira no topo como uma hélice.
  geografia: {
    shoes: '#ff4f6d',
    body: `<path d="M62 14h16v16H62z" fill="#d98200"/><g class="needle"><path d="M70 5L40 12l30 7z" fill="#ff4f6d"/><path d="M70 5l30 7-30 7z" fill="#35a7ff"/><circle cx="70" cy="12" r="4" fill="#fff" class="thin"/></g>
      <circle cx="70" cy="73" r="47" class="c"/>${shade('M25 86a47 47 0 0 0 90 0q-45 32-90 0z')}<circle cx="70" cy="72" r="37" fill="#fff6df" class="thin"/>
      <path d="M70 38v5M36 72h5M99 72h5" class="thin"/>${shine('M33 53q8-15 23-20')}`,
    front: '<path d="M33 104q37 17 74 0l3 10q-40 20-80 0z" fill="#ff4f6d"/><path d="M95 112l17 3-6 6 4 8-19-9z" fill="#ff4f6d"/><path d="M48 112l2 1M62 115h2M76 115h2" stroke="#fff"/>',
    eyes: [{ x: 56, y: 66, rx: 12, ry: 14 }, { x: 84, y: 66, rx: 12, ry: 14 }],
    smile: OPEN_SMILE,
  },
  // Microscópio curioso: um olho aumentado pela lente.
  ciencia: {
    shoes: '#8b5cff',
    cheeks: '#ff8f9f',
    body: `<g transform="rotate(-14 70 40)"><path d="M57 14h26v32H57z" fill="#f4f2ff"/><path d="M57 34h26" class="thin"/><rect x="51" y="3" width="38" height="13" rx="6" fill="#8b5cff"/></g>
      <rect x="22" y="108" width="96" height="14" rx="7" fill="#f4f2ff"/><g class="knob"><circle cx="24" cy="66" r="11" fill="#ffd23f"/><path d="M24 59v14M17 66h14" class="thin"/></g>
      <rect x="28" y="36" width="84" height="80" rx="34" class="c"/>${shade('M30 92q2 24 32 24h16q30 0 32-24-40 28-80 0z')}${shine('M37 62q2-15 16-19')}`,
    front: '<g class="lens"><circle cx="88" cy="66" r="21" fill="#bff3ff" fill-opacity=".18" stroke-width="6"/><circle cx="88" cy="66" r="21" fill="none" stroke="#ffd23f" stroke-width="3"/><path d="M75 57q4-7 11-8" class="shine"/></g>',
    eyes: [{ x: 53, y: 67, rx: 10, ry: 12 }, { x: 87, y: 66, rx: 16, ry: 17 }],
    smile: TOOTH_SMILE,
  },
  // Vaso calmo, com folhas ao vento.
  natureza: {
    shoes: '#ffd23f', eyes: EYES, smile: '<path d="M57 89q13 10 26 0" fill="none"/>',
    body: `${part('wag', 70, 40, '<path d="M70 42Q34 40 24 10q34-2 46 32z" class="c"/><path d="M70 42Q106 40 116 10 82 8 70 42z" class="c"/><path d="M70 42Q52 18 70-4q18 22 0 46z" class="c"/><path d="M70 36V12M58 30L38 18M82 30l20-12" class="thin"/>')}
      <path d="M28 50h84l-9 62q-1 8-10 8H47q-9 0-10-8z" fill="#ff8f5c"/>${shade('M34 92l3 20q1 8 10 8h46q9 0 10-8l3-20q-36 18-72 0z')}<rect x="20" y="36" width="100" height="16" rx="7" fill="#ffa878"/>${shine('M30 44h12')}`,
  },
  // Foguetão destemido: a chama treme.
  astronomia: {
    shoes: '#35d6f2', eyes: EYES, smile: OPEN_SMILE,
    body: `${part('flame', 70, 116, '<path d="M60 116q-3 12 10 24 13-12 10-24z" fill="#ff7a45" class="thin"/><path d="M66 116q-1 7 4 13 5-6 4-13z" fill="#ffd23f" stroke="none"/>')}
      <path d="M34 76Q10 90 14 120l24-8zM106 76q24 14 20 44l-24-8z" class="c"/><path d="M70 0c32 20 46 62 36 112-1 5-4 8-9 8H43c-5 0-8-3-9-8C24 62 38 20 70 0z" fill="#f4f2ff"/><path d="M70 0c14 9 24 22 30 38q-30 8-60 0C46 22 56 9 70 0z" class="c"/>${shade('M33 98q1 22 10 22h54q9 0 10-22-37 20-74 0z')}<path d="M34 110q36 9 72 0" class="thin"/>${shine('M56 22q4-6 9-10')}`,
  },
  // Livro sonhador, de marcador ao vento.
  literatura: {
    shoes: '#35a7ff', eyes: EYES, cheeks: '#ff4f6d', smile: '<path d="M60 89q10 9 20 0" fill="none"/>',
    body: `${part('wag', 96, 26, '<path d="M88 28V-2l8 7 8-7v30z" fill="#ff4f9a"/>')}<path d="M34 14h80q8 0 8 8v82H34z" fill="#fffaf0"/><path d="M114 22v80M118 22v80" class="thin" stroke-width="1.6"/>
      <rect x="20" y="24" width="92" height="96" rx="9" class="c"/>${shade('M20 24h13v96H29q-9 0-9-9z')}<path d="M33 26v92" class="thin"/><path d="M96 25h7q9 0 9 9v8zM96 119h7q9 0 9-9v-8z" fill="#ffd23f" class="thin"/>${shine('M42 34h16')}`,
  },
  // Bisnaga trapalhona: a tinta escorre da tampa.
  arte: {
    shoes: '#ffd23f', eyes: EYES, smile: '<path d="M56 88q14 11 28 0" fill="none"/><path d="M70 93q0 12 7 11 6-1 4-13z" fill="#ff4f6d" class="thin"/>',
    body: `<path d="M56 22h28v12H56z" fill="#cfc9ff"/><rect x="50" y="0" width="40" height="22" rx="5" fill="#8b5cff"/><path d="M60 5v12M70 5v12M80 5v12" class="thin"/>
      <path d="M52 32h36q22 4 22 24l4 56H26l4-56q0-20 22-24z" fill="#f4f2ff"/><path d="M31 48q39-9 78 0l4 52H27z" class="c thin"/><path d="M22 108h96v13H22z" fill="#cfc9ff"/><path d="M36 111v7M48 111v7M60 111v7M72 111v7M84 111v7M96 111v7M108 111v7" class="thin"/>
      <path d="M84 27q18-1 23 10 6 16-1 22-7-2-6-12-2-7-9-7-9 0-13-6 0-6 6-7z" fill="#35d6f2" class="thin"/>${part('fall', 105, 62, '<path d="M105 60q6 8 0 11-6-3 0-11z" fill="#35d6f2" class="thin"/>')}${shine('M38 66q0-9 5-12')}`,
  },
  // Rádio convencido: as colunas batem ao ritmo.
  musica: {
    shoes: '#35d6f2',
    body: `<path d="M104 42L122 10" stroke-width="5"/><circle cx="122" cy="10" r="6" fill="#ffd23f"/><path d="M42 42V28q0-6 6-6h36q6 0 6 6v14" fill="none" stroke-width="13"/><path d="M42 42V28q0-6 6-6h36q6 0 6 6v14" fill="none" stroke="#f4f2ff" stroke-width="6"/>
      <rect x="12" y="38" width="116" height="80" rx="24" class="c"/>${shade('M14 98q0 20 24 20h64q24 0 24-20-56 22-112 0z')}${speaker(33)}${speaker(107)}${shine('M22 62q1-14 15-16')}<path d="M88 47h5M99 47h5" stroke="#ffd23f" stroke-width="6"/>`,
    eyes: [{ x: 57, y: 68, rx: 12, ry: 14 }, { x: 83, y: 68, rx: 12, ry: 14 }],
    lids: true,
    smile: SMIRK,
  },
  // Claquete mandona: a tampa bate.
  cinema: {
    shoes: '#ffd23f', eyes: [{ x: 56, y: 69, rx: 12, ry: 13 }, { x: 84, y: 69, rx: 12, ry: 13 }], smile: '<path d="M57 88h26v9q-13 5-26 0z" fill="#fff"/><path d="M58 92h24M66 88v10M74 88v10" class="thin"/>', cheeks: '#b3123f',
    body: `<rect x="20" y="42" width="100" height="78" rx="10" class="c"/>${shade('M22 100q0 20 14 20h68q14 0 14-20-48 18-96 0z')}<path d="M20 32h100v16H20z" fill="#fff"/><path d="M32 32h14l-8 16H24zM62 32h14l-8 16H54zM92 32h14l-8 16H84z" fill="#0b0930" stroke="none"/><path d="M20 32h100v16H20z" fill="none"/>
      ${part('clap', 22, 30, '<path d="M20 13h100v16H20z" fill="#fff"/><path d="M24 13h14l8 16H32zM54 13h14l8 16H62zM84 13h14l8 16H92z" fill="#0b0930" stroke="none"/><path d="M20 13h100v16H20z" fill="none"/><circle cx="26" cy="30" r="4" fill="#ffd23f" class="thin"/>')}`,
  },
  // Apito enérgico: a bolinha salta lá dentro.
  desporto: {
    shoes: '#ff4f6d', eyes: [{ x: 54, y: 68, rx: 12, ry: 14 }, { x: 82, y: 68, rx: 12, ry: 14 }], smile: OPEN_SMILE,
    body: `<path d="M20 58Q4 46 12 30t18 2" fill="none" stroke-width="13"/><path d="M20 58Q4 46 12 30t18 2" fill="none" stroke="#ffd23f" stroke-width="5"/>
      ${part('hop', 56, 30, '<circle cx="56" cy="25" r="10" fill="#ff7a45" class="thin"/>')}<path d="M58 28h70q6 0 6 6v18q0 6-6 6h-17q5 9 5 18a47 47 0 1 1-58-48z" class="c"/><path d="M121 30v26" class="thin"/><path d="M42 33q12-6 28-5v9q-12 0-22 5z" fill="#0b0930"/>${shade('M22 84q7 39 47 39t47-39q-46 32-94 0z')}${shine('M84 38h26')}`,
  },
  // Galo de barro orgulhoso, pintado à mão.
  portugal: {
    shoes: '#ffd23f', eyes: EYES, smile: '<path d="M60 92q10 8 20 0" fill="none"/>', cheeks: '#ff4f6d',
    body: `<path d="M98 92Q104 40 122 18q10 10 6 24 8 2 8 16-2 26-38 38z" fill="#ff4f6d"/><path d="M104 86q4-32 18-48M106 90q18-10 22-28" stroke="#ffd23f" stroke-width="5" fill="none"/>
      ${part('wag', 70, 34, '<path d="M46 38q-10-22 6-22 2-18 16-14 14-6 16 12 18-2 10 24z" fill="#ff4f6d"/>')}<path d="M70 28c27 0 42 18 42 46 0 30-14 47-42 47S28 104 28 74c0-28 15-46 42-46z" class="c"/>${shade('M29 88q4 33 41 33t41-33q-41 28-82 0z')}
      <g stroke="none"><path d="M70 119q-14-7-9-13 5-4 9 2 4-6 9-2 5 6-9 13z" fill="#ff4f6d"/><circle cx="48" cy="107" r="3.5" fill="#ffd23f"/><circle cx="92" cy="107" r="3.5" fill="#ffd23f"/><circle cx="38" cy="97" r="3" fill="#fff"/><circle cx="102" cy="97" r="3" fill="#fff"/></g>${shine('M38 54q7-13 18-17')}`,
    front: '<path d="M61 76q9-5 18 0l-9 11z" fill="#ffb02e" class="thin"/>',
  },
  // Peça de puzzle esperta: o encaixe de cima mexe.
  cultura: {
    shoes: '#ff4f9a', eyes: EYES, smile: SMIRK,
    body: `${part('wag', 70, 38, '<path d="M62 40V30a15 15 0 1 1 16 0v10z" class="c"/>')}<path d="M36 36h68q8 0 8 8v14q14-7 19 6 1 15-19 9v39q0 8-8 8H36q-8 0-8-8V76q12 5 12-6t-12-6V44q0-8 8-8z" class="c"/><path d="M64 36h12" stroke="var(--c)" stroke-width="7" stroke-linecap="butt"/>${shade('M28 98v14q0 8 8 8h68q8 0 8-8V98q-42 16-84 0z')}${shine('M38 46h12')}`,
  },
  // Computador antigo: óculos quadrados e cursor a piscar.
  tecnologia: {
    shoes: '#ff4f9a', eyes: [{ x: 56, y: 64, rx: 11, ry: 12 }, { x: 84, y: 64, rx: 11, ry: 12 }], smile: TOOTH_SMILE,
    body: `<path d="M34 16l8-12h56l8 12" fill="#cfc9ff"/><rect x="14" y="14" width="112" height="108" rx="13" fill="#f4f2ff"/>${shade('M15 108q0 14 12 14h86q12 0 12-14z')}<rect x="24" y="24" width="92" height="84" rx="11" class="c thin"/>${shine('M34 40q0-6 7-7')}
      <path d="M32 115h30" class="thin"/><circle cx="108" cy="115" r="3" fill="#2edb84" stroke="none"/>${part('blinker', 100, 98, '<path d="M94 101h12" stroke="#fff" stroke-width="5"/>')}`,
    front: '<g fill="none" class="thin" stroke-width="3.5"><rect x="40" y="48" width="28" height="32" rx="7"/><rect x="72" y="48" width="28" height="32" rx="7"/><path d="M68 62h4M40 60l-10-3M100 60l10-3"/></g>',
  },
  // Lâmpada cheia de ideias: o filamento brilha.
  invencoes: {
    shoes: '#35a7ff', eyes: EYES, smile: OPEN_SMILE,
    body: `${part('glow', 70, 60, '<path d="M14 24L4 16M126 24l10-8M40 4l-5-9M100 4l5-9" stroke="#ffe066" stroke-width="6"/>')}<path d="M46 100h48v16q0 7-7 7H53q-7 0-7-7z" fill="#cfc9ff"/><path d="M70 8c30 0 49 21 49 48 0 26-15 36-23 54H44C36 92 21 82 21 56 21 29 40 8 70 8z" class="c"/>
      ${shade('M29 82q9 13 15 28h52q6-15 15-28-41 24-82 0z')}${part('glow', 70, 30, '<path d="M50 34l8-14 8 14 8-14 8 14 8-14" fill="none" stroke="#ff7a1a" stroke-width="4"/>')}${shine('M31 50q3-16 14-24')}`,
  },
  // Ânfora misteriosa: sai fumo.
  mitologia: {
    shoes: '#ffd23f', eyes: EYES, lids: true, smile: SMIRK,
    body: `${part('rise', 70, 14, '<path d="M60 14q-10-8 0-14 2-9 12-6 12-2 10 8 8 6-2 12z" fill="#8ff0e4" class="thin"/>')}<path d="M52 30Q18 22 20 56q1 12 12 14M88 30q34-8 32 26-1 12-12 14" fill="none" stroke-width="14"/><path d="M52 30Q18 22 20 56q1 12 12 14M88 30q34-8 32 26-1 12-12 14" fill="none" stroke="#ffd23f" stroke-width="6"/>
      <path d="M52 22h36q0 16 12 24 14 10 14 32 0 26-20 42H46Q26 104 26 78q0-22 14-32 12-8 12-24z" class="c"/><rect x="44" y="14" width="52" height="12" rx="6" fill="#ffd23f"/>${shade('M27 88q3 20 19 32h48q16-12 19-32-43 24-86 0z')}<path d="M42 113h7v-5h7v5h7v-5h7v5h7v-5h7v5h7v-5h7" stroke="#ffd23f" stroke-width="3.2" fill="none"/>${shine('M37 62q3-7 9-11')}`,
  },
  // Balão de fala tagarela: as letras saltam.
  lingua: {
    shoes: '#ff9f43', eyes: EYES, smile: OPEN_SMILE,
    body: `${part('hop', 34, 30, letter('M24 28l9-22 9 22M28 20h11', '#ffd23f'))}${later(.3, part('hop', 70, 24, letter('M78 6a10 10 0 1 0 0 14M71 24q5 3-1 6', '#ff6fa5')))}${later(.6, part('hop', 106, 30, letter('M97 7h16L98 27h17', '#4fe3a1')))}
      <path d="M46 34h48q32 0 32 40 0 42-32 42H50q-10 10-34 10 10-8 10-20Q14 98 14 74q0-40 32-40z" class="c"/>${shade('M16 88q2 12 10 18 0 12-10 20 24 0 34-10h44q28 0 31-30-53 24-109 2z')}${shine('M25 62q3-14 14-18')}`,
  },
  // Panela gulosa: a tampa salta com o vapor.
  comida: {
    shoes: '#ff4f6d', eyes: [{ x: 56, y: 68, rx: 12, ry: 13 }, { x: 84, y: 68, rx: 12, ry: 13 }], smile: '<path d="M55 87q15 8 30 0" fill="none"/><path d="M73 91q0 12 7 11 7-2 4-14z" fill="#ff4f6d" class="thin"/>',
    body: `<path d="M24 60H10v16h14M116 60h14v16h-14" fill="none" stroke-width="12"/><path d="M24 60H10v16h14M116 60h14v16h-14" fill="none" stroke="#cfc9ff" stroke-width="4.5"/><path d="M20 44h100v52q0 25-25 25H45q-25 0-25-25z" class="c"/>${shade('M21 92q-1 29 24 29h50q25 0 24-29-49 24-98 0z')}${shine('M30 60v12')}
      ${part('lid', 22, 42, '<circle cx="70" cy="10" r="8" fill="#ff4f6d"/><path d="M22 42q4-25 48-25t48 25z" fill="#f4f2ff"/><path d="M40 31q8-6 18-7" class="thin"/>')}<rect x="15" y="39" width="110" height="10" rx="5" fill="#cfc9ff"/>`,
  },
  // Coração carinhoso: bate, com um penso.
  corpo: {
    shoes: '#35d6f2', eyes: EYES, smile: TOOTH_SMILE, cheeks: '#c2185b',
    body: part('thump', 70, 76, `<path d="M70 124C52 122 10 92 14 52 18 18 56 12 70 36 84 12 122 18 126 52c4 40-38 70-56 72z" class="c"/>${shade('M20 80c10 26 38 42 50 44 12-2 40-18 50-44q-50 32-100 0z')}${shine('M27 50q2-14 15-18')}<g transform="rotate(38 104 40)"><rect x="90" y="34" width="28" height="12" rx="6" fill="#ffd9b0" class="thin"/><path d="M101 38v4M107 38v4" class="thin"/></g>`),
  },
  // Urna séria: o voto entra na ranhura.
  politica: {
    shoes: '#ff4f6d', eyes: [{ x: 56, y: 72, rx: 12, ry: 12 }, { x: 84, y: 72, rx: 12, ry: 12 }], smile: '<path d="M59 94h22" fill="none"/>',
    body: `${part('post', 70, 40, '<path d="M50 2h40v44H50z" fill="#fff"/><path d="M60 18l7 8 13-15" fill="none" stroke="#2edb84" stroke-width="5"/>')}<path d="M22 46h96v66q0 9-9 9H31q-9 0-9-9z" class="c"/>${shade('M23 98v14q0 9 9 9h76q9 0 9-9V98q-47 18-94 0z')}<rect x="14" y="34" width="112" height="17" rx="6" fill="#f4f2ff"/><path d="M46 40h48" stroke-width="6"/><path d="M52 113h36" stroke="#fff" stroke-width="5"/>`,
  },
  // Calculadora certinha: as teclas acendem.
  matematica: {
    shoes: '#ff7a45', eyes: EYES, smile: '<path d="M57 90q13 7 26 0" fill="none"/>',
    body: `<rect x="24" y="2" width="92" height="120" rx="15" class="c"/>${shade('M25 104v4q0 14 14 14h62q14 0 14-14v-4q-45 12-90 0z')}<rect x="33" y="11" width="74" height="26" rx="6" fill="#0f3d46" class="thin"/><g stroke="#8ff0bd" stroke-width="4" fill="none"><path d="M44 24h12M50 18v12M66 19l9 10M75 19l-9 10M86 21h12M86 28h12"/></g>
      ${['#ffd23f', '#ff6f91', '#fff', '#ffd23f'].map((c, i) => later(i * .4, part('glow', 0, 0, `<rect x="${34 + i * 19}" y="109" width="15" height="8" rx="3" fill="${c}" class="thin" stroke-width="2"/>`))).join('')}`,
  },
  // Microfone de palco, vaidoso.
  celebridades: {
    shoes: '#8b5cff', eyes: EYES, lids: true, smile: SMIRK,
    body: `<rect x="16" y="54" width="16" height="22" rx="6" fill="#ff4f9a"/><rect x="108" y="54" width="16" height="22" rx="6" fill="#ff4f9a"/><rect x="26" y="0" width="88" height="122" rx="40" class="c"/><path d="M52 11h36M42 21h56M37 31h66" stroke-width="5.5"/><path d="M70 2v36" stroke-width="15" stroke-linecap="butt"/><path d="M70 2v36" stroke="#f4f2ff" stroke-width="7" stroke-linecap="butt"/><path d="M27 40h86v66H27z" fill="#fff6df" class="thin"/>${shade('M28 94v12h84V94q-42 14-84 0z')}<path d="M50 114h40" stroke-width="5"/>
      ${part('glow', 0, 0, star(18, 26))}${later(.8, part('glow', 0, 0, star(125, 40)))}`,
  },
  // Lupa desconfiada, de chapéu.
  misterios: {
    shoes: '#ffd23f', eyes: EYES, lids: true, smile: '<path d="M59 93q12-6 22 1" fill="none"/>',
    body: `<path d="M100 100l26 24" stroke-width="20"/><path d="M104 104l22 20" stroke="#b5642a" stroke-width="11"/><circle cx="70" cy="75" r="47" class="c"/><circle cx="70" cy="75" r="37" fill="#e4f6ff" class="thin"/>${shade('M25 90a47 47 0 0 0 90 0q-45 32-90 0z')}`,
    front: part('wag', 70, 42, '<path d="M38 36q0-34 16-36 8 0 16 5 8-5 16-5 16 2 16 36z" fill="#5b3fd0"/><path d="M38 28q32 9 64 0v9H38z" fill="#ff4f9a" class="thin"/><path d="M18 40q52-14 104 0-8 9-52 9t-52-9z" fill="#5b3fd0"/>'),
  },
};

/** Desenho decorativo: o nome do tema está sempre escrito ao lado. `head`: sem braços nem pernas, para a lista de temas. */
export const mascot = (theme: ThemeId, mood: Mood = 'ok', extra = '', head = false): string => draw(DESIGNS[theme], THEME_COLORS[theme], mood, extra, head);
