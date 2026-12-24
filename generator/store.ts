import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateQuestions } from '../src/game/questions.ts';
import type { Question } from '../src/game/types.ts';

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export const FILES = {
  approved: at('../src/data/questions.json'),
  drafts: at('./drafts.json'),
  rejected: at('./rejected.json'),
};

export function read(file: string): Question[] {
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Question[]) : [];
}

/** Uma pergunta por linha, para o git mostrar bem as diferenças. Escreve primeiro ao lado: nunca fica a meio. */
export function write(file: string, questions: readonly Question[]): void {
  const body = questions.map((q) => JSON.stringify(q)).join(',\n');
  writeFileSync(`${file}.tmp`, `[\n${body}\n]\n`);
  // No Windows, outro programa pode ter o ficheiro aberto por um instante.
  for (let attempt = 1; ; attempt++) {
    try {
      return renameSync(`${file}.tmp`, file);
    } catch (error) {
      if (attempt === 20) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
}

export const normal = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Junta rascunhos novos. Ignora inválidos e tudo o que já foi visto (aprovado, por rever ou rejeitado). */
export function addDrafts(fresh: readonly Question[]): { added: number; errors: string[] } {
  const drafts = read(FILES.drafts);
  const known = [...drafts, ...read(FILES.approved), ...read(FILES.rejected)];
  const ids = new Set(known.map((q) => q.id));
  const texts = new Set(known.map((q) => normal(q.question)));
  const { valid, errors } = validateQuestions(fresh);
  const added = valid.filter((q) => {
    const text = normal(q.question);
    if (ids.has(q.id) || texts.has(text)) return false;
    ids.add(q.id);
    texts.add(text);
    return true;
  });
  write(FILES.drafts, [...drafts, ...added]);
  return { added: added.length, errors };
}

/** Aprova ou rejeita rascunhos. */
export function decide(ids: readonly string[], approve: boolean): number {
  const drafts = read(FILES.drafts);
  const chosen = drafts.filter((q) => ids.includes(q.id));
  if (approve) {
    const { errors } = validateQuestions(chosen);
    if (errors.length) throw new Error(errors.join('\n'));
  }
  const target = approve ? FILES.approved : FILES.rejected;
  write(target, [...read(target), ...chosen]);
  write(FILES.drafts, drafts.filter((q) => !ids.includes(q.id)));
  return chosen.length;
}

/** Aplica uma revisão da IA. Só mexe no que ainda está por rever. */
export function settle({ approved, rejected }: { approved: readonly Question[]; rejected: readonly string[] }): void {
  const pending = new Set(read(FILES.drafts).map((q) => q.id));
  const ready = approved.filter((q) => pending.has(q.id));
  if (ready.length) {
    update(ready);
    decide(ready.map((q) => q.id), true);
  }
  if (rejected.length) decide(rejected, false);
}

export function update(changed: readonly Question[]): void {
  const { errors } = validateQuestions(changed);
  if (errors.length) throw new Error(errors.join('\n'));
  const byId = new Map(changed.map((q) => [q.id, q]));
  const drafts = read(FILES.drafts);
  if (changed.some((q) => !drafts.some((d) => d.id === q.id))) throw new Error('Rascunho não encontrado.');
  write(FILES.drafts, drafts.map((q) => byId.get(q.id) ?? q));
}
