import { log } from './log';
import { merge, pack, summaryOf, unpack, type Game } from './game/save';
import type { Reason } from './game/reports';
import type { AccountState } from './ui/account-view';

type Cloud = typeof import('./cloud');

/** O que a conta precisa de saber do jogo. */
interface Hooks {
  game: () => Game;
  /** Passa a usar estes dados e guarda-os no dispositivo. */
  apply: (game: Game) => void;
  /** Há uma partida a decorrer: não se mexe em nada. */
  busy: () => boolean;
  /** A sessão ou os dados mudaram: desenhar outra vez, se for seguro. */
  refresh: () => void;
  /** Volta ao início, como num dispositivo novo. */
  reset: () => void;
  /** Está na altura de procurar perguntas corrigidas? */
  fixesDue: () => boolean;
  fixes: (text: string) => void;
}

const KEY = 'quiz.account.v1';

/** De quem são os dados deste dispositivo. */
interface Owner {
  uid: string;
  /** Há partidas ou mudanças por enviar. */
  dirty: boolean;
  /** Ainda não se juntou o que aqui estava com o que está na conta. */
  joining: boolean;
  /** Mostra o botão da administração. undefined: ainda não se sabe. */
  admin?: boolean;
}

function loadOwner(): Owner | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Owner> | null;
    return typeof raw?.uid === 'string' ? { uid: raw.uid, dirty: raw.dirty !== false, joining: raw.joining === true, ...(typeof raw.admin === 'boolean' && { admin: raw.admin }) } : null;
  } catch {
    return null;
  }
}

/**
 * Gasto no Firestore: 1 leitura ao abrir o jogo com sessão, 1 escrita no fim de cada partida ou ao mudar o perfil.
 * Quem joga sem conta não descarrega nem contacta o Firebase.
 */
export function createAccount(hooks: Hooks) {
  let owner = loadOwner();
  let state: AccountState = { status: owner ? 'espera' : 'fora', email: '', password: false, pending: false, admin: owner?.admin === true };
  let loading: Promise<Cloud> | null = null;
  let running: Promise<boolean> | null = null;
  let pulled = false;
  let changes = 0;

  const cloud = () => (loading ??= import('./cloud').catch((error: unknown) => {
    loading = null; // Sem rede: volta a tentar da próxima vez.
    throw error;
  }));
  function keep(next: Owner | null): void {
    owner = next;
    try {
      if (next) localStorage.setItem(KEY, JSON.stringify(next));
      else localStorage.removeItem(KEY);
    } catch {
      // Sem armazenamento, a conta funciona até fechar o jogo.
    }
    state = { ...state, pending: next?.dirty ?? false, admin: next?.admin === true };
  }

  async function exchange(): Promise<boolean> {
    if (!owner || state.status !== 'dentro') return false;
    const { uid } = owner;
    try {
      const { read, write } = await cloud();
      if (!pulled) {
        const text = await read(uid);
        if (owner?.uid !== uid || hooks.busy()) return false; // Tenta outra vez no fim da partida.
        const remote = text ? unpack(text) : null;
        const before = pack(hooks.game());
        const joined = !remote ? hooks.game() : owner.dirty ? merge(hooks.game(), remote, !owner.joining) : remote;
        pulled = true;
        keep({ ...owner, dirty: !text || pack(joined) !== text, joining: false });
        if (pack(joined) !== before) {
          hooks.apply(joined);
          hooks.refresh();
        }
      }
      if (!owner.dirty) return true;
      const sent = changes;
      const game = hooks.game();
      await write(uid, summaryOf(game), pack(game));
      if (owner?.uid === uid && sent === changes) keep({ ...owner, dirty: false });
      return true;
    } catch (error) {
      log('Não foi possível guardar na conta. Fica para a próxima.', error);
      return false;
    }
  }

  /** O que não faz falta para jogar: se falhar, tenta-se da próxima vez. */
  async function extras(): Promise<void> {
    if (!owner || state.status !== 'dentro') return;
    const { uid } = owner;
    try {
      const { isAdmin, readFixes } = await cloud();
      if (owner.admin === undefined) {
        const admin = await isAdmin(uid);
        if (owner?.uid !== uid) return;
        keep({ ...owner, admin });
        if (admin) hooks.refresh();
      }
      if (hooks.fixesDue()) hooks.fixes(await readFixes());
    } catch (error) {
      log('Sem correções novas.', error);
    }
  }

  /** Uma de cada vez. */
  async function sync(): Promise<boolean> {
    while (running) await running;
    if (owner && state.status === 'dentro' && pulled && !owner.dirty) return true;
    running = exchange();
    try {
      return await running;
    } finally {
      running = null;
    }
  }

  async function enter(how: (c: Cloud) => Promise<{ uid: string; email: string; password: boolean }>): Promise<boolean> {
    const { uid, email, password } = await how(await cloud());
    if (owner && owner.uid !== uid) hooks.reset(); // Eram dados de outra conta.
    if (owner?.uid !== uid) keep({ uid, dirty: true, joining: true });
    else keep({ uid, dirty: owner.dirty, joining: owner.joining }); // Volta a ver se é administrador.
    state = { ...state, status: 'dentro', email, password };
    pulled = false;
    const saved = await sync();
    void extras();
    return saved;
  }

  return {
    get state() {
      return state;
    },
    /** Descarrega já o Firebase, para a janela do Google abrir logo no toque. */
    prepare: () => void cloud().catch(() => {}),
    /** Recupera a sessão, se este dispositivo tiver conta. */
    async start(): Promise<void> {
      if (!owner) return;
      try {
        const who = await (await cloud()).current();
        if (state.status !== 'espera') return; // Entrou entretanto.
        const same = who?.uid === owner?.uid;
        state = { ...state, status: same ? 'dentro' : 'fora', email: same ? who!.email : '', password: same && who!.password };
      } catch {
        return; // Sem rede. O evento «online» volta a tentar.
      }
      hooks.refresh();
      await sync();
      await extras();
    },
    /** Houve uma mudança para guardar. Só se envia com `sync`. */
    changed(): void {
      changes++;
      if (owner && !owner.dirty) keep({ ...owner, dirty: true });
    },
    sync: () => void sync(),
    /** O jogo esteve fechado algum tempo: pode haver partidas de outro dispositivo. */
    stale(): void {
      pulled = false;
      void sync().then(extras);
    },
    register: (email: string, password: string) => enter((c) => c.register(email, password)),
    signIn: (email: string, password: string) => enter((c) => c.signIn(email, password)),
    google: (accepted: boolean) => enter((c) => c.google(accepted)),
    report: async (id: string, reason: Reason) => (await cloud()).report(id, reason),
    forgot: async (email: string) => (await cloud()).forgot(email),
    /** false: há partidas por guardar e não se conseguiu enviá-las. */
    async leave(): Promise<boolean> {
      if (owner?.dirty && !(await sync())) return false;
      await (await cloud()).leave();
      keep(null);
      state = { ...state, status: 'fora', email: '' };
      hooks.reset();
      return true;
    },
    /** O progresso fica no dispositivo, como o de quem joga sem conta. */
    async erase(password: string): Promise<void> {
      await (await cloud()).erase(password);
      keep(null);
      state = { ...state, status: 'fora', email: '' };
    },
  };
}
