import type { Question } from '../../game/types';
import { artes } from './artes';
import { ciencia } from './ciencia';
import { desporto } from './desporto';
import { geral } from './geral';
import { historia } from './historia';
import { portugal } from './portugal';
import { tecnologia } from './tecnologia';

export const QUESTIONS: readonly Question[] = [
  ...geral, ...portugal, ...historia, ...ciencia, ...artes, ...desporto, ...tecnologia,
];
