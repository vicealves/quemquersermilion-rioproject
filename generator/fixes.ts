import { readFileSync } from 'node:fs';
import { applyFixes, parseFixes } from '../src/game/fixes.ts';
import { FILES, read, write } from './store.ts';

/** Passa as correções do menu de administração para o banco de perguntas. Uso: npm run correcoes -- ficheiro.json */
const file = process.argv[2];
if (!file) throw new Error('Falta o ficheiro com as correções: npm run correcoes -- ficheiro.json');
const text = readFileSync(file, 'utf8');
const fixes = parseFixes(text);
const ignored = Object.keys(JSON.parse(text) as object).filter((id) => !Object.hasOwn(fixes, id));
const before = read(FILES.approved);
const after = applyFixes(before, fixes);
write(FILES.approved, after);
console.log(`Desligadas: ${before.length - after.length}. Corrigidas: ${after.filter((q) => !before.includes(q)).length}. Ignoradas por estarem mal: ${ignored.join(', ') || 'nenhuma'}.`);
