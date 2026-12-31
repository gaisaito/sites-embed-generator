// プレビューの上に出す、文字と見た目のツールバー。
// よく使う設定はボタンに、細かい調整は「…」にまとめる
import { ms, pickFont } from './dialogs.js';
import { field } from './controls.js';
import { esc, fontInfo, nearestWeight } from './embed.js';

const STYLES = [['タイトル', 80, 900], ['見出し', 48, 700], ['小見出し', 28, 700], ['標準テキスト', 16, 400], ['小さい文字', 13, 400]];
const SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 80, 96, 120, 160, 200];
const ALIGN = { left: ['format_align_left', '左'], center: ['format_align_center', '中央'], right: ['format_align_right', '右'] };
const TRIES = { font: ['Lobster', 'Noto Sans JP'], italic: [true, false], underline: [true, false], align: ['center', 'left'], valign: ['center', 'start'], enter: ['fade', 'none'] };

export const toolbarIcons = ['arrow_drop_down', 'format_bold', 'format_italic', 'format_underlined', 'format_color_text', 'format_color_fill', 'palette', 'more_horiz', ...Object.values(ALIGN).map((a) => a[0])];

// state(): { c: 設定, m: モジュール }　works(key, 試す値): その設定が効くか　change(o): 変更の通知
export function createToolbar({ el, fonts, state, works, change, sample, snack }) {
  const down = ms('arrow_drop_down');
  const icon = (key, name, label, extra = '') => `<button type="button" class="tb" data-k="${key}" aria-label="${label}" title="${label}"><md-ripple></md-ripple>${ms(name)}${extra}</button>`;
  el.innerHTML = `<div class="tbs">
    <button type="button" class="tb word style" data-k="style" title="文字のスタイル" aria-label="文字のスタイル"><md-ripple></md-ripple><span></span>${down}</button><i></i>
    <button type="button" class="tb word font" data-k="font" title="書体" aria-label="書体"><md-ripple></md-ripple><span></span>${down}</button><i></i>
    <span class="tsize"><input type="number" aria-label="文字サイズ（px）" title="文字サイズ（px）"><button type="button" class="tb" data-k="size" aria-label="文字サイズの一覧" title="文字サイズの一覧">${down}</button></span><i></i>
    ${icon('bold', 'format_bold', '太字')}${icon('italic', 'format_italic', '斜体')}${icon('underline', 'format_underlined', '下線')}<i></i>
    ${icon('color', 'format_color_text', '文字色', '<b></b>')}${icon('accent', 'palette', '強調色', '<b></b>')}${icon('bg', 'format_color_fill', '背景色', '<b></b>')}<i></i>
    ${icon('align', 'format_align_left', '配置', down)}
  </div>${icon('more', 'more_horiz', 'その他の設定')}`;
  const btn = (k) => el.querySelector(`[data-k=${k}]`);
  const num = el.querySelector('input');
  let pop = null, before = null;

  const can = (key, tries) => works(key, tries ?? TRIES[key]);
  const sizeField = () => state().m.fields.find((f) => f.key === 'size' && f.tab === 'type');
  const near = (w) => nearestWeight(state().c.font, w);
  const styles = () => { const s = sizeField(); return s ? STYLES.filter(([, px]) => px >= s.min && px <= s.max) : []; };
  const styleName = () => { const { c } = state(); return styles().find(([, px, w]) => px === c.size && near(w) === near(c.weight))?.[0] ?? 'カスタム'; };
  const set = (values, o) => { Object.assign(state().c, values); sync(); change({ still: true, ...o }); };

  // ---- いまの設定をボタンに映す ----
  function sync() {
    const { c } = state(), size = sizeField();
    const put = (k, on) => { btn(k).disabled = !on; };
    btn('style').querySelector('span').textContent = size ? styleName() : '標準テキスト'; put('style', !!size);
    btn('font').querySelector('span').textContent = c.font; put('font', can('font'));
    num.disabled = !size; put('size', !!size);
    if (size) Object.assign(num, { min: size.min, max: size.max });
    if (document.activeElement !== num) num.value = size ? c.size : '';
    put('bold', near(400) !== near(700) && can('weight', [near(400), near(700)]));
    put('italic', can('italic')); put('underline', can('underline'));
    btn('bold').ariaPressed = near(c.weight) >= 600; btn('italic').ariaPressed = c.italic; btn('underline').ariaPressed = c.underline;
    for (const k of ['color', 'accent', 'bg']) { put(k, can(k)); btn(k).querySelector('b').style.background = c[k] || 'repeating-linear-gradient(90deg,#9aa0a6 0 4px,transparent 4px 7px)'; }
    btn('align').querySelector('.ms').textContent = ALIGN[c.align]?.[0] ?? ALIGN.left[0];
    put('align', can('align') || can('valign'));
  }

  // ---- 吹き出し ----
  function open(key, fill) {
    const b = btn(key), p = document.createElement('div');
    p.className = 'pop'; p.popover = 'auto'; p.dataset.k = key; p.setAttribute('aria-label', b.ariaLabel);
    fill(p); document.body.append(p); p.showPopover();
    const r = b.getBoundingClientRect(), w = p.offsetWidth, x = Math.max(8, Math.min(r.left, innerWidth - w - 8));
    p.style.left = `${x}px`; p.style.top = `${r.bottom + 6}px`; p.style.maxHeight = `${innerHeight - r.bottom - 18}px`;
    p.style.transformOrigin = `${r.left + r.width / 2 - x}px 0`;
    b.ariaExpanded = true; pop = p;
    p.addEventListener('toggle', (e) => { if (e.newState === 'closed') { b.ariaExpanded = false; if (pop === p) pop = null; setTimeout(() => p.remove(), 250); } });
    (p.querySelector('[aria-checked=true]') ?? p.querySelector('button'))?.focus({ preventScroll: true });
  }
  // 1つ選ぶと閉じる一覧
  const menu = (key, rows, pick) => open(key, (p) => {
    p.classList.add('menu'); p.setAttribute('role', 'menu');
    for (const [v, html, on] of rows) {
      const b = document.createElement('button');
      b.type = 'button'; b.innerHTML = `<md-ripple></md-ripple>${html}`; b.setAttribute('role', 'menuitemradio'); b.ariaChecked = !!on;
      b.onclick = () => { p.hidePopover(); btn(key).focus(); pick(v); };
      p.append(b);
    }
    p.onkeydown = (e) => {
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return;
      e.preventDefault(); const all = [...p.children]; all[(all.indexOf(document.activeElement) + d + all.length) % all.length].focus();
    };
  });
  // 設定パネルと同じ部品を並べる
  const form = (key, groups) => open(key, (p) => {
    const { c } = state(), shown = [];
    const refresh = () => shown.forEach(([f, n]) => { if (f.when) n.hidden = !f.when(c); });
    const ctx = { change: (o) => { if (o.key === 'weight') c.weight = near(c.weight); refresh(); sync(); change(o.key === 'enter' ? { still: false } : { still: true }); } };
    for (const [title, fields] of groups) {
      if (!fields.length) continue;
      if (title) p.append(Object.assign(document.createElement('h3'), { textContent: title }));
      for (const f of fields) { const n = field(f, c, ctx); shown.push([f, n]); p.append(n); }
    }
    refresh();
  });

  const ACTIONS = {
    style: () => menu('style', styles().map(([n, px, w]) => [[px, w], `<span style="font-size:${Math.min(28, Math.max(13, px * 0.5 + 6))}px;font-weight:${w}">${n}</span><small>${px}px</small>`, n === styleName()]), ([size, w]) => set({ size, weight: near(w) })),
    font: () => pickFont({ fonts, current: state().c.font, sample: sample(), onPick: (n) => {
      set({ font: n, weight: nearestWeight(n, state().c.weight) });
      if (/[\u3040-\u30FF\u4E00-\u9FFF]/.test(sample()) && !fontInfo(n)?.jp) snack('この書体に日本語はありません');
    } }),
    size: () => { const s = sizeField(), c = state().c; menu('size', SIZES.filter((v) => v >= s.min && v <= s.max).map((v) => [v, `<span>${v}</span>`, v === c.size]), (size) => set({ size })); },
    bold: () => set({ weight: near(near(state().c.weight) >= 600 ? 400 : 700) }),
    italic: () => set({ italic: !state().c.italic }),
    underline: () => set({ underline: !state().c.underline }),
    color: () => form('color', [['', [{ key: 'color', type: 'color', label: '文字色' }]]]),
    accent: () => form('accent', [['', [{ key: 'accent', type: 'color', label: '強調色' }]]]),
    bg: () => form('bg', [['', [{ key: 'bg', type: 'color', label: '背景色', none: true }]]]),
    align: () => form('align', [['', [
      { key: 'align', type: 'seg', label: '横の位置', options: Object.entries(ALIGN).map(([k, [i, n]]) => [k, n, i]) },
      { key: 'valign', type: 'seg', label: '枠内での縦の位置', options: [['start', '上'], ['center', '中央'], ['end', '下']] },
    ].filter((f) => can(f.key))]]),
    more: () => {
      const { c, m } = state(), f = fontInfo(c.font), ok = (list) => list.filter((x) => x && can(x.key, x.type === 'range' ? [x.min, x.max] : undefined));
      form('more', [
        ['文字', ok([
          f?.weights.length > 1 && { key: 'weight', type: 'range', label: '太さ', min: f.weights[0], max: f.weights.at(-1), step: 100, unit: '' },
          { key: 'tracking', type: 'range', label: '字間', min: -0.1, max: 0.5, step: 0.01, unit: 'em' },
          { key: 'leading', type: 'range', label: '行間', min: 0.8, max: 3, step: 0.05, unit: '' },
          f?.axes.wdth && { key: 'wdth', type: 'range', label: '字幅', min: Math.ceil(f.axes.wdth[0]), max: Math.floor(f.axes.wdth[1]), step: 1, unit: '%' },
          f?.axes.ROND && { key: 'ROND', type: 'range', label: '丸み', min: f.axes.ROND[0], max: f.axes.ROND[1], step: 1, unit: '' },
          f?.axes.slnt && { key: 'slnt', type: 'range', label: '傾き', min: f.axes.slnt[0], max: f.axes.slnt[1], step: 1, unit: '°' },
        ])],
        ['見た目', [...m.fields.filter((x) => x.tab === 'look'), ...ok([
          { key: 'pad', type: 'range', label: '余白', min: 0, max: 80, step: 2, unit: 'px' },
          { key: 'radius', type: 'range', label: '角の丸み', min: 0, max: 48, step: 1, unit: 'px' },
          !m.moves && { key: 'enter', type: 'chips', label: '登場の動き', options: [['none', 'なし'], ['fade', 'ふわっと'], ['rise', '下から'], ['zoom', '拡大']] },
        ])]],
      ]);
    },
  };

  // 開いているボタンをもう一度押したら、閉じるだけにする
  el.addEventListener('pointerdown', () => { before = pop?.dataset.k ?? null; }, true);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b || b.disabled) return;
    const same = before === b.dataset.k || pop?.dataset.k === b.dataset.k;
    before = null; pop?.hidePopover();
    if (!same) ACTIONS[b.dataset.k]();
  });
  el.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || e.target === num) return;
    e.preventDefault(); const all = [...el.querySelectorAll('button:not(:disabled),input:not(:disabled)')];
    all[(all.indexOf(document.activeElement) + d + all.length) % all.length].focus();
  });
  const typed = () => { const s = sizeField(), v = Math.round(Number(num.value)); if (s && num.value && v >= s.min && v <= s.max) set({ size: v }); };
  num.oninput = typed;
  num.onchange = () => { const s = sizeField(); num.value = Math.min(s.max, Math.max(s.min, Math.round(Number(num.value)) || state().c.size)); typed(); };
  addEventListener('resize', () => pop?.hidePopover());
  return { sync };
}
