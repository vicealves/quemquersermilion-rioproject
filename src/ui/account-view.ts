import { log } from '../log';
import { legalFooter, legalLinks } from './legal';
import { mascot } from './mascots';
import { esc, ICONS, SPOT } from './parts';

export interface AccountState {
  /** `espera`: este dispositivo tem conta, mas a sessão ainda não foi confirmada. */
  status: 'fora' | 'espera' | 'dentro';
  email: string;
  /** Entra com palavra-passe, e não com o Google. */
  password: boolean;
  /** Há partidas por enviar. */
  pending: boolean;
  admin: boolean;
}

export type AccountMode = 'criar' | 'entrar';

const GOOGLE = '<svg class="google" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

/** Entrar ou criar conta. */
export function accountView(mode: AccountMode): string {
  const fresh = mode === 'criar';
  return `<main class="result gate account studio lights"><header><button class="quit" data-tab="perfil" aria-label="Voltar">${ICONS.back}</button></header>
    <div class="set">${SPOT}<div class="lone">${mascot('tecnologia', 'ok', 'wave')}<i></i></div></div>
    <h1 tabindex="-1">${fresh ? 'Cria a tua conta' : 'Entra na tua conta'}</h1>
    <p>${fresh ? 'O teu progresso fica guardado, mesmo que troques de telemóvel.' : 'Vamos buscar o teu progresso.'}</p>
    ${fresh ? `<div class="accept"><label><input id="accept" type="checkbox" form="account" required aria-describedby="accept-error"/><i></i><span>Tenho 13 anos ou mais, ou autorização dos meus pais. Li e aceito os Termos e Condições e a Política de Privacidade.</span></label>
      <div class="legal-links">${legalLinks()}</div><p class="error" id="accept-error" role="alert"></p></div>` : ''}
    <button class="btn with-google" data-action="google">${GOOGLE}Continuar com o Google</button>
    <p class="or">ou com email</p>
    <form id="account" data-mode="${mode}" novalidate>
      <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" inputmode="email" autocomplete="${fresh ? 'email' : 'username'}" autocapitalize="none" spellcheck="false"/></div>
      <div class="field"><label for="password">Palavra-passe</label><input id="password" name="password" type="password" autocomplete="${fresh ? 'new-password' : 'current-password'}"/></div>
      <p class="error" id="account-error" role="alert"></p>
      <button class="btn" type="submit">${fresh ? 'Criar conta' : 'Entrar'}</button>
      ${fresh ? '' : '<button class="btn quiet" type="button" data-action="forgot">Esqueci-me da palavra-passe</button>'}
      <button class="btn quiet" type="button" data-action="account" data-mode="${fresh ? 'entrar' : 'criar'}">${fresh ? 'Já tenho conta' : 'Ainda não tenho conta'}</button>
    </form>
    <p class="note">Guardamos o teu email, o nome e o boneco que escolheste e os teus resultados. Os outros jogadores não veem nada disto. Podes eliminar a conta no Perfil.</p>
    <p class="note">Protegido pelo reCAPTCHA. Aplicam-se a <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Política de Privacidade</a> e os <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">Termos</a> da Google.</p>${fresh ? '' : legalFooter()}</main>`;
}

/** No Perfil: convite para criar conta, ou a sessão atual. */
export function accountBox(a: AccountState): string {
  const body = a.status === 'dentro'
    ? `<p>Sessão iniciada<strong>${esc(a.email)}</strong></p><p class="note">${a.pending ? 'Há resultados por guardar. Tentamos outra vez quando houver rede.' : 'O teu progresso está guardado na conta.'}</p>
      ${a.admin ? '<button class="btn" data-action="admin">Administração</button>' : ''}<div class="pair"><button data-action="logout">Sair da conta</button><button data-action="erase">Eliminar conta</button></div><p class="error" id="logout-error" role="alert"></p>
      <dialog id="erase"><form id="erase-form" novalidate><h2>Eliminar a conta?</h2><p>O email e o progresso guardado na conta desaparecem para sempre. O progresso deste telemóvel fica aqui.</p>
        ${a.password ? '<div class="field"><label for="erase-password">Confirma a palavra-passe</label><input id="erase-password" name="password" type="password" autocomplete="current-password"/></div>' : '<p>O Google vai pedir para confirmares que és tu.</p>'}
        <p class="error" id="erase-error" role="alert"></p><button class="btn" type="button" data-action="keep-account">Manter a conta</button><button class="btn quiet" type="submit">Eliminar para sempre</button></form></dialog>`
    : a.status === 'espera' ? '<p class="note">A ligar à tua conta…</p>'
    : `<p class="note">O progresso está só neste dispositivo. Com uma conta, não o perdes.</p><div class="pair"><button data-action="account" data-mode="criar">Criar conta</button><button data-action="account" data-mode="entrar">Entrar</button></div>`;
  return `<section class="account-box"><h2>Conta</h2><div>${body}</div></section>`;
}

const INVITE_KEY = 'quiz.invite.v1';
/** Depois de «Agora não», o convite só volta passados estes dias. */
const INVITE_EVERY = 7;

/** Convite para criar conta, ao abrir o jogo. `day`: o dia de hoje. */
export function openInvite(root: HTMLElement, day: number): void {
  try {
    const last = Number(localStorage.getItem(INVITE_KEY) ?? NaN);
    if (day - last < INVITE_EVERY) return;
    localStorage.setItem(INVITE_KEY, String(day));
  } catch {
    return; // Sem armazenamento apareceria sempre.
  }
  const box = document.createElement('dialog');
  box.className = 'invite';
  box.setAttribute('aria-labelledby', 'invite-title');
  box.innerHTML = `${mascot('tecnologia', 'happy', 'wave')}<h2 id="invite-title">Guarda o teu progresso</h2>
    <p>Com uma conta grátis, não perdes nível, conquistas nem recordes se trocares de telemóvel.</p>
    <button class="btn" data-action="account" data-mode="criar">Criar conta</button>
    <button class="btn quiet" data-action="account" data-mode="entrar">Já tenho conta</button>
    <button class="btn quiet" data-action="invite-close">Agora não</button>`;
  box.addEventListener('close', () => box.remove());
  root.append(box);
  box.showModal();
}

/** Nenhuma mensagem diz se um email tem conta: quem o testasse ficava a saber quem joga. */
const ERRORS: Record<string, string> = {
  'auth/email-already-in-use': 'Não deu para criar a conta com estes dados. Se já tens conta, toca em «Já tenho conta».',
  'auth/invalid-email': 'Este email não parece certo. Vê se falta alguma letra.',
  'auth/missing-email': 'Escreve o teu email.',
  'auth/missing-password': 'Escreve a palavra-passe.',
  'auth/weak-password': 'A palavra-passe precisa de pelo menos 8 caracteres.',
  'auth/password-does-not-meet-requirements': 'Escolhe uma palavra-passe mais forte, com pelo menos 8 caracteres.',
  'auth/invalid-credential': 'O email ou a palavra-passe não estão certos.',
  'auth/wrong-password': 'O email ou a palavra-passe não estão certos.',
  'auth/user-not-found': 'O email ou a palavra-passe não estão certos.',
  'auth/user-disabled': 'O email ou a palavra-passe não estão certos.',
  'conta/nova': 'Ainda não tens conta. Marca a caixa e toca outra vez em «Continuar com o Google».',
  'auth/user-mismatch': 'Escolhe a mesma conta Google com que entraste.',
  'auth/too-many-requests': 'Muitas tentativas seguidas. Espera uns minutos.',
  'auth/network-request-failed': 'Sem ligação à internet. Tenta outra vez.',
  'auth/popup-blocked': 'O browser bloqueou a janela do Google. Permite janelas neste site ou entra com email.',
  'auth/unauthorized-domain': 'O Google não está autorizado neste endereço. Entra com email.',
};
/** A pessoa fechou a janela do Google: não é um erro. */
const CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'];

export function accountError(error: unknown): string {
  const code = String((error as { code?: unknown } | null)?.code ?? '');
  if (CANCELLED.includes(code)) return '';
  if (!ERRORS[code]) log('Conta:', error);
  return ERRORS[code] ?? (navigator.onLine ? 'Não deu para ligar à conta. Tenta outra vez.' : ERRORS['auth/network-request-failed']!);
}
