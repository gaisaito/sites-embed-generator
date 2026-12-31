// 画面のアイコン・ダイアログ・書体えらび
import { cssUrl, esc } from './embed.js';

// 画面で使うアイコン（Google公式の Material Symbols）。使う分だけ取り寄せる
export const ms = (name) => `<span class="ms" aria-hidden="true">${name}</span>`;

export function loadIcons(names) {
  const list = [...new Set(names)].sort().join(',');
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,500,0..1,0&icon_names=${list}&display=block`;
  document.head.append(l);
  document.body.classList.add('noicon');
  return new Promise((ok) => { l.onload = l.onerror = ok; }).then(() => document.fonts.load('500 24px "Material Symbols Rounded"', list))
    .then((f) => { if (f.length) document.body.classList.remove('noicon'); }).catch(() => {});
}

export function openDialog({ title, head = '', body = '', foot = '', auto = false }) {
  const d = document.createElement('dialog');
  d.className = auto ? 'auto' : '';
  d.setAttribute('aria-label', title);
  d.innerHTML = `<div class="dh"><div><h2>${esc(title)}</h2><button class="ib" data-close aria-label="閉じる"><md-ripple></md-ripple>${ms('close')}</button></div>${head}</div><div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : '<span></span>'}`;
  document.body.append(d);
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  d.addEventListener('close', () => setTimeout(() => d.remove(), 400));
  d.showModal();
  return d;
}

// ---- 書体 ----
const loaded = new Set();
export function loadFace(name, text, weight = 400) {
  const key = `${name}|${weight}|${text}`;
  if (!loaded.has(key)) {
    loaded.add(key);
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = cssUrl([name.replace(/ /g, '+') + (weight === 400 ? '' : `:wght@${weight}`)], text);
    document.head.append(l);
    const face = () => document.fonts.load(`${weight} 24px "${name}"`, text);
    const again = () => new Promise((ok) => {
      const f = l.cloneNode(); f.href = cssUrl([name.replace(/ /g, '+')]); f.onload = f.onerror = ok; document.head.append(f);
    }).then(face);
    return new Promise((ok) => { l.onload = l.onerror = ok; }).then(face).catch(again).catch(() => {});
  }
  return document.fonts.load(`${weight} 24px "${name}"`, text).catch(() => {});
}

const KINDS = [['jp', '日本語'], ['s', 'ゴシック'], ['r', '明朝・セリフ'], ['h', '手書き'], ['d', '装飾'], ['m', '等幅'], ['v', '幅や丸みを調整']];
const hasJp = (s) => /[\u3040-\u30FF\u4E00-\u9FFF]/.test(s);

export function pickFont({ fonts, current, sample, onPick }) {
  const on = new Set([hasJp(sample) ? 'jp' : 'all']);
  let q = '', shown = 0, list = [];
  const d = openDialog({
    title: '書体',
    head: `<label class="srch">${ms('search')}<input type="search" placeholder="書体名" aria-label="書体名で検索" autocomplete="off" spellcheck="false"></label>
      <div class="chips" role="group" aria-label="絞り込み">${KINDS.map(([k, n]) => `<button data-k="${k}" role="checkbox" aria-checked="${on.has(k)}">${n}</button>`).join('')}</div>`,
  });
  const box = d.querySelector('.db');
  // 画面に入った行だけ書体を読み込む
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    if (e.target.dataset.more) return more();
    const s = e.target.querySelector('.s');
    loadFace(e.target.dataset.f, s.textContent).then(() => { s.style.fontFamily = `"${e.target.dataset.f}",sans-serif`; s.classList.remove('sk', 'ld'); });
  }), { root: box, rootMargin: '300px' });

  function more() {
    box.querySelector('[data-more]')?.remove();
    for (const [name, , weights, jp] of list.slice(shown, shown + 30)) {
      const b = document.createElement('button');
      b.className = 'ft'; b.dataset.f = name;
      if (name === current) b.setAttribute('aria-current', 'true');
      const text = jp || !hasJp(sample) ? sample : name;
      b.innerHTML = `<md-ripple></md-ripple><span class="s sk ld">${esc(text)}</span><small>${esc(name)}　${weights.length > 1 ? `太さ${weights.length}段階` : '太さ1種'}</small>`;
      box.append(b); io.observe(b);
    }
    shown += 30;
    if (shown < list.length) { const m = document.createElement('div'); m.dataset.more = '1'; m.style.height = '1px'; box.append(m); io.observe(m); }
  }
  function filter() {
    const kinds = ['s', 'r', 'h', 'd', 'm'].filter((k) => on.has(k));
    list = fonts.filter(([n, k, , jp, ax]) => (!q || n.toLowerCase().includes(q)) && (!on.has('jp') || jp) && (!kinds.length || kinds.includes(k)) && (!on.has('v') || ax));
    const cur = list.findIndex((f) => f[0] === current);
    if (cur > 0) list.unshift(...list.splice(cur, 1));
    box.replaceChildren(); box.scrollTop = 0; shown = 0;
    if (list.length) more(); else box.innerHTML = '<p class="none">見つかりません</p>';
  }
  if (matchMedia('(hover:hover)').matches) d.querySelector('input').focus(); // タッチ端末ではキーボードを出さない
  d.querySelector('input').oninput = (e) => { q = e.target.value.trim().toLowerCase(); filter(); };
  d.querySelector('.chips').onclick = (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k; on.has(k) ? on.delete(k) : on.add(k);
    b.ariaChecked = on.has(k); filter();
  };
  box.addEventListener('click', (e) => { const b = e.target.closest('.ft'); if (b) { onPick(b.dataset.f); d.close(); } });
  filter();
}
