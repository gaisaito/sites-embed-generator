// 設定パネルの部品。モジュールの定義（fields）から自動で組み立てる
import { ms, pickFont, loadFace } from './dialogs.js';
import { esc, fontInfo, nearestWeight, isHex } from './embed.js';

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const wrap = (...kids) => el('div', { className: 'fd' }, ...kids);
const SWATCHES = ['#222222', '#ffffff', '#1f6f50', '#0b57d0', '#6b3fa0', '#b3401e', '#c2185b', '#b26a00', '#00707a', '#5f6368'];

// 左右の矢印キーで動かせる、1つだけ選べるボタン群
function choice(cls, label, options, value, onPick) {
  const box = el('div', { className: cls });
  box.setAttribute('role', 'radiogroup'); box.ariaLabel = label;
  const set = (v) => [...box.children].forEach((b) => { const on = b.dataset.v === String(v); b.ariaChecked = on; b.tabIndex = on ? 0 : -1; });
  for (const [v, html, title] of options) {
    const b = el('button', { type: 'button', innerHTML: html });
    b.dataset.v = v; b.setAttribute('role', 'radio');
    if (title) { b.ariaLabel = title; b.title = title; }
    b.onclick = () => { set(v); onPick(v); };
    box.append(b);
  }
  box.onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const i = [...box.children].indexOf(document.activeElement);
    const b = box.children[(i + d + box.children.length) % box.children.length];
    b.focus(); b.click();
  };
  set(value);
  if (!options.some(([v]) => String(v) === String(value))) box.firstChild.tabIndex = 0;
  return box;
}
export { choice };

const label = (text, extra) => el('div', { className: 'lb' }, el('span', { textContent: text }), ...(extra ? [extra] : []));

export function field(f, obj, ctx) {
  // still: 文字の入力中は動きを再生しない
  const set = (v, still = true) => { obj[f.key] = v; ctx.change({ still, key: f.key }); };
  const val = obj[f.key];
  switch (f.type) {
    case 'text': case 'url': case 'area': case 'datetime': {
      const t = document.createElement('md-outlined-text-field');
      t.label = f.label; t.value = val;
      t.type = { area: 'textarea', datetime: 'datetime-local' }[f.type] ?? 'text';
      if (f.type === 'area') t.rows = f.rows ?? 3;
      if (f.type === 'url') { t.placeholder = 'https://'; t.inputMode = 'url'; }
      if (f.mono) t.className = 'mono';
      const check = () => {
        if (f.type !== 'url') return;
        const bad = t.value.trim() && !ctx.safeUrl(t.value);
        t.error = !!bad; t.errorText = bad ? 'https:// から始まるURLを入力' : '';
        t.supportingText = !t.value.trim() && !f.optional ? 'リンク先が未入力' : '';
      };
      t.addEventListener('input', () => { if (f.type === 'datetime' && !t.value) return; check(); set(t.value); });
      check();
      return wrap(t, ...(f.hint ? [el('p', { className: 'hint', textContent: f.hint })] : []));
    }
    case 'range': {
      const n = el('input', { type: 'number', min: f.min, max: f.max, step: f.step, value: val, ariaLabel: f.label });
      const s = document.createElement('md-slider');
      Object.assign(s, { min: f.min, max: f.max, step: f.step, value: val, ariaLabel: f.label });
      s.addEventListener('input', () => { n.value = s.value; set(s.value); });
      n.onchange = () => { const v = Math.min(f.max, Math.max(f.min, Number(n.value) || f.min)); n.value = v; s.value = v; set(v); };
      return wrap(label(f.label, el('span', { className: 'num' }, n, f.unit ?? '')), s);
    }
    case 'switch': {
      const s = document.createElement('md-switch');
      s.selected = val; s.ariaLabel = f.label;
      const row = el('label', { className: 'sw' }, el('span', { textContent: f.label }), s);
      s.addEventListener('change', () => set(s.selected));
      return row;
    }
    case 'seg': return wrap(label(f.label), choice('seg', f.label, f.options.map(([v, t]) => [v, esc(t)]), val, (v) => set(v)));
    case 'chips': return wrap(label(f.label), choice('chips', f.label, f.options.map(([v, t]) => [v, esc(t)]), val, (v) => set(v)));
    case 'select': {
      const s = document.createElement('md-outlined-select');
      s.label = f.label; s.menuPositioning = 'popover';
      for (const [v, t] of f.options) {
        const o = document.createElement('md-select-option');
        o.value = v; o.selected = v === val; o.append(el('div', { slot: 'headline', textContent: t }));
        s.append(o);
      }
      s.addEventListener('change', () => set(s.value));
      return wrap(s);
    }
    case 'font': return fontField(f, obj, ctx, set);
    case 'color': return colorField(f, obj, set);
    case 'list': return listField(f, obj, ctx);
  }
  return wrap();
}

function fontField(f, obj, ctx, set) {
  const b = el('button', { type: 'button', className: 'pick' });
  const note = el('p', { className: 'hint warn' });
  const show = () => {
    const name = obj[f.key], info = fontInfo(name), text = ctx.sample();
    const jpText = /[\u3040-\u30FF\u4E00-\u9FFF]/.test(text);
    const s = jpText && info && !info.jp ? name : text;
    b.innerHTML = `<md-ripple></md-ripple><span class="smp">${esc(s)}<span class="nm">${esc(name)}</span></span>${ms('chevron_right')}`;
    loadFace(name, s).then(() => { b.querySelector('.smp').firstChild && (b.querySelector('.smp').style.fontFamily = `"${name}",sans-serif`); });
    note.hidden = !(jpText && info && !info.jp);
    note.innerHTML = `${ms('info')}この書体に日本語はありません`;
  };
  b.onclick = () => pickFont({ fonts: ctx.fonts, current: obj[f.key], sample: ctx.sample(), onPick: (n) => { set(n); if (f.key === 'font') { obj.weight = nearestWeight(n, obj.weight); ctx.rebuild(); } else show(); } });
  show();
  return wrap(label(f.label), b, note);
}

function colorField(f, obj, set) {
  const box = el('div', { className: 'swatches' });
  box.setAttribute('role', 'radiogroup'); box.ariaLabel = f.label;
  const colors = [...(f.none ? [''] : []), ...SWATCHES];
  const code = el('input', { type: 'text', className: 'hex', maxLength: 7, spellcheck: false, ariaLabel: `${f.label}のカラーコード` });
  const own = el('input', { type: 'color', ariaLabel: `${f.label}を自由に選ぶ` });
  const mark = () => {
    const now = obj[f.key].toLowerCase();
    [...box.querySelectorAll('button')].forEach((b) => { b.ariaChecked = b.dataset.c === now; });
    lab.classList.toggle('on', !colors.includes(now)); lab.style.setProperty('--c', now || '#888888');
    code.value = now || '透明'; if (now) own.value = now;
  };
  const pick = (v) => { set(v); mark(); };
  for (const c of colors) {
    const b = el('button', { type: 'button', ariaLabel: c || '透明', title: c || '透明' });
    b.setAttribute('role', 'radio'); b.dataset.c = c; if (c) b.style.setProperty('--c', c); else b.className = 'clear';
    b.onclick = () => pick(c);
    box.append(b);
  }
  const lab = el('label', { innerHTML: ms('colorize'), title: '自由に選ぶ' }, own);
  own.oninput = () => pick(own.value);
  code.onfocus = () => code.select();
  code.onchange = () => { const v = code.value.trim().replace(/^#?/, '#'); if (isHex(v)) pick(v.toLowerCase()); else mark(); };
  box.append(lab); mark();
  return wrap(label(f.label, code), box);
}

// 項目の追加・削除・並べ替え。動いた項目はバネで元の位置から滑らせる
function listField(f, obj, ctx) {
  const list = el('div', { className: 'items' });
  const items = obj[f.key];
  const opened = ctx.opened;
  const easing = getComputedStyle(document.documentElement).getPropertyValue('--spring-default-spatial');
  const flip = (fn) => {
    const before = new Map([...list.children].map((n) => [n, n.getBoundingClientRect().top]));
    fn();
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    for (const n of list.children) {
      const d = before.has(n) ? before.get(n) - n.getBoundingClientRect().top : 0;
      if (d) n.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 381, easing });
    }
  };
  const sync = () => [...list.children].forEach((n, i) => {
    n.querySelector('[data-up]').disabled = i === 0;
    n.querySelector('[data-down]').disabled = i === items.length - 1;
    n.querySelector('[data-del]').disabled = items.length <= 1;
  });
  const row = (item) => {
    const n = el('div', { className: 'item' });
    const head = el('div', { className: 'head' });
    const toggle = el('button', { type: 'button', className: 'tt' });
    const name = () => {
      toggle.innerHTML = `<md-ripple></md-ripple><span>${esc(String(item[f.title] || '（空）').split('\n')[0])}</span>`;
    };
    const btn = (key, icon, text, fn) => {
      const b = el('button', { type: 'button', className: 'ib', innerHTML: `<md-ripple></md-ripple>${ms(icon)}`, ariaLabel: text, title: text, onclick: fn });
      b.dataset[key] = '1'; return b;
    };
    const move = (d) => () => {
      const i = items.indexOf(item), j = i + d;
      items.splice(i, 1); items.splice(j, 0, item);
      flip(() => { const other = list.children[j]; d < 0 ? other.before(n) : other.after(n); });
      sync(); ctx.change({ still: true });
    };
    head.append(toggle, btn('up', 'keyboard_arrow_up', '上へ', move(-1)), btn('down', 'keyboard_arrow_down', '下へ', move(1)),
      btn('del', 'delete', '削除', () => {
        const i = items.indexOf(item);
        items.splice(i, 1); flip(() => n.remove()); sync(); ctx.change({ still: true });
        ctx.snack('削除しました', '元に戻す', () => { items.splice(i, 0, item); ctx.rebuild(); ctx.change({ still: true }); });
      }));
    const inner = el('div');
    const body = el('div', { className: 'body' }, inner);
    const fill = () => { if (!inner.children.length) inner.append(...f.fields.map((x) => field(x, item, { ...ctx, change: (o) => { name(); ctx.change(o); } }))); };
    const open = (o) => { if (o) { fill(); opened.add(item); } else opened.delete(item); n.classList.toggle('open', o); toggle.ariaExpanded = o; };
    toggle.onclick = () => {
      const o = !n.classList.contains('open');
      if (o) [...list.children].forEach((x) => x !== n && x.close?.());
      open(o);
    };
    n.close = () => open(false);
    n.show = () => open(true);
    name(); n.append(head, body);
    if (opened.has(item)) open(true); else toggle.ariaExpanded = false;
    return n;
  };
  list.append(...items.map(row)); sync();
  const add = el('button', { type: 'button', className: 'btn tonal wide', innerHTML: `<md-ripple></md-ripple>${ms('add')}追加` });
  add.onclick = () => {
    const item = f.make(); items.push(item);
    const n = row(item); n.classList.add('add'); list.append(n);
    [...list.children].forEach((x) => x !== n && x.close?.());
    requestAnimationFrame(() => { n.show(); n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    sync(); ctx.change({ still: true });
  };
  return el('div', {}, label(f.label), list, add);
}
