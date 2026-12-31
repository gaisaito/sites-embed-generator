// 整理：折りたたみ・タブ・手順・表
import { size } from './fields.js';

// スプレッドシートからの貼り付け（タブ区切り）とCSVを、行と列に分ける。引用符で囲んだセルは改行も含められる
function parse(text) {
  const sep = text.includes('\t') ? '\t' : ',', rows = [[]];
  for (const [, quoted, plain, end] of text.replace(/\s+$/, '').matchAll(new RegExp(`(?:"((?:[^"]|"")*)"|([^${sep}\n]*))(${sep}|\n|$)`, 'g'))) {
    rows.at(-1).push(quoted === undefined ? plain : quoted.replaceAll('""', '"'));
    if (end === '\n') rows.push([]);
    if (!end) break;
  }
  return rows;
}

export default [
  {
    id: 'accordion', name: '折りたたみ', icon: 'expand_circle_down', shape: 'cookie6',
    defaults: {
      items: [
        { q: '欠席の連絡はどこにすればよいですか', a: '当日の8時20分までに、連絡フォームから送信してください。電話は緊急時のみ受け付けます。' },
        { q: '駐車場はありますか', a: '正門の東側に24台分あります。行事の日は満車になりやすいため、バスの利用をおすすめします。' },
        { q: '見学は予約が必要ですか', a: '平日は予約なしで見学できます。受付で名札を受け取ってください。' },
      ], single: true, first: true, size: 17,
    },
    fields: [
      { key: 'items', type: 'list', label: '項目', title: 'q', make: () => ({ q: '質問', a: '答え' }),
        fields: [{ key: 'q', type: 'text', label: '見出し' }, { key: 'a', type: 'area', label: '中身', rows: 4, hint: '**太字** ・ [文字](URL)' }] },
      { key: 'single', type: 'switch', label: '一つ開くとほかを閉じる' }, { key: 'first', type: 'switch', label: '最初の項目を開いておく' }, size(32),
    ],
    render(c, h) {
      return {
        html: c.items.flatMap((x, i) => [`<details${c.single ? ' name="faq"' : ''}${!i && c.first ? ' open' : ''}>`, `  <summary>${h.esc(x.q)}</summary>`, `  <p>${h.rich(x.a)}</p>`, '</details>']),
        css: [
          h.rule('details', { marginBottom: '8px', border: `1px solid ${h.k.line}`, borderRadius: `${c.radius}px` }),
          h.rule('summary', { padding: '14px 20px', fontSize: `${c.size}px`, fontWeight: c.weight, cursor: 'pointer' }),
          h.rule('summary::marker', { color: c.accent }),
          h.rule('details p', { margin: 0, padding: '0 20px 16px' }),
          c.items.some((x) => /\]\(/.test(x.a)) && h.rule('a', { color: c.accent }),
        ],
      };
    },
  },
  {
    id: 'tabs', name: 'タブ', icon: 'tab', shape: 'square',
    defaults: {
      items: [
        { label: '午前', text: '**9:30** 受付開始\n**10:00** 全体説明（体育館）\n**10:40** 体験授業 前半' },
        { label: '昼休み', text: '**12:00** 学食を開放します\n日替わり定食 450円／カレー 380円' },
        { label: '午後', text: '**13:00** 部活動見学\n**14:30** 個別相談\n**15:30** 終了' },
      ], size: 16,
    },
    fields: [
      { key: 'items', type: 'list', label: 'タブ', title: 'label', make: () => ({ label: 'タブ', text: '内容' }),
        fields: [{ key: 'label', type: 'text', label: 'タブ名' }, { key: 'text', type: 'area', label: '中身', rows: 5, hint: '**太字** ・ [文字](URL)' }] },
      size(28),
    ],
    render(c, h) {
      return {
        html: [
          '<div class="tabs" role="tablist">', ...c.items.map((x, i) => `  <button role="tab" aria-selected="${!i}">${h.esc(x.label)}</button>`), '</div>',
          ...c.items.map((x, i) => `<div class="panel" role="tabpanel"${i ? ' hidden' : ''}>${h.rich(x.text)}</div>`),
        ],
        css: [
          h.rule('.tabs', { display: 'flex', overflowX: 'auto', borderBottom: `1px solid ${h.k.line}`, justifyContent: { center: 'center', right: 'flex-end' }[c.align] }),
          h.rule('button', { flex: 'none', padding: '12px 20px', border: 0, borderBottom: '3px solid transparent', background: 'none', color: 'inherit', font: 'inherit', fontWeight: c.weight, cursor: 'pointer' }),
          h.rule('button[aria-selected="true"]', { borderColor: c.accent, color: c.accent }),
          h.rule('.panel', { padding: '16px 4px 0', fontSize: `${c.size}px` }),
          c.items.some((x) => /\]\(/.test(x.text)) && h.rule('a', { color: c.accent }),
        ],
        js: `
          const tabs = document.querySelectorAll('button');
          const panels = document.querySelectorAll('.panel');
          tabs.forEach((tab, i) => tab.onclick = () => {
            tabs.forEach((t, j) => t.ariaSelected = i === j);
            panels.forEach((p, j) => p.hidden = i !== j);
          });`,
      };
    },
  },
  {
    id: 'timeline', name: '手順・年表', icon: 'timeline', shape: 'cookie12', without: ['align'],
    defaults: {
      items: [
        { mark: '1', title: '申込書を受け取る', text: '職員室前の棚に置いてあります。' },
        { mark: '2', title: '必要な項目を書く', text: '保護者の署名が1か所あります。' },
        { mark: '3', title: '担任に提出する', text: '締め切りは4月24日です。' },
      ], size: 18,
    },
    fields: [
      { key: 'items', type: 'list', label: '項目', title: 'title', make: () => ({ mark: '4', title: '題名', text: '説明' }),
        fields: [{ key: 'mark', type: 'text', label: '印（番号や年）' }, { key: 'title', type: 'text', label: '題名' }, { key: 'text', type: 'area', label: '説明', rows: 2 }] },
      size(36),
    ],
    render(c, h) {
      const long = Math.max(...c.items.map((x) => [...x.mark].length)) > 2;
      return {
        html: ['<ol>', ...c.items.flatMap((x) => ['  <li>', `    <b>${h.esc(x.mark)}</b>`, `    <h2>${h.esc(x.title)}</h2>`, x.text && `    <p>${h.br(x.text)}</p>`, '  </li>']), '</ol>'],
        css: [
          h.rule('ol', { margin: 0, padding: 0, listStyle: 'none', textAlign: 'left' }),
          long
            ? h.rule('li', { padding: '0 0 24px 20px', borderLeft: `2px solid ${c.accent}` })
            : h.rule('li', { position: 'relative', minHeight: '36px', padding: '0 0 24px 52px', background: `linear-gradient(${h.k.line}, ${h.k.line}) 17px 0 / 2px 100% no-repeat` }),
          h.rule('li:last-child', { paddingBottom: 0, background: !long && 'none' }),
          long
            ? h.rule('b', { color: c.accent, fontWeight: c.weight })
            : h.rule('b', { position: 'absolute', left: 0, width: '36px', borderRadius: '50%', background: c.accent, color: h.k.on, fontWeight: c.weight, lineHeight: '36px', textAlign: 'center' }),
          h.rule('h2', { margin: 0, fontSize: `${c.size}px`, fontWeight: c.weight }),
          h.rule('p', { margin: 0 }),
        ],
      };
    },
  },
  {
    id: 'table', name: '検索できる表', icon: 'table_chart', shape: 'cookie4',
    defaults: {
      data: '教室\t定員\t設備\t階\n第1実習室\t40\tプロジェクター\t1\n第2実習室\t32\t電子黒板\t1\n音楽室\t48\tピアノ\t3\n美術室\t36\t作業台\t2\n多目的室\t80\t可動式の椅子\t4',
      search: true, size: 15,
    },
    fields: [
      { key: 'data', type: 'area', label: '表のデータ', rows: 9, mono: true, hint: 'スプレッドシートのセルをコピーして貼り付け' },
      { key: 'search', type: 'switch', label: '検索欄を付ける' }, size(24),
    ],
    render(c, h) {
      const [head, ...body] = parse(c.data);
      const row = (tag, r) => `    <tr>${head.map((_, i) => `<${tag}>${h.br(r[i])}</${tag}>`).join('')}</tr>`;
      return {
        html: [
          c.search && '<input type="search" placeholder="検索" aria-label="表を検索">',
          '<div class="scroll">', '  <table>', '    <thead>', '  ' + row('th', head), '    </thead>', '    <tbody>', ...body.map((r) => '  ' + row('td', r)), '    </tbody>', '  </table>', '</div>',
          c.search && '<p hidden>見つかりません</p>',
        ],
        css: [
          c.search && h.rule('input', { boxSizing: 'border-box', width: '100%', marginBottom: '8px', padding: '10px 14px', border: `1px solid ${h.k.line}`, borderRadius: `${c.radius}px`, background: 'none', color: 'inherit', font: 'inherit' }),
          h.rule('.scroll', { overflowX: 'auto' }),
          h.rule('table', { width: '100%', borderCollapse: 'collapse', fontSize: `${c.size}px`, whiteSpace: 'nowrap' }),
          h.rule('th, td', { padding: '10px 14px', borderBottom: `1px solid ${h.k.line}`, textAlign: c.align }),
          h.rule('th', { background: c.accent, color: h.k.on, fontWeight: c.weight }),
        ],
        js: c.search && `
          const rows = [...document.querySelectorAll('tbody tr')];
          // 全角と半角、大文字と小文字を区別しない
          const plain = (s) => s.normalize('NFKC').toLowerCase();
          document.querySelector('input').oninput = (e) => {
            const word = plain(e.target.value.trim());
            rows.forEach((row) => row.hidden = !plain(row.textContent).includes(word));
            document.querySelector('p').hidden = rows.some((row) => !row.hidden);
          };`,
      };
    },
  },
];
