import Anthropic from '@anthropic-ai/sdk';
import { DIFFICULTIES, THEMES } from '../src/config.ts';
import { shuffle, validateQuestions } from '../src/game/questions.ts';
import type { Difficulty, Level, Question, ThemeId } from '../src/game/types.ts';

const MODEL = 'claude-opus-5-6';
const RULES = `Escreves perguntas de quiz em português europeu (nunca do Brasil).
Cada pergunta tem uma só resposta certa e três erradas plausíveis, do mesmo tipo e tamanho.
Usa só factos estáveis e bem conhecidos nas fontes: nada de recordes atuais, cargos atuais ou opiniões.
Não copies perguntas de concursos, jogos ou sites. A pergunta não pode dar a resposta.
Explicação: uma frase curta que acrescenta algo.`;

const text = { type: 'string' } as const;
const list = (properties: Record<string, object>) => ({
  type: 'object', additionalProperties: false, required: ['items'],
  properties: { items: { type: 'array', items: { type: 'object', additionalProperties: false, required: Object.keys(properties), properties } } },
});
const three = { type: 'array', items: text, description: 'Exatamente três respostas erradas' };

let client: Anthropic | undefined;

async function ask<T>(prompt: string, properties: Record<string, object>): Promise<T[]> {
  client ??= new Anthropic();
  const message = await client.beta.messages
    .stream({
      model: MODEL,
      max_tokens: 32_000,
      system: RULES,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: list(properties) } },
      messages: [{ role: 'user', content: prompt }],
    })
    .finalMessage();
  if (message.stop_reason !== 'end_turn') throw new Error(`A IA parou sem resposta útil: ${message.stop_reason}`);
  const body = message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  return (JSON.parse(body) as { items: T[] }).items;
}

/** Melhora perguntas da Wikidata. A resposta certa vem sempre do facto, nunca da IA. */
export async function polish(drafts: readonly Question[]): Promise<Question[]> {
  const facts = drafts.map((q, ref) => ({ ref, pergunta: q.question, certa: q.options[0] }));
  const items = await ask<{ ref: number; question: string; wrong: string[]; explanation: string }>(
    `Reescreve cada pergunta para soar natural, mantendo a mesma resposta certa. Dá três erradas e uma explicação.
Se o facto for falso, ambíguo ou estranho, deixa essa pergunta de fora.\n${JSON.stringify(facts)}`,
    { ref: { type: 'integer' }, question: text, wrong: three, explanation: text },
  );
  return items.flatMap(({ ref, question, wrong, explanation }) => {
    const base = drafts[ref];
    return base ? [{ ...base, question, options: [base.options[0]!, ...wrong], explanation }] : [];
  });
}

/** Para temas sem factos na Wikidata. */
export async function invent(theme: ThemeId, difficulty: Difficulty, perLevel: number, avoid: readonly string[]): Promise<Question[]> {
  const items = await ask<{ question: string; right: string; wrong: string[]; explanation: string; level: Level }>(
    `Escreve ${perLevel * 3} perguntas do tema «${THEMES[theme].label}», dificuldade ${DIFFICULTIES[difficulty]}
(escala: ${Object.values(DIFFICULTIES).join(' < ')}). São ${perLevel} de cada nível: 1 é o mais acessível dentro desta dificuldade, 3 o mais puxado.
Varia os assuntos. Já existem estas, não repitas:\n${JSON.stringify(avoid)}`,
    { question: text, right: text, wrong: three, explanation: text, level: { type: 'integer', enum: [1, 2, 3] } },
  );
  return items.map(({ question, right, wrong, explanation, level }) => ({
    id: `ia-${crypto.randomUUID().slice(0, 13)}`,
    question, options: [right, ...wrong], correctOptionIndex: 0, category: theme, difficulty, level, explanation, source: 'ia',
  }));
}

/** Segunda passagem: a IA responde sem saber qual é a certa. Só ficam as que batem certo. */
export async function check(questions: readonly Question[]): Promise<Question[]> {
  if (!questions.length) return [];
  const exam = questions.map((q, ref) => ({ ref, pergunta: q.question, opcoes: shuffle(q.options) }));
  const answers = await ask<{ ref: number; answer: string; onlyOne: boolean }>(
    `Responde a cada pergunta copiando a opção certa. Põe onlyOne a false se houver mais de uma certa, nenhuma, ou se a pergunta for ambígua.\n${JSON.stringify(exam)}`,
    { ref: { type: 'integer' }, answer: text, onlyOne: { type: 'boolean' } },
  );
  return questions.filter((q, ref) => answers.some((a) => a.ref === ref && a.onlyOne && a.answer === q.options[q.correctOptionIndex]));
}

export interface Review {
  /** Corrigidas, com explicação e confirmadas às cegas: podem ir para o jogo. */
  approved: Question[];
  /** Com factos falsos, ambíguas ou repetidas. */
  rejected: string[];
  /** A segunda passagem não concordou: ficam para uma pessoa decidir. */
  doubtful: string[];
}

/** Corrige, explica e decide. Nada é aprovado sem a segunda passagem concordar. */
export async function review(drafts: readonly Question[]): Promise<Review> {
  const input = drafts.map((q, ref) => ({ ref, pergunta: q.question, certa: q.options[q.correctOptionIndex], erradas: q.options.filter((_, i) => i !== q.correctOptionIndex), explicacao: q.explanation ?? '' }));
  const items = await ask<{ ref: number; keep: boolean; question: string; right: string; wrong: string[]; explanation: string }>(
    `Revê cada pergunta como editor exigente. Corrige factos errados, nomes e títulos (usa os de Portugal), português do Brasil, erradas que também estejam certas e enunciados ambíguos.
Escreve sempre uma explicação breve e verdadeira. Se não tens a certeza de um pormenor, não o incluas.
Põe keep a false se a pergunta não tiver salvação. Devolve todas.\n${JSON.stringify(input)}`,
    { ref: { type: 'integer' }, keep: { type: 'boolean' }, question: text, right: text, wrong: three, explanation: text },
  );
  const rejected: string[] = [];
  const fixed: Question[] = [];
  for (const { ref, keep, question, right, wrong, explanation } of items) {
    const base = drafts[ref];
    if (!base) continue;
    if (keep) fixed.push({ ...base, question, options: [right, ...wrong], correctOptionIndex: 0, explanation });
    else rejected.push(base.id);
  }
  const approved = await check(validateQuestions(fixed).valid);
  const settled = new Set([...rejected, ...approved.map((q) => q.id)]);
  return { approved, rejected, doubtful: drafts.map((q) => q.id).filter((id) => !settled.has(id)) };
}

export function explain(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return 'A chave da IA não é válida.';
  if (error instanceof Anthropic.RateLimitError) return 'Demasiados pedidos à IA. Tenta daqui a pouco.';
  if (error instanceof Anthropic.APIError) return `Erro da IA (${error.status ?? 'sem ligação'}): ${error.message}`;
  if (error instanceof Error && /authentication|api ?key|credential/i.test(error.message)) return 'Falta acesso à IA. Põe ANTHROPIC_API_KEY=... no ficheiro .env (ver README).';
  return error instanceof Error ? error.message : String(error);
}
