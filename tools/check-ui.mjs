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
  p.on('console', (m) => m.type() === 'error' && ng.push('コンソール ' + m.text()));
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

  // キーボード
  await p.focus('#tabs [data-t=main]'); await p.keyboard.press('ArrowRight');
  ok('矢印キーでタブ移動', await p.evaluate(() => document.activeElement.dataset.t === 'type'));
  await p.keyboard.press('Tab');
  ok('フォーカスの枠が見える', await p.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== 'none' || s.boxShadow !== 'none'; }));
  // 書体：検索して選ぶ
  await p.click('.pick'); await p.waitForTimeout(400); await p.keyboard.type('Yusei');
  await p.waitForTimeout(700); await p.locator('dialog button', { hasText: 'Yusei Magic' }).first().click(); await p.waitForTimeout(400);
  ok('書体の選択', (await code()).includes('"Yusei Magic"'));
  // コード画面は Esc で閉じる
  await p.click('#show'); await p.waitForTimeout(300); ok('コード画面', await p.locator('dialog[open]').count() === 1);
  await p.keyboard.press('Escape'); await p.waitForTimeout(600); ok('Escで閉じる', await p.locator('dialog[open]').count() === 0);
  // 明るさ
  const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const a = await bg(); await p.click('#theme'); await p.waitForTimeout(1200); const b = await bg(); ok('明るさの切り替え', a !== b);
  await p.reload(); await ready(); await p.waitForTimeout(500); ok('明るさの保存', (await bg()) === b, `${b} → ${await bg()}`);
  // 色のコード入力
  await p.click('[data-t=look]'); await p.waitForTimeout(300);
  await p.locator('.hex').first().fill('#ff0000'); await p.keyboard.press('Tab');
  ok('色コードの入力', (await code()).includes('#ff0000'));
  // 名前のないボタンや入力欄がないこと
  for (const id of ['heading', 'cards', 'table', 'clock']) for (const t of ['main', 'type', 'look']) {
    await p.click(`[data-id=${id}]`); await p.click(`[data-t=${t}]`); await p.waitForTimeout(150);
    const bad = await p.evaluate(() => [...document.querySelectorAll('button,input,textarea,select')].filter((e) => e.offsetParent && !(e.ariaLabel || e.title || e.textContent.trim() || e.labels?.length || e.getAttribute('aria-labelledby'))).map((e) => e.outerHTML.slice(0, 90)));
    ok(`名前のない部品 ${id}/${t}`, !bad.length, bad[0]);
  }
  // すべての部品で、設定のボタンや入力欄がパネルの中に収まること（一覧は項目を開いた状態でも見る）
  await p.emulateMedia({ reducedMotion: 'reduce' });
  for (const w of [1440, 1100, 390]) {
    await p.setViewportSize({ width: w, height: 900 });
    for (const id of await p.evaluate(() => [...document.querySelectorAll('.mod')].map((b) => b.dataset.id))) {
      await p.evaluate((x) => document.querySelector(`[data-id=${x}]`).click(), id);
      await p.evaluate(() => document.querySelector('.item .tt')?.click()); await p.waitForTimeout(60);
      const out = await p.evaluate(() => { const r = document.querySelector('.panel').getBoundingClientRect().right; return [...document.querySelectorAll('#fields button,#fields input,#fields md-outlined-text-field')].filter((e) => e.getBoundingClientRect().right > r).length; });
      ok(`パネル内に収まる ${id} 幅${w}`, !out, `${out}個`);
    }
  }
  await p.setViewportSize({ width: 1440, height: 900 }); await p.emulateMedia({ reducedMotion: null });
  // タブの高さは、いちばん長いタブで測る
  await p.click('[data-id=tabs]'); await p.waitForTimeout(1200); const h1 = await p.locator('#hPc').getAttribute('data-v');
  await p.locator('.item .tt').nth(1).click(); await p.locator('.item.open md-outlined-text-field').nth(1).locator('textarea').fill('行\n'.repeat(12)); await p.waitForTimeout(1500);
  const h2 = await p.locator('#hPc').getAttribute('data-v'); ok('隠れたタブの高さ', parseInt(h2) > parseInt(h1) + 100, `${h1} → ${h2}`);
  // 効かない設定は出さない
  await p.click('[data-id=divider]'); ok('区切り線に「文字」タブがない', await p.locator('[data-t=type]').isHidden());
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
  for (const w of [320, 390, 768, 861, 1024, 1280, 1920]) {
    await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(120);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(`幅${w}`, over <= 0, `${over}px`);
  }
} catch (e) { ng.push('中断 ' + e.message.split('\n').slice(0, 4).join(' ')); }
await browser.close(); own?.server.close();
console.log(`${n}項目`, ng.length ? `NG ${ng.length}件\n${ng.join('\n')}` : 'すべてOK');
process.exitCode = ng.length ? 1 : 0;
