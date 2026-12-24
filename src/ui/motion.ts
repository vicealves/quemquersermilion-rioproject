/** Animações: seguem o sistema até o jogador mexer no interruptor do perfil. A classe `calm` pára-as todas no CSS. */
const KEY = 'quiz.motion';
const system = () => matchMedia('(prefers-reduced-motion: reduce)');
let chosen: boolean | null = null;

/** A escolha guardada. `null`: o jogador nunca escolheu. */
export const readMotion = (saved: string | null): boolean | null => (saved === 'sim' ? true : saved === 'nao' ? false : null);

export const motionOn = (): boolean => chosen ?? !system().matches;

const apply = () => document.documentElement.classList.toggle('calm', !motionOn());

export function setMotion(on: boolean): void {
  chosen = on;
  apply();
  try {
    localStorage.setItem(KEY, on ? 'sim' : 'nao');
  } catch {
    // Sem armazenamento: vale até fechar o jogo.
  }
}

export function startMotion(): void {
  try {
    chosen = readMotion(localStorage.getItem(KEY));
  } catch {
    // Sem armazenamento: segue o sistema.
  }
  system().addEventListener('change', apply);
  apply();
}
