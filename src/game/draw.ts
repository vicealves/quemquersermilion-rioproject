import type { ThemeId } from './types';

/** Sorteia um tema, todos com a mesma sorte. Os de `avoid` só saem se não houver mais nenhum. */
export function drawTheme(themes: readonly ThemeId[], avoid: readonly (ThemeId | null)[] = [], random: () => number = Math.random): ThemeId {
  const fresh = themes.filter((t) => !avoid.includes(t));
  const from = fresh.length ? fresh : themes;
  if (!from.length) throw new Error('Ainda não há temas para sortear.');
  return from[Math.floor(random() * from.length)]!;
}
