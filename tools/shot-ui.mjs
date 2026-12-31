// 画面をいろいろな幅・明るさで撮影するスクリプト。実行：node tools/shot-ui.mjs [URL]
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import { mkdir } from 'node:fs/promises';
await mkdir('.shots', { recursive: true });
const own = process.argv[2] ? null : await serve();
const base = process.argv[2] ?? own.base;
const b = await chromium.launch({ channel: 'chrome' });
const log = [];
const open = async (name, o) => { const c = await b.newContext(o); const p = await c.newPage(); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.push(name + ' ' + m.text())); p.on('pageerror', (e) => log.push(name + ' ' + e.stack)); return p; };
await Promise.all([
  (async () => { const p = await open('pc', { viewport: { width: 1440, height: 900 }, colorScheme: 'light' }); await p.goto(base, { waitUntil: 'commit' }); await p.waitForSelector('#boot .sk-list p'); await p.screenshot({ path: '.shots/ui-boot.png' }).catch(() => {}); await p.waitForSelector('body.ready', { timeout: 20000 }); await p.waitForTimeout(2600); await p.screenshot({ path: '.shots/ui-pc.png' });
    for (const t of ['style', 'color', 'align', 'more']) { await p.click(`#tools [data-k=${t}]`); await p.waitForTimeout(900); await p.screenshot({ path: `.shots/ui-${t}.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
    await p.click('[data-id=cards]'); await p.waitForTimeout(2200); await p.click('.item .tt'); await p.waitForTimeout(1200); await p.screenshot({ path: '.shots/ui-cards.png' }); await p.click('#copy'); await p.waitForTimeout(700); await p.screenshot({ path: '.shots/ui-copy.png' }); await p.click('#snack button'); await p.waitForTimeout(1200); await p.screenshot({ path: '.shots/ui-howto.png' }); await p.keyboard.press('Escape'); await p.waitForTimeout(500); await p.click('[data-id=news]'); await p.click('#page [data-v=dark]'); await p.waitForTimeout(1500); await p.screenshot({ path: '.shots/ui-low.png' }); await p.click('#history'); await p.waitForTimeout(1200); await p.screenshot({ path: '.shots/ui-history.png' }); })(),
  (async () => { const p = await open('dark', { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }); await p.goto(base); await p.waitForSelector('body.ready'); await p.waitForTimeout(1500); await p.click('#tools [data-k=font]'); await p.waitForTimeout(2500); await p.screenshot({ path: '.shots/ui-fonts.png' }); await p.keyboard.press('Escape'); await p.waitForTimeout(600); await p.click('[data-id=notice]'); await p.waitForTimeout(2000); await p.screenshot({ path: '.shots/ui-dark.png' }); await p.click('#show'); await p.waitForTimeout(800); await p.screenshot({ path: '.shots/ui-code.png' }); })(),
  (async () => { const p = await open('sp', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await p.goto(base); await p.waitForSelector('body.ready'); await p.waitForTimeout(2400); await p.screenshot({ path: '.shots/ui-sp.png' }); await p.click('#tools [data-k=more]'); await p.waitForTimeout(800); await p.screenshot({ path: '.shots/ui-sp-more.png' }); await p.keyboard.press('Escape'); await p.waitForTimeout(400); await p.click('[data-to=list]'); await p.waitForTimeout(500); await p.screenshot({ path: '.shots/ui-sp-list.png' }); })(),
  (async () => { const p = await open('tab', { viewport: { width: 1024, height: 768 } }); await p.goto(base); await p.waitForSelector('body.ready'); await p.waitForTimeout(2200); await p.screenshot({ path: '.shots/ui-tab.png' }); })(),
]).catch((e) => log.push(e.message));
await b.close(); own?.server.close();
console.log(log.join('\n') || 'エラーなし');
