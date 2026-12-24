import type { Question } from '../game/types';
import bank from './questions.json';

/** Só entram aqui perguntas aprovadas. Novas perguntas: `npm run gerar` e depois /rever.html. */
export const QUESTIONS = bank as readonly Question[];
