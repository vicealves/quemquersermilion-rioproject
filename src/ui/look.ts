/** Aparência: seguir o telemóvel, ou forçar claro ou escuro. */
export const LOOKS = { sistema: 'Automático', claro: 'Claro', escuro: 'Escuro' } as const;
export type Look = keyof typeof LOOKS;
const KEY = 'quiz.look'; // O index.html também lê esta chave.

export function currentLook(): Look {
  const look = document.documentElement.dataset.look ?? '';
  return Object.hasOwn(LOOKS, look) ? (look as Look) : 'sistema';
}

export function setLook(look: string): void {
  if (!Object.hasOwn(LOOKS, look)) return;
  document.documentElement.dataset.look = look;
  try {
    localStorage.setItem(KEY, look);
  } catch {
    // Sem armazenamento: vale até fechar o jogo.
  }
}
