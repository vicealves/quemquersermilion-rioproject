import {
  getAdditionalUserInfo, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential,
  reauthenticateWithPopup, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, type User,
} from 'firebase/auth';
import { deleteDoc, doc, getDoc, increment, serverTimestamp, setDoc } from 'firebase/firestore/lite';
import { auth, db } from './firebase';
import type { Reason } from './game/reports';
import type { Summary } from './game/save';

/** Tudo o que fala com o Firebase. Só é descarregado por quem usa conta. */
export interface Person {
  uid: string;
  email: string;
  /** Entrou com email e palavra-passe, e não com o Google. */
  password: boolean;
}

const person = (u: User): Person => ({ uid: u.uid, email: u.email ?? '', password: u.providerData.some((p) => p.providerId === 'password') });

export async function current(): Promise<Person | null> {
  await auth.authStateReady();
  return auth.currentUser && person(auth.currentUser);
}

export const register = async (email: string, password: string) => person((await createUserWithEmailAndPassword(auth, email, password)).user);
export const signIn = async (email: string, password: string) => person((await signInWithEmailAndPassword(auth, email, password)).user);

/** `accepted`: já aceitou os termos. O Google cria a conta sozinho, por isso sem aceitação uma conta nova é logo desfeita. */
export async function google(accepted: boolean): Promise<Person> {
  const result = await signInWithPopup(auth, new GoogleAuthProvider());
  if (accepted || !getAdditionalUserInfo(result)?.isNewUser) return person(result.user);
  await deleteUser(result.user).catch(() => signOut(auth));
  throw { code: 'conta/nova' };
}

/** Um email sem conta não dá erro, para não se descobrir quem joga. */
export const forgot = (email: string) => sendPasswordResetEmail(auth, email).catch((error: { code?: string }) => {
  if (error.code !== 'auth/user-not-found') throw error;
});
export const leave = () => signOut(auth);

const place = (uid: string) => doc(db, 'users', uid);

/** O progresso guardado na conta, ou null se ainda não houver. Gasta 1 leitura. */
export async function read(uid: string): Promise<string | null> {
  const save: unknown = (await getDoc(place(uid))).data()?.save;
  return typeof save === 'string' ? save : null;
}

/** Gasta 1 escrita. */
export const write = (uid: string, summary: Summary, save: string) => setDoc(place(uid), { ...summary, save, updatedAt: serverTimestamp() });

/** Só decide se o botão aparece. Quem protege a administração é o firestore.rules. Gasta 1 leitura. */
export const isAdmin = async (uid: string) => (await getDoc(doc(db, 'admins', uid))).exists();

/** As perguntas corrigidas ou desligadas pelo administrador. Gasta 1 leitura. */
export async function readFixes(): Promise<string> {
  const fixes: unknown = (await getDoc(doc(db, 'config', 'questions'))).data()?.fixes;
  return typeof fixes === 'string' ? fixes : '{}';
}

/** Só soma um a um contador da pergunta: não fica registado quem assinalou. Gasta 1 escrita. */
export const report = (id: string, reason: Reason) => setDoc(doc(db, 'reports', id), { [reason]: increment(1), updatedAt: serverTimestamp() }, { merge: true });

/** Apaga os dados e depois a conta. O Firebase pede que a pessoa se identifique outra vez. */
export async function erase(password: string): Promise<void> {
  const user = auth.currentUser!;
  if (person(user).password) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password));
  else await reauthenticateWithPopup(user, new GoogleAuthProvider());
  await deleteDoc(place(user.uid));
  await deleteUser(user);
}
