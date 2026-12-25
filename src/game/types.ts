export type Difficulty = 'facil' | 'media' | 'dificil' | 'expert';
/** Nível dentro da dificuldade: 1 é o mais acessível. */
export type Level = 1 | 2 | 3;
export type ThemeId =
  | 'historia' | 'geografia' | 'ciencia' | 'natureza' | 'astronomia' | 'literatura' | 'arte' | 'musica'
  | 'cinema' | 'desporto' | 'portugal' | 'cultura' | 'tecnologia' | 'invencoes' | 'mitologia' | 'lingua'
  | 'comida' | 'corpo' | 'politica' | 'matematica' | 'celebridades' | 'misterios';

export interface Question {
  id: string;
  question: string;
  options: readonly string[];
  correctOptionIndex: number;
  category: ThemeId;
  difficulty: Difficulty;
  level: Level;
  explanation?: string;
  /** Origem: 'manual', 'ia' ou 'wikidata:<receita>:<item>'. */
  source?: string;
}

export type Help = 'metade' | 'publico' | 'trocar';

/** question → submitted → revealed → question | won | lost. «done» é o fim de uma partida competitiva. */
export type Phase = 'question' | 'submitted' | 'revealed' | 'won' | 'lost' | 'done';

export interface Match {
  readonly questions: readonly Question[];
  readonly index: number;
  readonly correctCount: number;
  /** Certa ou errada, por pergunta já revelada. */
  readonly results: readonly boolean[];
  /** Competitivo: um erro não acaba a partida. */
  readonly ranked: boolean;
  /** Já usou uma ajuda na pergunta atual. */
  readonly helped: boolean;
  readonly selected: number | null;
  readonly phase: Phase;
  readonly usedHelps: readonly Help[];
  /** Opções eliminadas pelo 50:50 na pergunta atual. */
  readonly hidden: readonly number[];
  /** Percentagens do público na pergunta atual. */
  readonly poll: readonly number[] | null;
}
