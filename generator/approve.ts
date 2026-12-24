import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { THEMES } from '../src/config.ts';
import { explain, review } from './ai.ts';
import { FILES, read, settle } from './store.ts';

/** A IA revê, corrige, explica e aprova os rascunhos, sem ninguém a olhar. */
const { values: args } = parseArgs({ options: { tema: { type: 'string' } } });
if (args.tema && !Object.hasOwn(THEMES, args.tema)) throw new Error(`Tema desconhecido. Usa um destes: ${Object.keys(THEMES).join(', ')}`);
if (existsSync('.env')) process.loadEnvFile('.env');

const drafts = read(FILES.drafts).filter((q) => !args.tema || q.category === args.tema);
const total = { approved: 0, rejected: 0, doubtful: 0 };
for (let i = 0; i < drafts.length; i += 15) {
  try {
    const result = await review(drafts.slice(i, i + 15));
    settle(result); // Guarda a cada lote: se parar a meio, não se perde nada.
    for (const key of ['approved', 'rejected', 'doubtful'] as const) total[key] += result[key].length;
    console.log(`${Math.min(i + 15, drafts.length)} de ${drafts.length}`);
  } catch (error) {
    console.error(explain(error));
    process.exitCode = 1;
    break;
  }
}
console.log(`Aprovadas: ${total.approved}. Rejeitadas: ${total.rejected}. Com dúvidas, para veres em /rever.html: ${total.doubtful}.`);
