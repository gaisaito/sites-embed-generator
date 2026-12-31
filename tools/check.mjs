// 全モジュールを、Googleサイトの埋め込み枠と同じ構造（二重iframe＋sandbox）で描画して点検するスクリプト。
// 実行：npm run check　画像は .shots/ に出る。Google Chrome が必要。
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { serve } from './serve.mjs';

const { server, base } = await serve();
await mkdir('.shots', { recursive: true });
const only = process.argv.slice(2);

// 公開中のGoogleサイトで確認した sandbox の値
const SANDBOX = 'allow-scripts allow-popups allow-forms allow-same-origin allow-popups-to-escape-sandbox allow-downloads allow-storage-access-by-user-activation';
const browser = await chromium.launch({ channel: 'chrome' });
const ng = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 } });
  const maker = await ctx.newPage();
  await maker.goto(base + 'blank');
  const made = await maker.evaluate(async (base) => {
    const e = await import(base + 'js/embed.js'); const { modules } = await import(base + 'js/modules/index.js');
    e.setFonts(await (await fetch(base + 'data/fonts.json')).json());
    return Object.keys(modules).map((id) => {
      const { html } = e.compose(id, e.defaultsOf(id));
      return { id, html, bytes: new TextEncoder().encode(html).length, lines: html.trim().split('\n').length };
    });
  }, base);
  const jobs = made.filter((m) => !only.length || only.includes(m.id)).flatMap((m) => [[m, 960], [m, 360]]);
  const run = async () => {
    for (let j; (j = jobs.shift());) {
      const [m, w] = j, page = await ctx.newPage(), say = (t) => ng.push(`${m.id} ${w}px: ${t}`);
      await page.setViewportSize({ width: w, height: 700 });
      page.on('console', (c) => c.type() === 'error' && say(c.text())); page.on('pageerror', (e) => say(e.message));
      page.on('response', (r) => r.status() >= 400 && say(`${r.status()} ${r.url().slice(0, 160)}`));
      await page.goto(base + 'blank');
      await page.evaluate((h) => { document.body.innerHTML = h; }, `<style>body{margin:0}</style><iframe id="o" scrolling="no" sandbox="${SANDBOX}" style="border:0;width:100%;height:700px"></iframe>`);
      await page.evaluate((html) => { const d = document.getElementById('o').contentDocument; d.write('<style>body,html,iframe{margin:0;height:100%;width:100%;overflow:hidden}</style><iframe id="u" frameborder="0" scrolling="yes"></iframe>'); d.close(); const u = d.getElementById('u').contentDocument; u.open(); u.write(html); u.close(); }, m.html);
      const frame = page.frames().at(-1);
      // 書体が届くまで（最大8秒）待つ
      await frame.waitForFunction(() => !document.querySelector('link') || [...document.fonts].some((f) => f.status === 'loaded'), null, { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(500);
      const r = await frame.evaluate(() => {
        const doc = document.scrollingElement, body = document.body;
        return { over: doc.scrollWidth - innerWidth, h: Math.ceil(body.getBoundingClientRect().height),
          font: !document.querySelector('link') || [...document.fonts].some((f) => f.status === 'loaded'),
          links: [...document.querySelectorAll('a[href]')].filter((a) => a.target !== '_blank').length };
      });
      if (r.over > 0) say(`横に${r.over}pxはみ出す`);
      if (!r.font) say('書体が読み込まれない');
      if (r.links) say('新しいタブで開かないリンクがある');
      await page.setViewportSize({ width: w, height: Math.min(1400, Math.max(60, r.h)) });
      await page.evaluate((h) => { document.getElementById('o').style.height = h + 'px'; }, Math.max(60, r.h));
      await page.waitForTimeout(250);
      await page.screenshot({ path: `.shots/${m.id}-${w}.png` });
      if (w === 960) console.log(`${m.id.padEnd(10)} ${String(m.lines).padStart(3)}行 ${(m.bytes / 1024).toFixed(1)}KB  高さ${r.h}px`);
      await page.close();
    }
  };
  await Promise.all(Array.from({ length: 8 }, run));
} finally { await browser.close(); server.close(); }
console.log(ng.length ? `\nNG ${ng.length}件\n${ng.join('\n')}` : '\nすべてOK');
process.exitCode = ng.length ? 1 : 0;
