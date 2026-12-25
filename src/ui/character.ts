/** Motor de desenho das personagens: mascotes dos temas e concorrentes do perfil. */
/** calma, nervosa, feliz ou triste. */
export type Mood = 'ok' | 'nervous' | 'happy' | 'sad';

/**
 * Cada personagem é desenhada num quadro de 140x150 com o chão em y=146.
 * Aqui fica o que é só dela; pernas, braços, luvas, sobrancelhas e bocas de cada estado são comuns.
 */
export interface Design {
  /** Cor dos ténis. */
  shoes: string;
  body: string;
  /** Por cima da cara: lenço, lente. */
  front?: string;
  eyes: { x: number; y: number; rx: number; ry: number }[];
  /** Cor das bochechas, quando o corpo não deixa ver o rosa normal. */
  cheeks?: string;
  /** Pálpebra a meio: ar convencido. */
  lids?: boolean;
  smile: string;
}

export const shine = (d: string) => `<path class="shine" d="${d}"/>`;
export const shade = (d: string) => `<path class="shade" d="${d}"/>`;
export const OPEN_SMILE = '<path d="M55 86q15 5 30 0 0 17-15 17T55 86z" fill="#6d0f3d"/><path d="M58 88q12 3 24 0l-1 5q-11 2-22 0z" fill="#fff" stroke="none"/><path d="M62 99q8-6 16 0-8 6-16 0z" fill="#f58a7e" stroke="none"/>';
export const TOOTH_SMILE = '<path d="M56 89q14 11 28 0" fill="none"/><path d="M66 94h9v6q-4.5 2-9 0z" fill="#fff" class="thin"/>';
export const SMIRK = '<path d="M57 90q17 9 27-5" fill="none"/><path d="M82 82q4 1 5 5" fill="none" class="thin"/>';

const MOUTHS: Record<Exclude<Mood, 'ok'>, string> = {
  happy: '<path d="M51 82q19 6 38 0 1 25-19 25T51 82z" fill="#6d0f3d"/><path d="M54 84q16 4 32 0l-1 6q-15 3-30 0z" fill="#fff" stroke="none"/><path d="M60 101q10-9 20 0-10 9-20 0z" fill="#f58a7e" stroke="none"/>',
  nervous: '<rect x="56" y="86" width="28" height="12" rx="5" fill="#fff"/><path d="M63 86v12M70 86v12M77 86v12M56 92h28" class="thin" stroke-width="2"/>',
  sad: '<path d="M58 98q12-13 24 0" fill="none"/>',
};
/** Braço esquerdo de cada pose e sítio da luva; o direito é o espelho. */
const ARMS = {
  ok: ['M32 86Q12 92 15 110', 15, 113, 190],
  wave: ['M32 84Q6 82 9 54', 9, 47, -12],
  happy: ['M34 78Q8 68 12 34', 12, 27, -8],
  nervous: ['M26 96Q20 122 42 108', 45, 103, 60],
  sad: ['M34 92Q22 106 25 124', 25, 127, 180],
} as const;

const GLOVE = '<path d="M-11 3c-3-4-2-13 2-13 3 0 3 3 3 5 0-6 2-10 6-10s5 4 5 9c1-3 3-5 6-3 3 2 1 10-1 14-2 5-6 7-10 7-6 0-9-4-11-9z" fill="#fff"/><path d="M-6 6q6 4 13 0" fill="none" class="thin"/>';
function arm(pose: keyof typeof ARMS, side: 'l' | 'r'): string {
  const [d, x, y, turn] = ARMS[pose];
  const art = `<path d="${d}" class="edge"/><path d="${d}" class="limb"/><g transform="translate(${x} ${y}) rotate(${turn})">${GLOVE}</g>`;
  return side === 'l' ? `<g class="arm-l">${art}</g>` : `<g transform="matrix(-1 0 0 1 140 0)"><g class="arm-r">${art}</g></g>`;
}
const leg = (x: number, color: string) => `<path d="M${x} 112v24" class="edge"/><path d="M${x} 112v24" class="limb"/>`
  + (x < 70 ? `<path d="M${x + 8} 143V131h-13q-15 1-16 12z" fill="${color}"/><path d="M${x - 22} 143h31" stroke="#fff" stroke-width="4"/>` : `<path d="M${x - 8} 143V131h13q15 1 16 12z" fill="${color}"/><path d="M${x + 22} 143h-31" stroke="#fff" stroke-width="4"/>`);

function faceOf(d: Design, mood: Mood): string {
  const small = mood === 'nervous';
  const white = d.eyes.map((e) => `<ellipse cx="${e.x}" cy="${e.y}" rx="${e.rx}" ry="${e.ry}" fill="#fff"/>`).join('');
  const pupils = d.eyes.map((e) => { const r = e.rx * (small ? 0.34 : 0.6); return `<circle cx="${e.x}" cy="${e.y + 1}" r="${r}"/><circle cx="${e.x + r * 0.35}" cy="${e.y + 1 - r * 0.4}" r="${r * 0.36}" class="glint"/>`; }).join('');
  const lids = d.lids && mood === 'ok' ? d.eyes.map((e) => { const w = e.rx * 0.95; return `<path d="M${e.x - w} ${e.y - 4}a${e.rx} ${e.ry} 0 0 1 ${w * 2} 0z" class="c"/>`; }).join('') : '';
  const closed = d.eyes.map((e) => `<path d="M${e.x - e.rx + 1} ${e.y + 4}q${e.rx - 1}-${e.ry * 1.5} ${e.rx * 2 - 2} 0" fill="none" stroke-width="5"/>`).join('');
  const brows = d.eyes.map((e) => { const s = e.x > 70 ? -1 : e.x < 70 ? 1 : 1; const y = e.y - e.ry - 6; const worried = small || mood === 'sad';
    return `<path d="M${e.x - s * e.rx * 0.8} ${y + (worried ? 4 : 1)}Q${e.x} ${y - (worried ? 2 : 6)} ${e.x + s * e.rx * 0.8} ${y - (worried ? 5 : 0)}" fill="none" stroke-width="4.5"/>`; }).join('');
  const extra = small ? '<path class="drop" d="M116 34q9 12 0 16-9-4 0-16z"/>' : mood === 'sad' ? `<path class="drop tear" d="M${d.eyes[0]!.x - 6} 80q7 9 0 13-7-4 0-13z"/>` : '';
  return `<g class="cheeks" ${d.cheeks ? `style="fill:${d.cheeks};opacity:.9"` : ''}><ellipse cx="42" cy="85" rx="7" ry="4.5"/><ellipse cx="98" cy="85" rx="7" ry="4.5"/></g>${mood === 'happy' ? `<g>${closed}</g>` : `<g class="eyes">${white}<g class="pupils">${pupils}</g>${lids}</g>`}
    <g class="brows">${brows}</g><g class="mouth">${mood === 'ok' ? d.smile : MOUTHS[mood]}</g>${d.front ?? ''}${extra}`;
}

/** `head`: só a cabeça, para botões e grelhas. Sem `color`, herda a cor `--c` de quem a contém. */
export function draw(d: Design, color: string | null, mood: Mood, extra = '', head = false): string {
  const arms = head ? '' : arm(mood, 'l') + arm(mood === 'ok' && extra.includes('wave') ? 'wave' : mood, 'r');
  const legs = head ? '' : leg(55, d.shoes) + leg(85, d.shoes);
  return `<svg class="mascot ${mood} ${extra}" ${color ? `style="--c:${color}"` : ''} viewBox="${head ? '4 -4 132 132' : '0 0 140 150'}" aria-hidden="true">${head ? '' : '<ellipse class="floor" cx="70" cy="145" rx="42" ry="5"/>'}
    <g class="jump">${legs}<g class="torso">${mood === 'nervous' ? '' : arms}${d.body}${faceOf(d, mood)}${mood === 'nervous' ? arms : ''}</g></g></svg>`;
}
