// 数値：カウントダウン・時計・大きな数字・進み具合
import { size } from './fields.js';

export default [
  {
    id: 'countdown', name: 'カウントダウン', icon: 'timer', shape: 'sunny',
    defaults: { title: '文化祭まで', date: '2027-10-23T09:00', end: '開催中です', secs: true, size: 64, align: 'center', weight: 800, font: 'LINE Seed JP', leading: 1.4 },
    fields: [
      { key: 'title', type: 'text', label: '見出し' }, { key: 'date', type: 'datetime', label: '目標の日時（日本時間）' },
      { key: 'end', type: 'text', label: '過ぎたあとの表示' }, { key: 'secs', type: 'switch', label: '秒まで表示' }, size(140, 20),
    ],
    render(c, h) {
      const units = [['日', 'Math.floor(s / 86400)'], ['時間', 'Math.floor(s / 3600) % 24'], ['分', 'Math.floor(s / 60) % 60'], ...(c.secs ? [['秒', 's % 60']] : [])];
      return {
        html: [c.title && `<p>${h.esc(c.title)}</p>`, `<div id="count">${units.map(([u]) => `<b>0</b>${u}`).join(' ')}</div>`],
        css: [
          c.title && h.rule('p', { margin: 0, fontSize: '20px' }),
          h.rule('#count', { fontSize: `clamp(14px, 3vw, ${Math.max(14, Math.round(c.size * 0.32))}px)`, fontVariantNumeric: 'tabular-nums' }),
          h.rule('b', { color: c.accent, fontSize: `min(${c.size}px, ${c.secs ? 11 : 15}vw)`, fontWeight: c.weight, lineHeight: 1.2 }),
        ],
        js: `
          const goal = new Date('${h.esc(/^[\dT:-]+$/.test(c.date) ? c.date : '2027-10-23T09:00')}:00+09:00');
          const count = document.getElementById('count');
          const nums = count.querySelectorAll('b');
          const timer = setInterval(update, 1000);
          function update() {
            const s = Math.floor((goal - Date.now()) / 1000);
            if (s < 0) {
              count.textContent = ${JSON.stringify(c.end).replace(/</g, '\\u003c')};
              clearInterval(timer);
              return;
            }
            [${units.map(([, x]) => x).join(', ')}]
              .forEach((n, i) => nums[i].textContent = n);
          }
          update();`,
      };
    },
  },
  {
    id: 'clock', name: '時計', icon: 'schedule', shape: 'cookie12',
    defaults: { face: 'analog', tz: 'Asia/Tokyo', date: true, secs: true, size: 220, align: 'center', font: 'Outfit', weight: 600, leading: 1.3 },
    fields: [
      { key: 'face', type: 'seg', label: '表示', options: [['analog', '針'], ['digital', '数字']] },
      { key: 'tz', type: 'select', label: '地域', options: [['Asia/Tokyo', '東京'], ['Asia/Seoul', 'ソウル'], ['Asia/Shanghai', '上海'], ['Asia/Singapore', 'シンガポール'], ['Australia/Sydney', 'シドニー'], ['Europe/London', 'ロンドン'], ['Europe/Paris', 'パリ'], ['America/New_York', 'ニューヨーク'], ['America/Los_Angeles', 'ロサンゼルス'], ['Pacific/Honolulu', 'ホノルル']] },
      { key: 'date', type: 'switch', label: '日付を表示' }, { key: 'secs', type: 'switch', label: '秒を表示' },
      { key: 'size', type: 'range', label: '大きさ', min: 100, max: 520, step: 10, unit: 'px' },
    ],
    render(c, h) {
      const day = c.date && `document.getElementById('date').textContent = now.toLocaleDateString('ja-JP', { timeZone: zone, month: 'long', day: 'numeric', weekday: 'short' });`;
      const dateHtml = c.date && '<div id="date"></div>', dateCss = c.date && h.rule('#date', { marginTop: '8px', fontSize: `${Math.max(14, Math.round(c.size * 0.08))}px` });
      if (c.face === 'digital') return {
        html: ['<div id="time"></div>', dateHtml],
        css: [h.rule('#time', { color: c.accent, fontSize: `min(${Math.round(c.size * 0.4)}px, ${c.secs ? 20 : 30}vw)`, fontWeight: c.weight, fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }), dateCss],
        js: `
          const zone = '${h.esc(c.tz)}';
          function update() {
            const now = new Date();
            document.getElementById('time').textContent = now.toLocaleTimeString('ja-JP', { timeZone: zone, hour: 'numeric', minute: '2-digit'${c.secs ? ", second: '2-digit'" : ''} });
            ${day || ''}
          }
          update();
          setInterval(update, 1000);`,
      };
      return {
        html: [
          '<svg viewBox="0 0 100 100" role="img" aria-label="時計">', '  <circle cx="50" cy="50" r="48"/>',
          '  <path d="M50 6v6M50 88v6M6 50h6M88 50h6"/>', '  <path id="hour" d="M50 50V27"/>', '  <path id="minute" d="M50 50V14"/>', c.secs && '  <path id="second" d="M50 56V12"/>', '</svg>', dateHtml,
        ],
        css: [
          h.rule('svg', { width: `min(${c.size}px, 100%)`, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }),
          h.rule('#hour', { strokeWidth: 5 }), h.rule('#minute', { strokeWidth: 3 }),
          c.secs && h.rule('#second', { stroke: c.accent, strokeWidth: 1 }),
          h.rule(c.secs ? '#hour, #minute, #second' : '#hour, #minute', { transformOrigin: '50px 50px' }),
          dateCss,
        ],
        js: `
          const zone = '${h.esc(c.tz)}';
          const turn = (id, deg) => document.getElementById(id).style.transform = \`rotate(\${deg}deg)\`;
          function update() {
            const now = new Date();
            const [h, m, s] = now.toLocaleTimeString('en-GB', { timeZone: zone }).split(':').map(Number);
            turn('hour', h * 30 + m / 2);
            turn('minute', m * 6);
            ${c.secs ? "turn('second', s * 6);" : ''}
            ${day || ''}
          }
          update();
          setInterval(update, 1000);`,
      };
    },
  },
  {
    id: 'stats', name: '大きな数字', icon: 'monitoring', shape: 'gem',
    defaults: {
      items: [{ value: '1,284', unit: '人', label: '在校生' }, { value: '96.4', unit: '%', label: '進路決定率' }, { value: '32', unit: '団体', label: '部活動と同好会' }],
      size: 64, font: 'LINE Seed JP', weight: 800, align: 'center', leading: 1.5,
    },
    fields: [
      { key: 'items', type: 'list', label: '数字', title: 'label', make: () => ({ value: '100', unit: '件', label: '説明' }),
        fields: [{ key: 'value', type: 'text', label: '数' }, { key: 'unit', type: 'text', label: '単位' }, { key: 'label', type: 'text', label: '説明' }] },
      size(160, 20),
    ],
    render(c, h) {
      return {
        html: ['<div class="stats">', ...c.items.map((x) => `  <div><b>${h.esc(x.value)}</b>${h.esc(x.unit)}<br>${h.esc(x.label)}</div>`), '</div>'],
        css: [
          h.rule('.stats', { display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(min(${Math.max(140, Math.round(c.size * 2.8))}px, 100%), 1fr))`, gap: '24px' }),
          h.rule('b', { marginRight: '4px', color: c.accent, fontSize: h.fluid(c.size), fontWeight: c.weight, lineHeight: 1.2 }),
        ],
      };
    },
  },
  {
    id: 'progress', name: '進み具合', icon: 'percent', shape: 'flower', without: ['align'],
    defaults: { items: [{ label: '募金の達成状況', value: 72 }, { label: '読書マラソン', value: 45 }, { label: '花だんの植え替え', value: 90 }], thick: 12, size: 16 },
    fields: [
      { key: 'items', type: 'list', label: '項目', title: 'label', make: () => ({ label: '項目', value: 50 }),
        fields: [{ key: 'label', type: 'text', label: '名前' }, { key: 'value', type: 'range', label: '進み具合', min: 0, max: 100, step: 1, unit: '%' }] },
      { key: 'thick', type: 'range', label: '棒の太さ', min: 2, max: 40, step: 1, unit: 'px' }, size(32),
    ],
    render(c, h) {
      return {
        html: c.items.flatMap((x) => { const v = Math.min(100, Math.max(0, Number(x.value) || 0)); return [`<label>${h.esc(x.label)}<b>${v}%</b>`, `  <progress value="${v}" max="100"></progress>`, '</label>']; }),
        css: [
          h.rule('label', { display: 'block', marginBottom: '16px', fontSize: `${c.size}px`, textAlign: 'left' }),
          h.rule('label:last-of-type', { marginBottom: 0 }),
          h.rule('b', { float: 'right', color: c.accent, fontWeight: c.weight }),
          h.rule('progress', { display: 'block', width: '100%', height: `${c.thick}px`, marginTop: '4px', border: 0, borderRadius: `${c.radius}px`, overflow: 'hidden', appearance: 'none', background: h.k.line }),
          h.rule('progress::-webkit-progress-bar', { background: h.k.line }),
          h.rule('progress::-webkit-progress-value', { background: c.accent }),
          h.rule('progress::-moz-progress-bar', { background: c.accent }),
        ],
      };
    },
  },
];
