// 素材：区切り線・QRコード・コード表示・見比べる写真
import { qrcode } from '../vendor.js';
import { size } from './fields.js';
const uri = (svg) => `data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'")}`;

export default [
  {
    id: 'divider', name: '区切り線', icon: 'horizontal_rule', shape: 'pill', without: ['align'],
    defaults: { style: 'wave', thick: 3, tall: 16 },
    fields: [
      { key: 'style', type: 'chips', label: '種類', options: [['wave', '波線'], ['zig', 'ジグザグ'], ['solid', '直線'], ['dashed', '破線'], ['dotted', '点線'], ['double', '二重線']] },
      { key: 'thick', type: 'range', label: '太さ', min: 1, max: 14, step: 1, unit: 'px' },
      { key: 'tall', type: 'range', label: '波の高さ', min: 8, max: 60, step: 2, unit: 'px', when: (c) => ['wave', 'zig'].includes(c.style) },
    ],
    render(c, h) {
      const drawn = ['wave', 'zig'].includes(c.style);
      const H = Math.max(c.tall, c.thick * 2), W = H * 2, a = c.thick, b = H - c.thick, q = W / 4;
      const d = c.style === 'zig' ? `M${-q * 2} ${a}L0 ${b}L${q * 2} ${a}L${W} ${b}L${W + q * 2} ${a}` : `M${-q} ${H / 2}Q0 ${2 * a - H / 2} ${q} ${H / 2}T${q * 3} ${H / 2}T${q * 5} ${H / 2}`;
      return {
        html: ['<hr>'],
        css: [h.rule('hr', drawn
          ? { height: `${H}px`, margin: 0, border: 0, background: `url("${uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path d="${d}" fill="none" stroke="${c.accent}" stroke-width="${c.thick}"/></svg>`)}") center / ${W}px ${H}px repeat-x` }
          : { margin: 0, border: 0, borderTop: `${c.style === 'double' ? Math.max(3, c.thick) : c.thick}px ${c.style} ${c.accent}` })],
        noFont: true,
      };
    },
  },
  {
    id: 'qr', name: 'QRコード', icon: 'qr_code_2', shape: 'square',
    defaults: { data: 'https://example.com/', title: '来校者アンケート', text: '回答は3分ほどで終わります', size: 180, align: 'center' },
    fields: [
      { key: 'data', type: 'text', label: '読み取り先（URLなど）' }, { key: 'title', type: 'text', label: '題名' }, { key: 'text', type: 'area', label: '説明', rows: 2 },
      { key: 'size', type: 'range', label: '大きさ', min: 100, max: 480, step: 10, unit: 'px' },
    ],
    render(c, h) {
      let svg;
      try {
        qrcode.stringToBytes = (s) => [...new TextEncoder().encode(s)];
        const q = qrcode(0, 'M'); q.addData(c.data || ' '); q.make();
        const n = q.getModuleCount();
        let d = '';
        // 横に続く黒をまとめて、短いパスにする
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; }
        svg = `<svg viewBox="-4 -4 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="QRコード"><path d="${d}"/></svg>`;
      } catch { svg = '<p>文字数が多すぎます</p>'; }
      return {
        html: [svg, c.title && `<h2>${h.esc(c.title)}</h2>`, c.text && `<p>${h.br(c.text)}</p>`],
        css: [
          h.rule('svg', { width: `${c.size}px`, maxWidth: '100%', background: '#fff' }),
          c.title && h.rule('h2', { margin: 0, fontSize: '20px', fontWeight: c.weight }), c.text && h.rule('p', { margin: 0 }),
        ],
      };
    },
  },
  {
    id: 'code', name: 'コード表示', icon: 'code', shape: 'cookie4',
    defaults: {
      code: 'function sendReminder() {\n  // 提出がまだの人を数える\n  const sheet = SpreadsheetApp.getActiveSheet();\n  const rows = sheet.getDataRange().getValues();\n  const left = rows.filter((r) => r[2] === "").length;\n  console.log(`残り ${left} 人`);\n}',
      copy: true, size: 15, font: 'M PLUS 1 Code', weight: 400, leading: 1.7,
    },
    fields: [{ key: 'code', type: 'area', label: 'コード', rows: 10, mono: true }, { key: 'copy', type: 'switch', label: 'コピーボタン' }, size(28)],
    render(c, h) {
      return {
        html: [`<pre><code>${h.esc(c.code)}</code></pre>`, c.copy && '<button>コピー</button>'],
        css: [
          h.rule('pre', { margin: 0, padding: '20px', overflowX: 'auto', borderRadius: `${c.radius}px`, background: h.k.soft, fontSize: `${c.size}px`, textAlign: 'left' }),
          h.rule('code', { fontFamily: 'inherit', fontWeight: c.weight !== 400 && c.weight }),
          c.copy && h.rule('button', { marginTop: '8px', padding: '8px 20px', border: 0, borderRadius: `${c.radius}px`, background: c.accent, color: h.k.on, font: 'inherit', cursor: 'pointer' }),
        ],
        weights: [c.weight],
        // 埋め込み枠では navigator.clipboard が使えないことがあるため、選択してコピーする
        js: c.copy && `
          const button = document.querySelector('button');
          button.onclick = () => {
            getSelection().selectAllChildren(document.querySelector('code'));
            document.execCommand('copy');
            button.textContent = 'コピーしました';
          };`,
      };
    },
  },
  {
    id: 'compare', name: '見比べる写真', icon: 'compare', shape: 'circle', without: ['align'],
    defaults: { a: '', b: '', alt: '改修前と改修後', ratio: '16 / 9', start: 50 },
    fields: [
      { key: 'a', type: 'url', label: '左の写真のURL', optional: true }, { key: 'b', type: 'url', label: '右の写真のURL', optional: true }, { key: 'alt', type: 'text', label: '写真の説明（読み上げ用）' },
      { key: 'ratio', type: 'chips', label: '縦横比', options: [['16 / 9', '16:9'], ['4 / 3', '4:3'], ['1 / 1', '1:1'], ['3 / 4', '3:4']] },
      { key: 'start', type: 'range', label: '最初の位置', min: 0, max: 100, step: 1, unit: '%' },
    ],
    render(c, h) {
      // 写真が未設定のときは、左右の区別がつく仮の絵を入れる
      const temp = (bg, sun) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><path fill="${bg}" d="M0 0h160v90H0z"/><circle cx="116" cy="28" r="12" fill="${sun}"/><path d="M0 90L50 34l34 38 20-20 56 38z" opacity=".35"/></svg>`);
      const src = (u, t) => (/^https?:/i.test(h.link(u).slice(7)) ? h.esc(/^https?:/i.test(u.trim()) ? u.trim() : 'https://' + u.trim()) : t);
      return {
        html: [
          '<div class="compare">',
          `  <img src="${src(c.b, temp('#26324f', '#f3e7b9'))}" alt="${h.esc(c.alt)}">`,
          `  <img src="${src(c.a, temp('#bfe0ea', '#ffc94d'))}" alt="" id="top">`,
          `  <input type="range" value="${c.start}" aria-label="境目の位置">`,
          '  <span></span>',
          '</div>',
        ],
        css: [
          h.rule('.compare', { position: 'relative', '--x': `${c.start}%`, overflow: 'hidden', aspectRatio: c.ratio, borderRadius: `${c.radius}px` }),
          h.rule('img', { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }),
          h.rule('#top', { clipPath: 'inset(0 calc(100% - var(--x)) 0 0)' }),
          // 透明なスライダーを写真全体に重ね、写真のどこでもつかめるようにする
          h.rule('input', { position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, opacity: '0', cursor: 'ew-resize' }),
          h.rule('span', { position: 'absolute', top: 0, bottom: 0, left: 'var(--x)', borderLeft: `3px solid ${c.accent}`, pointerEvents: 'none' }),
          h.rule('span::after', { content: '"⇔"', position: 'absolute', top: '50%', translate: 'calc(-50% - 1px) -50%', width: '44px', borderRadius: '50%', background: c.accent, color: h.k.on, font: '20px/44px sans-serif', textAlign: 'center' }),
          h.rule('input:focus-visible + span::after', { outline: `3px solid ${h.k.on}` }),
        ],
        js: `
          document.querySelector('input').oninput = (e) => {
            e.target.parentNode.style.setProperty('--x', e.target.value + '%');
          };`,
        noFont: true,
      };
    },
  },
];
