// 画面の操作（追加・削除・並べ替え・コピー・保存・キーボードなど）を通しで試すスクリプト。
// 実行：node tools/check-ui.mjs [URL]
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
const own = process.argv[2] ? null : await serve();
const base = process.argv[2] ?? own.base;
const browser = await chromium.launch({ channel: 'chrome' });
const ng = []; let n = 0;
const ok = (name, v, more = '') => { n++; if (!v) ng.push(`${name} ${more}`); };
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => ng.push('エラー ' + e.message));
  // 書体見本の軽量版は、まれに配信側のエラーで失敗する。通常版に取り直す処理があるので除く
  p.on('console', (m) => m.type() === 'error' && !(m.location().url + m.text()).includes('fonts.gstatic.com/l/font') && ng.push('コンソール ' + m.text()));
  const ready = async () => { await p.waitForSelector('body.ready'); await p.waitForSelector('#boot', { state: 'detached' }); };
  const code = async () => { await p.click('#copy'); await p.waitForTimeout(150); return (await p.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n'); };
  await p.goto(base); await ready();

  // 入力 → コピーした内容に反映
  await p.fill('#fields textarea', '試験用の見出し');
  ok('入力の反映', (await code()).includes('試験用の見出し'));
  await p.waitForTimeout(600);
  ok('プレビューの反映', (await Promise.all(p.frames().slice(1).map((f) => f.content()))).some((h) => h.includes('試験用の見出し')));
  // 保存と復元
  await p.reload(); await ready();
  ok('再読み込み後も残る', (await code()).includes('試験用の見出し'));
  // 初期値と取り消し
  await p.click('#reset'); ok('初期値に戻す', !(await code()).includes('試験用の見出し'));
  await p.click('#reset'); await p.fill('#fields textarea', '二回目'); await p.waitForTimeout(300);
  await p.click('#reset'); await p.click('#snack button'); ok('初期値の取り消し', (await code()).includes('二回目'));

  // 一覧の追加・並べ替え・削除・取り消し
  await p.click('[data-id=accordion]'); await p.waitForTimeout(500);
  const order = async () => [...(await code()).matchAll(/<summary>(.*?)<\/summary>/g)].map((m) => m[1]);
  const first = await order();
  const labels = await p.evaluate(() => [...document.querySelectorAll('#fields button')].map((b) => b.ariaLabel || b.title || b.textContent.trim()));
  await p.locator('#fields').getByRole('button', { name: /追加/ }).click(); await p.waitForTimeout(500);
  ok('追加', (await order()).length === first.length + 1, labels.join('|'));
  await p.locator('#fields').getByRole('button', { name: /下へ/ }).first().click(); await p.waitForTimeout(600);
  ok('並べ替え', (await order())[1] === first[0]);
  await p.locator('#fields').getByRole('button', { name: /削除/ }).first().click(); await p.waitForTimeout(600);
  ok('削除', (await order()).length === first.length);
  await p.locator('#fields').getByRole('button', { name: /削除/ }).first().click(); await p.waitForTimeout(300);
  await p.click('#snack button'); await p.waitForTimeout(500);
  ok('削除の取り消し', (await order()).length === first.length);

  // ツールバー
  const tb = (k) => p.locator(`#tools [data-k=${k}]`), css = async (t) => (await code()).includes(t);
  await p.click('[data-id=heading]'); await p.waitForTimeout(400);
  await tb('bold').focus(); await p.keyboard.press('ArrowRight');
  ok('矢印キーで移動', await p.evaluate(() => document.activeElement.dataset.k === 'italic'));
  ok('フォーカスの枠が見える', await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'));
  await p.keyboard.press('Enter'); ok('斜体', await css('font-style: italic')); await tb('underline').click(); ok('下線', await css('text-decoration: underline'));
  ok('押した状態の表示', await tb('italic').getAttribute('aria-pressed') === 'true');
  await tb('italic').click(); ok('斜体を戻す', !(await css('font-style: italic')));
  await tb('bold').click(); ok('太字を外す', await css('font-weight: 400')); await tb('bold').click(); ok('太字', await css('font-weight: 700'));
  await tb('style').click(); await p.locator('.pop button', { hasText: '小見出し' }).click(); ok('文字のスタイル', await css('font-size: 28px'));
  await tb('size').click(); await p.locator('.pop button', { hasText: /^20$/ }).click(); ok('サイズの一覧', await css('font-size: 20px'));
  await p.locator('#tools input').fill('26'); ok('サイズの入力', await css('font-size: 26px')); ok('スタイル名の更新', (await tb('style').innerText()).includes('カスタム'));
  await p.locator('#tools input').fill('9999'); await p.keyboard.press('Tab'); ok('サイズの上限', await css('200px'));
  await tb('align').click(); await p.locator('.pop button', { hasText: '右' }).click(); await p.keyboard.press('Escape'); ok('配置', await css('text-align: right'));
  await tb('more').click(); ok('その他を開く', await p.locator('.pop:popover-open').count() === 1); await p.locator('.pop button', { hasText: '下から' }).click();
  await tb('more').click(); await p.waitForTimeout(400); ok('もう一度押すと閉じる', await p.locator('.pop').count() === 0); ok('登場の動き', await css('translateY(24px)'));
  await tb('font').click(); await p.waitForTimeout(400); await p.keyboard.type('Yusei');
  await p.waitForTimeout(700); await p.locator('dialog button', { hasText: 'Yusei Magic' }).first().click(); await p.waitForTimeout(400);
  ok('書体の選択', await css('"Yusei Magic"')); ok('太さが1種の書体では太字を押せない', await tb('bold').isDisabled());
  // コード画面は Esc で閉じる
  await p.click('#show'); await p.waitForTimeout(300); ok('コード画面', await p.locator('dialog[open]').count() === 1);
  await p.keyboard.press('Escape'); await p.waitForTimeout(600); ok('Escで閉じる', await p.locator('dialog[open]').count() === 0);
  // 明るさ
  const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const a = await bg(); await p.click('#theme'); await p.waitForTimeout(1200); const b = await bg(); ok('明るさの切り替え', a !== b);
  await p.reload(); await ready(); await p.waitForTimeout(500); ok('明るさの保存', (await bg()) === b, `${b} → ${await bg()}`);
  // 色のコード入力
  await tb('accent').click(); await p.waitForTimeout(300);
  await p.locator('.hex').first().fill('#ff0000'); await p.keyboard.press('Tab');
  ok('色コードの入力', (await code()).includes('#ff0000'));
  // 名前のないボタンや入力欄がないこと
  await p.keyboard.press('Escape');
  for (const id of ['heading', 'cards', 'table', 'clock']) for (const t of ['color', 'align', 'more']) {
    await p.click(`[data-id=${id}]`); await tb(t).click(); await p.waitForTimeout(200);
    ok(`吹き出しが画面内 ${id}/${t}`, await p.evaluate(() => { const r = document.querySelector('.pop:popover-open').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
    const bad = await p.evaluate(() => [...document.querySelectorAll('button,input,textarea,select')].filter((e) => e.offsetParent && !(e.ariaLabel || e.title || e.textContent.trim() || e.labels?.length || e.getAttribute('aria-labelledby'))).map((e) => e.outerHTML.slice(0, 90)));
    ok(`名前のない部品 ${id}/${t}`, !bad.length, bad[0]); await p.keyboard.press('Escape');
  }
  // すべての部品で、設定のボタンや入力欄がパネルの中に収まること（一覧は項目を開いた状態でも見る）
  await p.emulateMedia({ reducedMotion: 'reduce' });
  for (const w of [1440, 1100, 390]) {
    await p.setViewportSize({ width: w, height: 900 });
    for (const id of await p.evaluate(() => [...document.querySelectorAll('.mod')].map((b) => b.dataset.id))) {
      await p.evaluate((x) => document.querySelector(`[data-id=${x}]`).click(), id);
      await p.evaluate(() => document.querySelector('.item .tt')?.click()); await p.waitForTimeout(60);
      const out = await p.evaluate(() => { const r = document.querySelector('.panel').getBoundingClientRect().right; return [...document.querySelectorAll('#tools [data-k=more],#fields button,#fields input,#fields md-outlined-text-field')].filter((e) => e.getBoundingClientRect().right > r).length; });
      ok(`パネル内に収まる ${id} 幅${w}`, !out, `${out}個`);
    }
  }
  await p.setViewportSize({ width: 1440, height: 900 }); await p.emulateMedia({ reducedMotion: null });
  // タブの高さは、いちばん長いタブで測る
  await p.click('[data-id=tabs]'); await p.waitForTimeout(1200); const h1 = await p.locator('#hPc').getAttribute('data-v');
  await p.locator('.item .tt').nth(1).click(); await p.locator('.item.open md-outlined-text-field').nth(1).locator('textarea').fill('行\n'.repeat(12)); await p.waitForTimeout(1500);
  const h2 = await p.locator('#hPc').getAttribute('data-v'); ok('隠れたタブの高さ', parseInt(h2) > parseInt(h1) + 100, `${h1} → ${h2}`);
  // 効かない設定は出さない
  await p.click('[data-id=divider]'); ok('区切り線では書体を押せない', await tb('font').isDisabled());
  // 履歴から呼び戻す
  await p.click('[data-id=heading]'); await p.fill('#fields textarea', '一つ目'); await code(); await p.fill('#fields textarea', '二つ目'); await code();
  await p.click('#history'); await p.locator('.hs .go', { hasText: '一つ目' }).click(); await p.waitForTimeout(700); ok('履歴', (await code()).includes('一つ目'));
  // 読みにくい配色の知らせ
  await p.click('#page [data-v=dark]'); await p.click('[data-id=accordion]'); await p.waitForTimeout(300); await p.click('#low button'); ok('文字色の提案', (await code()).includes('color: #ffffff'));
  // 書体のサーバーに届かなくても起動する
  for (const [n, how] of [['遮断', (r) => r.abort()], ['無応答', () => {}]]) {
    const q = await browser.newPage(); await q.route(/fonts\.(gstatic|googleapis)\.com/, how);
    await q.goto(base, { waitUntil: 'commit' }); ok(`書体の${n}`, await q.waitForSelector('body.ready', { timeout: 9000 }).then(() => true, () => false)); q.close().catch(() => {});
  }
  // 各幅で画面が横にはみ出さないこと
  for (const w of [320, 360, 390, 768, 861, 1024, 1280, 1920]) {
    await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(700); // 移動の動きが終わるまで待つ
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(`幅${w}`, over <= 0, `${over}px`);
    const cut = await p.evaluate(() => { const r = document.querySelector('.stage').getBoundingClientRect(); return [...document.querySelectorAll('.stage button')].filter((e) => e.offsetParent && (e.getBoundingClientRect().right > r.right || e.getBoundingClientRect().left < r.left)).map((e) => e.id || e.ariaLabel); });
    ok(`操作ボタンが枠内 幅${w}`, !cut.length, cut.join());
  }
} catch (e) { ng.push('中断 ' + e.message.split('\n').slice(0, 4).join(' ')); }
await browser.close(); own?.server.close();
console.log(`${n}項目`, ng.length ? `NG ${ng.length}件\n${ng.join('\n')}` : 'すべてOK');
process.exitCode = ng.length ? 1 : 0;
