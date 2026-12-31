// ジェネレータの画面の配色。1つの色から Material 3 の配色一式を計算する（作るHTMLには使わない）
import * as M from './vendor.js';

const SEED = '#1B6B4A';
const ROLES = [
  'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
  'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer', 'error', 'onError',
  'surface', 'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest',
  'onSurface', 'onSurfaceVariant', 'outline', 'outlineVariant', 'inverseSurface', 'inverseOnSurface', 'inversePrimary',
];

export function applyTheme(dark, save) {
  const colors = new M.MaterialDynamicColors();
  const scheme = new M.SchemeTonalSpot(M.Hct.fromInt(M.argbFromHex(SEED)), dark, 0, '2021');
  const css = ROLES.map((r) => `--md-sys-color-${r.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}:${M.hexFromArgb(colors[r]().getArgb(scheme))}`).join(';');
  const root = document.documentElement;
  root.style.cssText = css;
  root.dataset.dark = dark ? '1' : '';
  document.querySelector('meta[name=theme-color]').content = root.style.getPropertyValue('--md-sys-color-surface-container');
  // 自分で切り替えたときだけ覚える。それまではOSの設定に従う
  if (save) try { localStorage.setItem('sites-embed:theme', JSON.stringify({ css, dark })); } catch { /* 保存できない環境では何もしない */ }
}
