// 案内：ボタン・リンクカード・お知らせ・新着一覧
import { size } from './fields.js';
const URL1 = 'https://example.com/';

export default [
  {
    id: 'button', name: 'ボタン', icon: 'smart_button', shape: 'pill',
    defaults: {
      items: [{ label: '参加を申し込む', url: URL1, style: 'fill' }, { label: '会場への行き方', url: URL1, style: 'line' }],
      size: 18, wide: false, radius: 8, align: 'center',
    },
    fields: [
      { key: 'items', type: 'list', label: 'ボタン', title: 'label', make: () => ({ label: 'くわしく見る', url: '', style: 'fill' }),
        fields: [
          { key: 'label', type: 'text', label: '文字' }, { key: 'url', type: 'url', label: 'リンク先' },
          { key: 'style', type: 'seg', label: '見た目', options: [['fill', '塗り'], ['line', '枠線']] }] },
      { key: 'wide', type: 'switch', label: '横いっぱいに広げる' },
      size(40, 12),
    ],
    render(c, h) {
      return {
        html: c.items.map((b) => `<a${b.style === 'line' ? ' class="line"' : ''}${h.link(b.url)}>${h.esc(b.label)}</a>`),
        css: [
          h.rule('a', {
            display: c.wide ? 'block' : 'inline-block', margin: '4px', padding: '0.7em 1.6em', border: `2px solid ${c.accent}`, borderRadius: `${c.radius}px`,
            background: c.accent, color: h.k.on, fontSize: `${c.size}px`, fontWeight: c.weight, textAlign: c.wide && 'center', textDecoration: c.underline ? 'underline' : 'none',
          }),
          c.items.some((b) => b.style === 'line') && h.rule('.line', { background: 'none', color: c.accent }),
          h.rule('a:hover', { opacity: 0.8 }),
        ],
        weights: [c.weight],
      };
    },
  },
  {
    id: 'cards', name: 'リンクカード', icon: 'dashboard', shape: 'square',
    defaults: {
      items: [
        { title: '年間予定', text: '行事と休業日を月ごとに確認できます', url: URL1 },
        { title: '給食の献立', text: 'アレルギー表示つきの献立表', url: URL1 },
        { title: 'バスの時刻', text: '平日と土曜日の便を掲載', url: URL1 },
      ], width: 240, size: 20,
    },
    fields: [
      { key: 'items', type: 'list', label: 'カード', title: 'title', make: () => ({ title: '題名', text: '説明', url: '' }),
        fields: [{ key: 'title', type: 'text', label: '題名' }, { key: 'text', type: 'area', label: '説明', rows: 2 }, { key: 'url', type: 'url', label: 'リンク先' }] },
      { key: 'width', type: 'range', label: 'カードの最小幅', min: 120, max: 480, step: 10, unit: 'px' },
      size(40, 12),
    ],
    render(c, h) {
      return {
        html: ['<div class="cards">', ...c.items.flatMap((x) => [`  <a${h.link(x.url)}>`, `    <h2>${h.esc(x.title)}</h2>`, x.text && `    <p>${h.br(x.text)}</p>`, '  </a>']), '</div>'],
        css: [
          h.rule('.cards', { display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(min(${c.width}px, 100%), 1fr))`, gap: '12px' }),
          h.rule('a', { padding: '20px', border: `1px solid ${h.k.line}`, borderRadius: `${c.radius}px`, color: 'inherit', textDecoration: 'none' }),
          h.rule('a:hover', { borderColor: c.accent, background: h.k.soft }),
          h.rule('h2', { margin: 0, color: c.accent, fontSize: `${c.size}px`, fontWeight: c.weight }),
          h.rule('p', { margin: '4px 0 0', fontSize: '15px' }),
        ],
      };
    },
  },
  {
    id: 'notice', name: 'お知らせ', icon: 'campaign', shape: 'sunny',
    defaults: { title: '1月15日は臨時休館します', text: '設備点検のため、終日閉館します。返却ポストは利用できます。', label: '代わりの日程', url: URL1, accent: '#b3401e', size: 20 },
    fields: [
      { key: 'title', type: 'text', label: '題名' }, { key: 'text', type: 'area', label: '本文', rows: 3 },
      { key: 'label', type: 'text', label: 'リンクの文字' }, { key: 'url', type: 'url', label: 'リンク先' }, size(36, 12),
    ],
    render(c, h) {
      return {
        html: ['<div class="notice">', `  <h2>${h.esc(c.title)}</h2>`, c.text && `  <p>${h.br(c.text)}</p>`, c.label && `  <a${h.link(c.url)}>${h.esc(c.label)}</a>`, '</div>'],
        css: [
          h.rule('.notice', { padding: '20px 24px', border: `2px solid ${c.accent}`, borderRadius: `${c.radius}px`, background: h.k.soft }),
          h.rule('h2', { margin: 0, color: c.accent, fontSize: `${c.size}px`, fontWeight: c.weight }),
          c.text && h.rule('p', { margin: '4px 0 0' }),
          c.label && h.rule('a', { display: 'inline-block', marginTop: '8px', color: c.accent, fontWeight: c.weight }),
        ],
      };
    },
  },
  {
    id: 'news', name: '新着一覧', icon: 'newspaper', shape: 'cookie7',
    defaults: {
      items: [
        { date: '2027.01.08', title: '百人一首大会の組み合わせを掲載しました', url: URL1 },
        { date: '2027.01.05', title: '冬休みに借りた本の返却は1月12日までです', url: URL1 },
        { date: '2026.12.24', title: '体育館の暖房を入れ替えました', url: URL1 },
      ], size: 16,
    },
    fields: [
      { key: 'items', type: 'list', label: '記事', title: 'title', make: () => ({ date: '2027.01.01', title: '記事の題名', url: '' }),
        fields: [{ key: 'title', type: 'text', label: '題名' }, { key: 'date', type: 'text', label: '日付' }, { key: 'url', type: 'url', label: 'リンク先' }] },
      size(28),
    ],
    render(c, h) {
      return {
        html: ['<ul>', ...c.items.map((n) => `  <li><time>${h.esc(n.date)}</time> <a${h.link(n.url)}>${h.esc(n.title)}</a></li>`), '</ul>'],
        css: [
          h.rule('ul', { margin: 0, padding: 0, listStyle: 'none', fontSize: `${c.size}px` }),
          h.rule('li', { display: 'flex', flexWrap: 'wrap', gap: '0 24px', padding: '14px 4px', borderBottom: `1px solid ${h.k.line}`, justifyContent: { center: 'center', right: 'flex-end' }[c.align] }),
          h.rule('time', { color: c.accent, fontWeight: c.weight }),
          h.rule('a', { color: 'inherit' }),
          h.rule('a:hover', { color: c.accent }),
        ],
      };
    },
  },
];
