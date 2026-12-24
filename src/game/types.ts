export type Difficulty = 'facil' | 'media' | 'dificil';

export interface Question {
  id: string;
  question: string;
  options: readonly string[];
  correctOptionIndex: number;
  category: string;
  difficulty: Difficulty;
  explanation?: string;
}

export type Help = 'metade' | 'publico' | 'trocar';

/** question → submitted → revealed → question | won | lost */
export type Phase = 'question' | 'submitted' | 'revealed' | 'won' | 'lost';

export interface Match {
  readonly questions: readonly Question[];
  readonly index: number;
  readonly correctCount: number;
  readonly selected: number | null;
  readonly phase: Phase;
  readonly usedHelps: readonly Help[];
  /** Opções eliminadas pelo 50:50 na pergunta atual. */
  readonly hidden: readonly number[];
  /** Percentagens do público na pergunta atual. */
  readonly poll: readonly number[] | null;
}
