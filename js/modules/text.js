// 文字：見出し・文章・流れる文字・会話
import { size } from './fields.js';

export default [
  {
    id: 'heading', name: '見出し', icon: 'title', shape: 'cookie9',
    defaults: { text: '春のオープン\nキャンパス', sub: '4月18日（土）10:00 開場', size: 80, leading: 1.3, weight: 900, fill: 'solid', accent2: '#0b57d0' },
    fields: [
      { key: 'text', type: 'area', label: '見出し', rows: 2 },
      { key: 'sub', type: 'text', label: '添える一行' },
      size(200),
      { key: 'fill', type: 'chips', tab: 'look', label: '塗り', options: [['solid', '単色'], ['grad', 'グラデーション'], ['line', '袋文字'], ['marker', 'マーカー']] },
      { key: 'accent2', type: 'color', tab: 'look', label: 'グラデーションの終わり', when: (c) => c.fill === 'grad' },
    ],
    render(c, h) {
      const mark = c.fill === 'marker', grad = c.fill === 'grad';
      return {
        html: [
          `<h1>${mark || grad ? `<span>${h.br(c.text)}</span>` : h.br(c.text)}</h1>`,
          c.sub && `<p>${h.esc(c.sub)}</p>`,
        ],
        css: [
          h.rule('h1', {
            margin: 0, color: c.fill === 'solid' && c.accent, fontSize: h.fluid(c.size), fontWeight: c.weight,
            ...(c.fill === 'line' && { color: h.k.paper, WebkitTextStroke: `0.08em ${c.accent}`, paintOrder: 'stroke fill' }),
          }),
          grad && h.rule('h1 span', { background: `linear-gradient(90deg, ${c.accent}, ${c.accent2})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }),
          mark && h.rule('h1 span', { background: `linear-gradient(transparent 62%, ${h.mix(c.accent, h.k.paper, 0.35)} 62%)` }),
          c.sub && h.rule('p', { margin: '12px 0 0', fontSize: h.fluid(Math.max(16, Math.round(c.size * 0.25))) }),
        ],
      };
    },
  },
  {
    id: 'text', name: '文章', icon: 'notes', shape: 'cookie4',
    defaults: {
      text: '図書室の窓から、中庭の桜がよく見えます。\n三月の終わりには花びらが｜閲覧席《えつらんせき》まで舞い込むので、**本を閉じる前に**ひと払いしてください。',
      dir: 'v', size: 22, height: 360, cols: 1, indent: true, font: 'Shippori Mincho', weight: 400, leading: 2, tracking: 0.04,
    },
    fields: [
      { key: 'text', type: 'area', label: '本文', rows: 7, hint: '｜漢字《かんじ》 ・ **太字** ・ [文字](URL)' },
      { key: 'dir', type: 'seg', label: '組み方向', options: [['h', '横書き'], ['v', '縦書き']] },
      { key: 'height', type: 'range', label: '縦の長さ', min: 160, max: 800, step: 10, unit: 'px', when: (c) => c.dir === 'v' },
      { key: 'cols', type: 'range', label: '段の数', min: 1, max: 3, step: 1, unit: '段', when: (c) => c.dir === 'h' },
      { key: 'indent', type: 'switch', label: '段落の字下げ' },
      size(48),
    ],
    render(c, h) {
      const v = c.dir === 'v';
      return {
        html: ['<article>', ...c.text.split(/\n+/).filter(Boolean).map((p) => `  <p>${h.rich(p)}</p>`), '</article>'],
        css: [
          h.rule('article', {
            ...(v ? { display: 'inline-block', writingMode: 'vertical-rl', height: `${c.height}px`, maxWidth: '100%', overflowX: 'auto', textAlign: 'left' } : c.cols > 1 && { columns: `${c.cols} 220px`, columnGap: '2em' }),
            fontSize: `${c.size}px`, fontWeight: c.weight !== 400 && c.weight,
          }),
          h.rule('p', { margin: c.indent ? 0 : v ? '0 0 0 1em' : '0 0 1em', textIndent: c.indent && '1em', textDecoration: v && c.underline && 'underline' }),
          /\]\(/.test(c.text) && h.rule('a', { color: c.accent }),
        ],
        weights: [c.weight, ...(/\*\*/.test(c.text) ? [700] : [])],
      };
    },
  },
  {
    id: 'marquee', name: '流れる文字', icon: 'double_arrow', shape: 'pill', moves: true, without: ['align'],
    defaults: { text: '入部受付中　★　見学は毎週水曜　★', secs: 12, reverse: false, size: 56, weight: 900, font: 'M PLUS Rounded 1c', pad: 0, leading: 1.6, bg: '#1f6f50', color: '#ffffff' },
    fields: [
      { key: 'text', type: 'text', label: '流す言葉' },
      { key: 'secs', type: 'range', label: '1周の時間', min: 3, max: 60, step: 1, unit: '秒' },
      { key: 'reverse', type: 'switch', label: '逆向きに流す' },
      size(200, 14),
    ],
    render(c, h) {
      const t = h.esc(c.text).replace(/ /g, '&nbsp;');
      return {
        // 同じ列を2つ並べて1列ぶん動かすと、継ぎ目なくつながる
        html: ['<div class="marquee">', `  <p>${`<span>${t}</span>`.repeat(4)}</p>`, `  <p aria-hidden="true">${`<span>${t}</span>`.repeat(4)}</p>`, '</div>'],
        css: [
          h.rule('.marquee', { display: 'flex', overflow: 'hidden', fontSize: h.fluid(c.size), fontWeight: c.weight, whiteSpace: 'nowrap' }),
          h.rule('.marquee p', { display: 'flex', flex: 'none', justifyContent: 'space-around', minWidth: '100%', margin: 0, animation: `flow ${c.secs}s linear infinite${c.reverse ? ' reverse' : ''}` }),
          h.rule('.marquee span', { padding: '0 0.5em' }),
          h.rule('.marquee:hover p', { animationPlayState: 'paused' }),
          '@keyframes flow {\n  to { transform: translateX(-100%); }\n}',
        ],
        weights: [c.weight],
      };
    },
  },
  {
    id: 'chat', name: '会話', icon: 'forum', shape: 'cookie6', without: ['align'],
    defaults: {
      items: [
        { side: 'l', who: '新入生', text: '道具は最初から必要ですか？' },
        { side: 'r', who: '顧問', text: 'いいえ、貸し出し用が12組あります。\n運動靴だけ持ってきてください。' },
        { side: 'l', who: '新入生', text: '水曜日に見学へ行きます！' },
      ], size: 16, radius: 16,
    },
    fields: [
      { key: 'items', type: 'list', label: '発言', title: 'text', make: () => ({ side: 'l', who: '名前', text: '発言の内容' }),
        fields: [
          { key: 'side', type: 'seg', label: '位置', options: [['l', '左'], ['r', '右']] },
          { key: 'who', type: 'text', label: '名前' }, { key: 'text', type: 'area', label: '発言', rows: 2 }] },
      size(32),
    ],
    render(c, h) {
      return {
        html: c.items.flatMap((m) => [`<div class="${m.side === 'r' ? 'talk right' : 'talk'}">`, m.who && `  <small>${h.esc(m.who)}</small>`, `  <p>${h.br(m.text)}</p>`, '</div>']),
        css: [
          h.rule('.talk', { width: 'fit-content', maxWidth: '80%', margin: '0 0 16px', textAlign: 'left' }),
          h.rule('.talk:last-of-type', { marginBottom: 0 }),
          h.rule('.talk p', { margin: 0, padding: '10px 16px', borderRadius: `${c.radius}px`, background: h.k.soft, fontSize: `${c.size}px` }),
          h.rule('.right', { marginLeft: 'auto' }),
          h.rule('.right small', { display: 'block', textAlign: 'right' }),
          h.rule('.right p', { background: c.accent, color: h.k.on }),
        ],
        weights: [400],
      };
    },
  },
];
