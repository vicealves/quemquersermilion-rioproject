/** Avisos para quem desenvolve. No site publicado não escreve nada: um erro do Firebase pode trazer o identificador do jogador. */
export const log = (...parts: unknown[]): void => {
  if (import.meta.env.DEV) console.warn(...parts);
};
