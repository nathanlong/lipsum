/** Apply theme and accent preferences to the page (the live twin of the pre-paint script). */
import { type Prefs, THEME_COLORS } from './prefs.ts';

const SYSTEM_COLORS: Record<string, string> = {
  '(prefers-color-scheme: light)': THEME_COLORS.silver,
  '(prefers-color-scheme: dark)': THEME_COLORS.graphite,
};

export function applyAppearance({ theme, accent }: Pick<Prefs, 'theme' | 'accent'>) {
  const root = document.documentElement;
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
  root.dataset.accent = accent;

  // Browser chrome color: follow the forced theme, or each scheme for system.
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content =
      theme === 'system' ? (SYSTEM_COLORS[meta.media] ?? THEME_COLORS.silver) : THEME_COLORS[theme];
  }
}
