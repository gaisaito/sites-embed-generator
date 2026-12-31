// .shots の画像を1枚の一覧にまとめる。実行：node tools/sheet.mjs 出力名 列数 画像名...
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
const [out, cols, ...names] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const im = await Promise.all(names.map(async (n) => `<figure><figcaption>${n}</figcaption><img src="data:image/png;base64,${(await readFile(`.shots/${n}.png`)).toString('base64')}"></figure>`));
await p.setContent(`<style>body{margin:12px;columns:${cols};column-gap:16px;font:13px sans-serif;background:#ccc}figure{margin:0 0 14px;break-inside:avoid;background:#fff}figcaption{background:#333;color:#fff;padding:2px 8px}img{max-width:100%;display:block}</style>${im.join('')}`);
await p.screenshot({ path: `.shots/${out}.png`, fullPage: true });
await b.close();
