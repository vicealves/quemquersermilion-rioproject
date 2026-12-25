import { audible, soundSettings } from './sound';

/** Peças usadas por vários ecrãs. */
export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const pts = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const icon = (d: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export const ICONS = {
  jogar: icon('<path d="M7 4.5v15l12-7.5z"/>'),
  recordes: icon('<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.5 5M17 6h3c0 3-1 5-3.5 5M12 15v5M8 20h8"/>'),
  perfil: icon('<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>'),
  regras: icon('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.7 2.4c-.8.4-1.2.9-1.2 1.8M12 17v.01"/>'),
  back: icon('<path d="M15 5l-7 7 7 7"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  metade: icon('<path d="M18 5L6 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
  publico: icon('<path d="M5 20v-7M12 20V4M19 20v-10"/>'),
  trocar: icon('<path d="M4 9h15l-4-4M20 15H5l4 4"/>'),
  dado: icon('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>'),
  som: icon('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.2a8.2 8.2 0 0 1 0 11.6"/>'),
  mudo: icon('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  cadeado: icon('<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  dia: icon('<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4M9 15l2 2 4-3.5"/>'),
  liga: icon('<path d="M12 3.5l2.6 5.2 5.8.8-4.2 4.1 1 5.7L12 16.6l-5.2 2.7 1-5.7-4.2-4.1 5.8-.8z"/>'),
  bandeira: icon('<path d="M6 21V4M6 5h11l-2.5 4L17 13H6"/>'),
  ok: icon('<path d="M5 13l5 5L19 7"/>'),
};

/** Um só foco, a pique sobre a personagem. O CSS de cada ecrã diz onde fica e onde acaba. */
export const SPOT = '<div class="spot" aria-hidden="true"><b></b><svg viewBox="0 0 48 28"><path d="M24 0v8" fill="none"/><path d="M13 6h22l6 14H7z" fill="#2f7a6b"/><path d="M4 19h40v6H4z" class="glass"/></svg></div>';

/** Cala ou liga a música e os efeitos. */
export const soundButton = (): string => {
  const on = audible(soundSettings());
  return `<button class="sound" data-action="mute" aria-label="Som" aria-pressed="${on}">${on ? ICONS.som : ICONS.mudo}</button>`;
};
