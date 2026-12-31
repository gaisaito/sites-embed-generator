// 設定から、Googleサイトに貼るHTMLを組み立てる。
// 出力は「書体の読み込み・スタイル・中身・（必要なら）スクリプト」だけの短いコードにする。
import { modules } from './modules/index.js';

export const COMMON = {
  font: 'Zen Kaku Gothic New', weight: 700, italic: false, underline: false, wdth: 100, ROND: 0, slnt: 0,
  tracking: 0, leading: 1.7,
  color: '#222222', accent: '#1f6f50', bg: '',
  align: 'left', valign: 'start', pad: 16, radius: 8, enter: 'none',
};
export const defaultsOf = (id) => ({ ...COMMON, ...structuredClone(modules[id].defaults) });

// ---- 文字列 ----
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const br = (s) => esc(s).replace(/\n/g, '<br>');
export const safeUrl = (u) => {
  const s = String(u ?? '').trim();
  if (/^(https?:|mailto:|tel:)/i.test(s)) return s;
  return /^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(s) ? 'https://' + s : '';
};
// Googleサイトの枠はページ自体の移動を許可しないので、リンクは必ず新しいタブで開く
const link = (u) => (safeUrl(u) ? ` href="${esc(safeUrl(u))}" target="_blank" rel="noopener"` : '');
// 文章用の簡単な記法：｜漢字《かんじ》・**太字**・[文字](URL)
const rich = (s) => br(s)
  .replace(/[｜|]([^《》｜|]+)《([^《》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>')
  .replace(/([\u4E00-\u9FFF々〆ヶ]+)《([^《》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const raw = u.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
    return safeUrl(raw) ? `<a${link(raw)}>${t}</a>` : t;
  });

// ---- 色 ----
export const isHex = (s) => /^#[0-9a-f]{6}$/i.test(s);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
// 強調色の上に置く文字の色（白と黒のうち読みやすいほう）
const on = (hex) => (1.05 / (lum(hex) + 0.05) >= (lum(hex) + 0.05) / 0.05 ? '#fff' : '#000');
// 2色の明るさの差（1〜21）。文字は4.5以上が読みやすさの目安
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// 2色を混ぜる。ratio は a の割合
const mix = (a, b, ratio) => { const [x, y] = [rgb(a), rgb(b)]; return '#' + x.map((v, i) => Math.round(v * ratio + y[i] * (1 - ratio)).toString(16).padStart(2, '0')).join(''); };

// ---- CSS ----
const kebab = (s) => (s.startsWith('--') ? s : s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()));
// { fontSize: '16px', color: 使わないときは false } の形から、読みやすいCSSを作る
export const rule = (sel, props) => {
  const lines = Object.entries(props).filter(([, v]) => v || v === 0).map(([k, v]) => `  ${kebab(k)}: ${v};`);
  return lines.length ? `${sel} {\n${lines.join('\n')}\n}` : '';
};
export const media = (query, ...rules) => `@media (${query}) {\n${rules.filter(Boolean).join('\n').replace(/^/gm, '  ')}\n}`;
const fluid = (px) => (px <= 32 ? `${px}px` : `clamp(${Math.max(20, Math.round(px * 0.5))}px, ${+(px / 7.2).toFixed(1)}vw, ${px}px)`);
// テンプレートの字下げと空行を取り除く
const dedent = (s) => {
  const lines = String(s ?? '').split('\n').filter((l) => l.trim());
  const n = Math.min(...lines.map((l) => /^ */.exec(l)[0].length));
  return lines.map((l) => l.slice(n)).join('\n');
};

// ---- 書体 ----
let fontTable = new Map();
export const setFonts = (rows) => { fontTable = new Map(rows.map((r) => [r[0], r])); };
export const fontInfo = (name) => {
  const r = fontTable.get(name);
  return r ? { name: r[0], kind: r[1], weights: r[2], jp: !!r[3], axes: r[4] || {}, ital: !!r[5] } : null;
};
export const nearestWeight = (name, w) => (fontInfo(name)?.weights ?? [400]).reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a));
const GENERIC = { s: 'sans-serif', r: 'serif', d: 'sans-serif', h: 'cursive', m: 'monospace' };

export const cssUrl = (families, text) =>
  `https://fonts.googleapis.com/css2?${families.map((f) => 'family=' + f).join('&')}&display=swap${text ? '&text=' + encodeURIComponent(text) : ''}`;
// css2 API は、軸の名前を「小文字→大文字」のアルファベット順に並べる決まり
function familyParam(name, weights, cfg) {
  const f = fontInfo(name), fam = name.replace(/ /g, '+');
  if (!f) return fam;
  const ws = [...new Set(weights.map((w) => nearestWeight(name, w)))].sort((a, b) => a - b);
  const extra = Object.entries(f.axes)
    .map(([tag, [min, max, def]]) => [tag, Math.min(max, Math.max(min, cfg[tag] ?? def)), def]).filter(([, v, def]) => v !== def);
  // 斜体用の字形を持つ書体は、それを読み込む（ない書体はブラウザが傾けて表示する）
  if (cfg.italic && f.ital) extra.push(['ital', 1]);
  if (!extra.length && ws.length === 1 && ws[0] === 400) return fam;
  const upper = (s) => /^[A-Z]/.test(s);
  const tags = [...extra.map((e) => e[0]), 'wght'].sort((a, b) => upper(a) - upper(b) || (a < b ? -1 : 1));
  return `${fam}:${tags.join(',')}@${ws.map((w) => tags.map((t) => (t === 'wght' ? w : extra.find((e) => e[0] === t)[1])).join(',')).join(';')}`;
}

// ---- 保存した設定の読み込み。既定値と型が合う項目だけを受け入れる ----
export function sanitize(id, saved) {
  const base = defaultsOf(id);
  for (const [k, v] of Object.entries(saved ?? {})) {
    if (!(k in base) || typeof v !== typeof base[k] || Array.isArray(v) !== Array.isArray(base[k])) continue;
    if (Array.isArray(v)) {
      const shape = modules[id].fields.find((f) => f.key === k)?.make?.() ?? {};
      const rows = v.filter((x) => x && typeof x === 'object').map((x) => Object.fromEntries(Object.entries(shape).map(([p, d]) => [p, typeof x[p] === typeof d ? x[p] : d])));
      if (rows.length) base[k] = rows;
    } else base[k] = v;
  }
  return base;
}

// ---- 組み立て ----
const ENTER = { fade: 'opacity: 0;', rise: 'opacity: 0; transform: translateY(24px);', zoom: 'opacity: 0; transform: scale(0.9);' };

export function compose(id, cfg) {
  const c = { ...cfg, color: isHex(cfg.color) ? cfg.color : COMMON.color, accent: isHex(cfg.accent) ? cfg.accent : COMMON.accent, bg: isHex(cfg.bg) ? cfg.bg : '' };
  c.weight = nearestWeight(c.font, c.weight);
  // 背景が透明のときは、文字が明るければ暗いサイトに置くものとみなす
  const paper = c.bg || (lum(c.color) > 0.4 ? '#202124' : '#ffffff');
  // 罫線・淡い面・補足文字は、選んだ色どうしを混ぜて作る
  const k = { on: on(c.accent), line: mix(c.color, paper, 0.18), soft: mix(c.accent, paper, 0.1), sub: mix(c.color, paper, 0.7), paper };
  const out = modules[id].render(c, { esc, br, rich, link, fluid, rule, media, mix, k });
  const f = fontInfo(c.font);
  const middle = c.valign !== 'start';

  const css = [
    rule('body', {
      boxSizing: middle && 'border-box', display: middle && 'grid', alignContent: middle && c.valign, minHeight: middle && '100vh',
      margin: 0, padding: c.pad ? `${c.pad}px` : 0,
      background: c.bg, color: !out.noFont && c.color,
      fontFamily: !out.noFont && `"${c.font}", ${GENERIC[f?.kind] ?? 'sans-serif'}`,
      fontStretch: f?.axes.wdth && c.wdth !== 100 && `${c.wdth}%`,
      fontStyle: !out.noFont && c.italic && 'italic', textDecoration: !out.noFont && c.underline && 'underline',
      lineHeight: !out.noFont && c.leading, letterSpacing: !out.noFont && c.tracking && `${c.tracking}em`,
      overflowWrap: !out.noFont && 'anywhere',
      textAlign: c.align !== 'left' && c.align,
      animation: ENTER[c.enter] && 'enter 0.6s ease-out',
    }),
    ENTER[c.enter] && `@keyframes enter {\n  from { ${ENTER[c.enter]} }\n}`,
    ...out.css,
  ].filter(Boolean).join('\n');

  const html = [
    '<!DOCTYPE html>',
    '<html lang="ja">',
    !out.noFont && `<link rel="stylesheet" href="${esc(cssUrl([familyParam(c.font, out.weights ?? [400, c.weight], c)]))}">`,
    `<style>\n${css}\n</style>`,
    '',
    out.html.filter(Boolean).join('\n'),
    ...(out.js ? ['', `<script>\n${dedent(out.js)}\n</script>`] : []),
  ].filter((x) => x !== false).join('\n') + '\n';
  return { html };
}
