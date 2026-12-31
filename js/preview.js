// 生成したHTMLを、Googleサイトと同じように隔離した枠で表示し、必要な高さを測る
// 公開中のGoogleサイトで確認した sandbox から、このページの保存領域に触れる allow-same-origin だけを外したもの
const SANDBOX = 'allow-scripts allow-popups allow-forms allow-popups-to-escape-sandbox allow-downloads';
export const WIDTHS = { pc: 960, tab: 720, sp: 360 };

// 中身の高さを測って知らせる。折りたたみは、いちばん背が高くなる開き方、タブは、いちばん背が高いタブで測る
const MEASURE = `<script>(()=>{
const size=()=>{const b=document.body,m=b.style.minHeight;b.style.minHeight=0;const h=b.getBoundingClientRect().height;b.style.minHeight=m;return h};
const say=()=>{const ds=[...document.querySelectorAll('details')],was=ds.filter(d=>d.open);let h=size();
if(ds.length){if(ds[0].name){for(const d of ds){d.open=true;h=Math.max(h,size())}ds.forEach(d=>d.open=was.includes(d))}else{ds.forEach(d=>d.open=true);h=size();ds.forEach(d=>d.open=was.includes(d))}}
const ps=[...document.querySelectorAll('[role=tabpanel]')],hid=ps.map(p=>p.hidden);if(ps.length){for(const p of ps){ps.forEach(q=>q.hidden=q!==p);h=Math.max(h,size())}ps.forEach((p,i)=>p.hidden=hid[i])}
parent.postMessage({embed:1,h:Math.ceil(h),ready},'*')};
let ready=false;new ResizeObserver(say).observe(document.body);
addEventListener('load',()=>{say();document.fonts.ready.then(()=>{ready=true;say()})})})()</script>`;
// 入力のたびに登場の動きが再生されると邪魔なので、書き換え時は動き終わった状態で見せる
const STILL = `<script>document.getAnimations().forEach(a=>{if(a.effect.getComputedTiming().endTime!==Infinity)a.finish()})</script>`;

export function createPreview({ frame, view, dim, onHeight }) {
  let live = null, next = null, device = 'pc', html = '', timer = 0;
  const heights = { pc: 0, sp: 0 };
  const loader = document.createElement('div');
  loader.className = 'loader'; loader.innerHTML = '<i></i>';
  frame.append(loader);

  // 表示中の幅に関係なく、PC幅とスマホ幅の高さを常に測る見えない枠
  const probes = ['pc', 'sp'].map((key) => {
    const el = document.createElement('iframe');
    el.className = 'probe'; el.style.width = `${WIDTHS[key]}px`;
    el.setAttribute('sandbox', SANDBOX); el.tabIndex = -1; el.ariaHidden = 'true'; el.title = '高さの測定';
    document.body.append(el);
    return { key, el };
  });

  function layout() {
    const w = WIDTHS[device];
    const avail = view.clientWidth - (innerWidth < 861 ? 24 : 48);
    const z = Math.min(1, avail / w);
    const h = Math.max(24, live?.h || next?.h || 160);
    frame.style.setProperty('--z', z);
    frame.style.setProperty('--w', `${w * z}px`);
    frame.style.setProperty('--h', `${h * z}px`);
    dim.textContent = `${w} × ${h}${z < 1 ? `  ${Math.round(z * 100)}%` : ''}`;
  }

  function swap(f) {
    if (next !== f) return;
    clearTimeout(timer); loader.classList.remove('show');
    const old = live; live = f; next = null;
    f.el.classList.add('live');
    if (old) setTimeout(() => old.el.remove(), 60);
    layout();
  }

  addEventListener('message', (e) => {
    if (e.data?.embed !== 1 || !(e.data.h >= 0)) return;
    const probe = probes.find((x) => x.el.contentWindow === e.source);
    if (probe) {
      if (heights[probe.key] !== e.data.h) { heights[probe.key] = e.data.h; onHeight(heights); }
      return;
    }
    const f = [live, next].find((x) => x && x.el.contentWindow === e.source);
    if (!f) return;
    f.h = Math.min(e.data.h, 6000);
    if (f === next && e.data.ready) swap(f);
    if (f === live) layout();
  });

  function draw(still) {
    next?.el.remove();
    const el = document.createElement('iframe');
    el.setAttribute('sandbox', SANDBOX); el.title = 'プレビュー';
    const f = { el, still, h: 0 };
    next = f;
    el.srcdoc = html + MEASURE + (still ? STILL : '');
    frame.prepend(el);
    clearTimeout(timer);
    timer = setTimeout(() => { loader.classList.add('show'); timer = setTimeout(() => swap(f), 2500); }, 400);
  }

  layout();
  requestAnimationFrame(() => frame.classList.add('go'));
  new ResizeObserver(layout).observe(view);
  return {
    render(source, { still }) {
      html = source;
      draw(still);
      probes.forEach((x) => { x.el.srcdoc = html + MEASURE; });
    },
    replay() { draw(false); },
    setDevice(d) { device = d; layout(); },
  };
}
