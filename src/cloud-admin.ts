import { GoogleAuthProvider, reauthenticateWithPopup } from 'firebase/auth';
import {
  average, collection, count, deleteDoc, doc, getAggregate, getCount, getDocs, limit, orderBy, query, serverTimestamp, setDoc, sum, Timestamp, where,
} from 'firebase/firestore/lite';
import { readFixes } from './cloud';
import { auth, db } from './firebase';
import type { Reason } from './game/reports';

/** Pedidos do menu de administração. Quem decide se passam é o firestore.rules: este código não protege nada. */
export interface TopPlayer {
  name: string;
  value: number;
}
export interface Numbers {
  players: number;
  games: number;
  average: number;
  day: number;
  week: number;
  points: TopPlayer[];
  busiest: TopPlayer[];
}
export type Report = { id: string; at: number } & Record<Reason, number>;

const users = collection(db, 'users');
const DAY = 86_400_000;

async function top(field: 'totalPoints' | 'gamesPlayed'): Promise<TopPlayer[]> {
  const found = await getDocs(query(users, orderBy(field, 'desc'), limit(10)));
  return found.docs.map((d) => ({ name: String(d.get('username') ?? ''), value: Number(d.get(field)) || 0 }));
}

/** Contas feitas pelo servidor: não se descarregam os jogadores todos. */
export async function numbers(): Promise<Numbers> {
  const since = (days: number) => getCount(query(users, where('updatedAt', '>=', Timestamp.fromMillis(Date.now() - days * DAY))));
  const [all, day, week, points, busiest] = await Promise.all([
    getAggregate(users, { players: count(), games: sum('gamesPlayed'), average: average('gamesPlayed') }), since(1), since(7), top('totalPoints'), top('gamesPlayed'),
  ]);
  const { players, games, average: mean } = all.data();
  return { players, games, average: mean ?? 0, day: day.data().count, week: week.data().count, points, busiest };
}

export async function reports(): Promise<Report[]> {
  const found = await getDocs(query(collection(db, 'reports'), orderBy('updatedAt', 'desc'), limit(100)));
  return found.docs.map((d) => {
    const n = (k: Reason) => Number(d.get(k)) || 0;
    const at: unknown = d.get('updatedAt');
    return { id: d.id, at: at instanceof Timestamp ? at.toMillis() : 0, errada: n('errada'), duas: n('duas'), confusa: n('confusa'), antiga: n('antiga') };
  });
}

export const resolve = (id: string) => deleteDoc(doc(db, 'reports', id));
export const currentFixes = readFixes;
export const writeFixes = (fixes: string) => setDoc(doc(db, 'config', 'questions'), { fixes, updatedAt: serverTimestamp() });

/** Entrar outra vez com o Google, sem sair da conta. */
export const confirmIdentity = () => reauthenticateWithPopup(auth.currentUser!, new GoogleAuthProvider());
