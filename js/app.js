// 画面全体の動きをまとめる
import { groups, modules } from './modules/index.js';
import { compose, defaultsOf, sanitize, setFonts, fontInfo, nearestWeight, safeUrl, esc, contrast, isHex } from './embed.js';
import { applyTheme } from './theme.js';
import { clip, shapeNames } from './shapes.js';
import { createPreview, WIDTHS } from './preview.js';
import { field, choice } from './controls.js';
import { ms, openDialog, loadIcons } from './dialogs.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('sites-embed:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('sites-embed:' + k, JSON.stringify(v)); } catch { /* 保存できない環境では何もしない */ } },
};

// ---- 状態 ----
const saved = store.get('work2') ?? {};
const work = {};
for (const id in modules) work[id] = sanitize(id, saved[id]);
let id = Object.hasOwn(modules, store.get('current')) ? store.get('current') : 'heading';
let tab = 'main', device = innerWidth < 861 ? 'sp' : 'pc', fonts = [], opened = new Set(), html = '', preview, page = '#ffffff';
const osDark = matchMedia('(prefers-color-scheme:dark)');
let dark = store.get('theme')?.dark ?? osDark.matches;
const cfg = () => work[id];

// ---- 図形を変数にして、CSSから形の変形に使う ----
const shapeCss = document.createElement('style');
shapeCss.textContent = `:root{${shapeNames.map((n) => `--sh-${n}:${clip(n)}`).join(';')};${['cookie9', 'clover', 'cookie4', 'sunny', 'gem'].map((n, i) => `--sh${i}:${clip(n)}`).join(';')}}`;
document.head.append(shapeCss);

// ---- スケルトンの一覧部分 ----
$('#skList').innerHTML = [4, 4, 4, 4].map((n) => `<i class="sk" style="width:44px;height:14px"></i>${'<p><i class="sk pill" style="width:36px;height:36px"></i><i class="sk" style="width:96px;height:14px"></i></p>'.repeat(n)}`).join('');

// ---- 通知 ----
let snackTimer;
function snack(text, action, fn) {
  const s = $('#snack');
  s.replaceChildren(text);
  if (action) { const b = document.createElement('button'); b.textContent = action; b.onclick = () => { s.classList.remove('show'); fn(); }; s.append(b); }
  s.classList.add('show');
  clearTimeout(snackTimer); snackTimer = setTimeout(() => s.classList.remove('show'), action ? 6000 : 2600);
}

// ---- 描画 ----
let timer, pendingStill = true;
function change({ still = true, now = false } = {}) {
  pendingStill &&= still;
  clearTimeout(timer);
  timer = setTimeout(render, now ? 0 : 160);
}
function render() {
  const still = pendingStill; pendingStill = true;
  preview.render(compose(id, cfg()).html, { still });
  $('#replay').hidden = !modules[id].moves && cfg().enter === 'none';
  checkColor();
  store.set('work2', work); store.set('current', id);
}
function theme(save) { applyTheme(dark, save); $('#theme .ms').textContent = dark ? 'light_mode' : 'dark_mode'; }
// 文字と背景の色が近くて読めないときに、直すボタンを出す
function checkColor() {
  const c = cfg(), back = c.bg || page, better = contrast('#ffffff', back) > contrast('#222222', back) ? '#ffffff' : '#222222';
  const low = isHex(c.color) && works('color') && contrast(c.color, back) < 3;
  $('#low').hidden = !low;
  if (!low) return;
  const b = $('#low button');
  b.textContent = better === '#ffffff' ? '文字色を白にする' : '文字色を黒にする';
  b.onclick = () => { c.color = better; buildPanel(0); change({ now: true }); };
}
// その設定を変えると、いまの内容で生成コードが変わるか。効かない設定は画面に出さない
function works(key, tries = ['#123456']) {
  if (modules[id].without?.includes(key)) return false;
  const now = compose(id, cfg()).html;
  return tries.some((v) => compose(id, { ...cfg(), [key]: v }).html !== now);
}

// ---- 左：モジュール一覧 ----
function buildList() {
  const list = $('#list');
  let i = 0;
  list.innerHTML = '<span class="ind"></span>' + groups.map((g) => `<h3 style="--i:${i++}">${g.name}</h3>` + g.items.map((m) =>
    `<button class="mod" data-id="${m.id}" style="--i:${i++};--shape:var(--sh-${m.shape})"><md-ripple></md-ripple><span class="ic">${ms(m.icon)}</span>${m.name}</button>`).join('')).join('');
  list.onclick = (e) => { const b = e.target.closest('.mod'); if (b) { select(b.dataset.id); if (innerWidth < 861) setView('edit'); } };
}
function markList() {
  document.querySelectorAll('.mod').forEach((b) => {
    const on = b.dataset.id === id;
    b.setAttribute('aria-current', on);
    if (on) { $('.ind').style.setProperty('--y', `${b.offsetTop}px`); b.scrollIntoView({ block: 'nearest' }); }
  });
}
function select(next) {
  id = next; opened = new Set(); tab = 'main';
  markList();
  $('#modName').innerHTML = [...modules[id].name].map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join('');
  $('#modName').ariaLabel = modules[id].name;
  buildPanel(1);
  change({ still: false, now: true });
}

// ---- 右：設定 ----
const TABS = [['main', '内容'], ['type', '文字'], ['look', '見た目']];
function common(t) {
  const m = modules[id], c = cfg(), f = fontInfo(c.font), out = [];
  if (t === 'type') {
    out.push({ key: 'font', type: 'font', label: '書体' });
    if (f?.weights.length > 1) out.push({ key: 'weight', type: 'range', label: '太さ', min: f.weights[0], max: f.weights.at(-1), step: 100, unit: '' });
    if (f?.axes.wdth) out.push({ key: 'wdth', type: 'range', label: '字幅', min: Math.ceil(f.axes.wdth[0]), max: Math.floor(f.axes.wdth[1]), step: 1, unit: '%' });
    if (f?.axes.ROND) out.push({ key: 'ROND', type: 'range', label: '丸み', min: f.axes.ROND[0], max: f.axes.ROND[1], step: 1, unit: '' });
    if (f?.axes.slnt) out.push({ key: 'slnt', type: 'range', label: '傾き', min: f.axes.slnt[0], max: f.axes.slnt[1], step: 1, unit: '°' });
  }
  if (t === 'type2') out.push(
    { key: 'tracking', type: 'range', label: '字間', min: -0.1, max: 0.5, step: 0.01, unit: 'em' },
    { key: 'leading', type: 'range', label: '行間', min: 0.8, max: 3, step: 0.05, unit: '' });
  if (t === 'look') {
    out.push(
      { key: 'accent', type: 'color', label: '強調色' },
      { key: 'color', type: 'color', label: '文字色' },
      { key: 'bg', type: 'color', label: '背景色', none: true },
      { key: 'align', type: 'seg', label: '横の位置', options: [['left', '左'], ['center', '中央'], ['right', '右']] },
      { key: 'valign', type: 'seg', label: '枠内での縦の位置', options: [['start', '上'], ['center', '中央'], ['end', '下']] },
      { key: 'pad', type: 'range', label: '余白', min: 0, max: 80, step: 2, unit: 'px' },
      { key: 'radius', type: 'range', label: '角の丸み', min: 0, max: 48, step: 1, unit: 'px' });
    if (!m.moves) out.push({ key: 'enter', type: 'chips', motion: true, label: '登場の動き', options: [['none', 'なし'], ['fade', 'ふわっと'], ['rise', '下から'], ['zoom', '拡大']] });
  }
  const tries = { font: ['Lobster', 'Noto Sans JP'], align: ['center', 'left'], valign: ['center', 'start'], enter: ['fade', 'none'] };
  return out.filter((x) => works(x.key, tries[x.key] ?? (x.type === 'range' ? [x.min, x.max] : undefined)));
}
const typeTab = () => common('type').length > 0 || modules[id].fields.some((f) => f.tab === 'type');
function buildPanel(dir = 0) {
  const box = $('#fields'), m = modules[id], c = cfg();
  const own = m.fields.filter((f) => (f.tab ?? 'main') === tab);
  const list = tab === 'type' ? [...common('type'), ...own, ...common('type2')] : [...own, ...common(tab)];
  const at = box.scrollTop;
  const ctx = {
    fonts, opened, safeUrl, snack, rebuild: () => buildPanel(0),
    sample: () => sampleText(),
    change: (o) => {
      if (o.key === 'weight') c.weight = nearestWeight(c.font, c.weight);
      if (list.some((f) => f.when) || m.fields.some((f) => f.when)) refreshWhen();
      change({ still: o.key !== 'enter' });
    },
  };
  const shown = [];
  const refreshWhen = () => shown.forEach(([f, n]) => { n.hidden = f.when ? !f.when(c) : false; });
  box.replaceChildren(...list.map((f, i) => { const n = field(f, c, ctx); n.style.setProperty('--i', i); shown.push([f, n]); return n; }));
  refreshWhen();
  box.classList.remove('enter');
  if (dir) { box.scrollTop = 0; box.style.setProperty('--dir', dir); void box.offsetWidth; box.classList.add('enter'); } else box.scrollTop = at;
  const has = typeTab(), n = TABS.findIndex(([t]) => t === tab);
  $('#tabs').style.setProperty('--n', has ? 3 : 2);
  $('#tabs').style.setProperty('--k', has ? n : Math.min(n, 1));
  [...$('#tabs').querySelectorAll('button')].forEach((b, i) => {
    b.hidden = !has && b.dataset.t === 'type'; b.ariaSelected = i === n; b.tabIndex = i === n ? 0 : -1; });
}
// 書体の見本に使う、いま編集している言葉
function sampleText() {
  const c = cfg(), first = Array.isArray(c.items) ? Object.entries(c.items[0] ?? {}).find(([k, v]) => ['title', 'label', 'text', 'q', 'who'].includes(k) && v)?.[1] : '';
  const t = String(c.text || c.title || first || c.file || '春はあけぼの').replace(/[｜|《》*]/g, '').split('\n')[0];
  return [...t].slice(0, 14).join('') || '春はあけぼの';
}
function buildTabs() {
  const t = $('#tabs');
  t.innerHTML = `<span class="ti"></span>${TABS.map(([k, n]) => `<button role="tab" data-t="${k}">${n}</button>`).join('')}`;
  const go = (k) => { const a = TABS.findIndex((x) => x[0] === tab), b = TABS.findIndex((x) => x[0] === k); if (a === b) return; tab = k; buildPanel(b > a ? 1 : -1); };
  t.onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) go(b.dataset.t); };
  t.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const on = TABS.filter((x) => x[0] !== 'type' || typeTab()), i = on.findIndex((x) => x[0] === tab), k = on[(i + d + on.length) % on.length][0]; go(k); t.querySelector(`[data-t=${k}]`).focus(); };
}

// ---- 上：表示の切り替え ----
function buildTop() {
  const dev = choice('', '表示する幅', [['pc', ms('desktop_windows'), `パソコン ${WIDTHS.pc}px`], ['tab', ms('tablet_mac'), `タブレット ${WIDTHS.tab}px`], ['sp', ms('smartphone'), `スマホ ${WIDTHS.sp}px`]], device, (v) => { device = v; preview.setDevice(v); });
  $('#device').replaceWith(Object.assign(dev, { id: 'device', className: 'seg small' }));
  const PG = { white: ['#ffffff', '#000'], gray: ['#eceff1', '#000'], dark: ['#202124', '#fff'] };
  const setPage = (v) => { $('#view').style.setProperty('--pg', PG[v][0]); $('#view').style.setProperty('--ink', PG[v][1]); page = PG[v][0]; checkColor(); };
  const pg = choice('', 'サイトの背景色', [['white', '<span class="dot" style="background:#fff"></span>', 'サイトの背景：白'], ['gray', '<span class="dot" style="background:#cfd4d8"></span>', 'サイトの背景：灰'], ['dark', '<span class="dot" style="background:#202124"></span>', 'サイトの背景：黒']], 'white', setPage);
  $('#page').replaceWith(Object.assign(pg, { id: 'page', className: 'seg small' }));

  $('#replay').onclick = () => preview.replay();
  $('#reset').onclick = () => {
    const old = work[id], at = id;
    work[id] = defaultsOf(id); opened = new Set(); buildPanel(1); change({ still: false });
    snack('初期値に戻しました', '元に戻す', () => { work[at] = old; select(at); });
  };
  $('#theme').onclick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    root.style.setProperty('--cx', `${r.x + r.width / 2}px`); root.style.setProperty('--cy', `${r.y + r.height / 2}px`);
    const turn = () => { dark = !dark; const [x, y] = ['--cx', '--cy'].map((v) => root.style.getPropertyValue(v)); theme(true); root.style.setProperty('--cx', x); root.style.setProperty('--cy', y); };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) { root.classList.add('vt'); document.startViewTransition(turn).finished.finally(() => root.classList.remove('vt')); } else turn();
  };
  osDark.addEventListener('change', () => { if (!store.get('theme')) { dark = osDark.matches; theme(); } });
}

// ---- 下：高さ・コード・コピー ----
function onHeight({ pc, sp }) {
  for (const [el, name, v] of [['#hPc', 'PC', pc], ['#hSp', 'スマホ', sp]]) {
    const b = $(el), text = v ? `${v}px` : '–';
    b.classList.toggle('max', v > 0 && v === Math.max(pc, sp));
    if (b.dataset.v === text) continue;
    b.dataset.v = text; b.innerHTML = `<small>${name}</small>${text}`;
    b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  }
}
async function copy() {
  html = compose(id, cfg()).html;
  let ok = true;
  try { await navigator.clipboard.writeText(html); } catch {
    const a = document.createElement('textarea'); a.value = html; (document.querySelector('dialog[open]') ?? document.body).append(a); a.select(); ok = document.execCommand('copy'); a.remove();
  }
  if (!ok) return snack('コピーできませんでした', 'コードを表示', showCode);
  const f = $('#copy');
  f.classList.remove('done'); void f.offsetWidth; f.classList.add('done');
  $('#copyIcon').textContent = 'check'; $('#copyText').textContent = 'コピー済み';
  clearTimeout(copy.t); copy.t = setTimeout(() => { f.classList.remove('done'); $('#copyIcon').textContent = 'content_copy'; $('#copyText').textContent = 'コピー'; }, 2200);
  keep();
  const bare = html.match(/<a(?=[ >])(?![^>]*href=)/g)?.length ?? 0;
  const sample = html.match(/href="https:\/\/example\.com\/"/g)?.length ?? 0;
  snack(`コピーしました${bare ? `／リンク先が未入力 ${bare}件` : ''}${sample ? `／リンク先が見本のまま ${sample}件` : ''}`, '貼り付け方', howto);
}

// ---- コピーの履歴：同じ種類の部品をいくつ作っても、あとから呼び戻して直せる ----
function keep() {
  const data = JSON.stringify(cfg()), rest = (store.get('history') ?? []).filter((x) => x.id !== id || JSON.stringify(x.cfg) !== data);
  store.set('history', [{ id, cfg: JSON.parse(data), name: sampleText(), at: Date.now() }, ...rest].slice(0, 50));
}
function history() {
  const rows = (store.get('history') ?? []).filter((x) => Object.hasOwn(modules, x.id));
  const when = new Intl.DateTimeFormat('ja-JP', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const d = openDialog({ title: 'コピーの履歴', auto: true, body: rows.length ? rows.map((x, i) => `<div class="hs" style="--i:${i}"><button class="go" data-i="${i}"><md-ripple></md-ripple>${ms(modules[x.id].icon)}<span><b>${esc(x.name)}</b><small>${modules[x.id].name}　${when.format(x.at)}</small></span></button><button class="ib" data-x="${i}" aria-label="${esc(x.name)}を履歴から削除" title="削除"><md-ripple></md-ripple>${ms('delete')}</button></div>`).join('') : '<p class="none">コピーした部品はまだありません</p>' });
  d.querySelector('.db').addEventListener('click', (e) => {
    const del = e.target.closest('[data-x]'), go = e.target.closest('[data-i]');
    if (del) { rows[del.dataset.x] = null; store.set('history', rows.filter(Boolean)); del.parentNode.remove(); }
    if (!go) return;
    const x = rows[go.dataset.i], old = work[x.id];
    work[x.id] = sanitize(x.id, x.cfg); d.close(); select(x.id); setView('edit');
    snack('履歴から開きました', '元に戻す', () => { work[x.id] = old; select(x.id); });
  });
}
function howto() {
  const [pc, sp] = ['#hPc', '#hSp'].map((s) => parseInt($(s).dataset.v) || 0), tall = Math.max(pc, sp);
  const steps = ['Googleサイトの編集画面で「挿入」→「埋め込む」を開く', '「埋め込みコード」に貼り付けて「次へ」→「挿入」', tall ? `枠の下端を引いて、高さを ${tall}px 以上にする` : '枠の下端を引いて、中身が全部見える高さにする', '右上の「公開」を押す'];
  openDialog({ title: '貼り付け方', auto: true, body: `<ol class="steps">${steps.map((s, i) => `<li style="--i:${i}"><span class="n">${i + 1}</span>${esc(s)}</li>`).join('')}</ol>${Math.abs(pc - sp) > 8 ? `<p class="hint">必要な高さは${sp > pc ? 'スマホ' : 'パソコン'}のほうが大きくなります。もう一方で余る分は「見た目」の「枠内での縦の位置」で整えられます。</p>` : ''}`, foot: '<button class="btn filled" data-close><md-ripple></md-ripple>閉じる</button>' });
}
function showCode() {
  html = compose(id, cfg()).html;
  const color = esc(html)
    .replace(/(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?[a-zA-Z][\w-]*)|(&quot;[^\n]*?&quot;)/g, (m, c, t, s) => (c ? `<span class="c">${c}</span>` : t ? `<span class="a">${t}</span>` : `<span class="s">${s}</span>`));
  const d = openDialog({ title: 'コード', body: `<pre class="src" tabindex="0">${color}</pre>`, foot: `<button class="btn text" data-how><md-ripple></md-ripple>貼り付け方</button><button class="btn filled" data-copy><md-ripple></md-ripple>${ms('content_copy')}コピー</button>` });
  d.querySelector('[data-copy]').onclick = () => { copy(); d.close(); };
  d.querySelector('[data-how]').onclick = () => { d.close(); howto(); };
}
function setView(v) {
  document.body.dataset.view = v;
  document.querySelectorAll('#bottom button').forEach((b) => b.setAttribute('aria-current', b.dataset.to === v));
}

// ---- 起動 ----
async function boot() {
  theme();
  const icons = ['history', 'play_circle', 'check', 'colorize', 'search', 'close', 'info', 'add', 'delete', 'keyboard_arrow_up', 'keyboard_arrow_down', 'chevron_right', 'content_copy', 'code', 'height', 'restart_alt', 'dark_mode', 'light_mode', 'desktop_windows', 'tablet_mac', 'smartphone', 'widgets', 'tune', ...Object.values(modules).map((m) => m.icon)];
  const ready = loadIcons(icons);
  buildList(); buildTabs();
  // 書体が届かない環境でも、最大3秒で画面を出す
  const face = $('#face');
  const styled = new Promise((ok) => { if (face.media === 'all') ok(); else { face.addEventListener('load', ok); face.addEventListener('error', ok); } });
  const faces = Promise.all([ready, styled.then(() => document.fonts.load('500 14px "Google Sans Flex"', 'Aa')).catch(() => {})]);
  const [list] = await Promise.all([
    fetch('data/fonts.json').then((r) => r.json()).catch(() => []),
    Promise.race([faces, new Promise((ok) => setTimeout(ok, 3000))]),
  ]);
  fonts = list; setFonts(fonts);
  preview = createPreview({ frame: $('#frame'), view: $('#view'), dim: $('#dim'), onHeight });
  preview.setDevice(device);
  buildTop();
  $('#copy').onclick = copy; $('#show').onclick = showCode; $('#history').onclick = history;
  $('#bottom').onclick = (e) => { const b = e.target.closest('[data-to]'); if (b) setView(b.dataset.to); };
  document.querySelectorAll('.bar>*,.dock>*').forEach((n) => n.style.setProperty('--i', [...n.parentNode.children].indexOf(n)));
  addEventListener('resize', markList);

  // 色の変数を「色」として登録し、配色の切り替えを滑らかに補間する
  const names = [...root.style].filter((n) => n.startsWith('--md-sys-color-'));
  for (const n of names) try { CSS.registerProperty({ name: n, syntax: '<color>', inherits: true, initialValue: '#000' }); } catch { /* 登録済み・未対応なら即時に切り替わる */ }
  select(id);
  requestAnimationFrame(() => {
    $('#app').inert = false; document.body.classList.add('ready'); markList();
    setTimeout(() => { root.style.transition = ''; shapeCss.textContent += `:root:not(.vt){transition:${names.map((n) => `${n} .45s cubic-bezier(.2,0,0,1)`).join(',')}}`; $('#boot').remove(); }, 900);
  });
}
boot();
