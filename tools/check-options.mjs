// 全モジュールの全選択肢を1つずつ変えて、エラー・はみ出し・危険な入力の混入がないか点検するスクリプト。
// 実行：node tools/check-options.mjs
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
const { server, base } = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
const ng = [];
let count = 0;
try {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 700 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ contentType: 'text/css', body: '' })); // 書体は check.mjs で見る
  const maker = await ctx.newPage();
  await maker.goto(base + 'blank');
  const jobs = await maker.evaluate(async (base) => {
    const e = await import(base + 'js/embed.js'), { modules } = await import(base + 'js/modules/index.js');
    e.setFonts(await (await fetch(base + 'data/fonts.json')).json());
    const out = [], bad = `"><img src=x onerror="window.HIT=1">'</script><script>window.HIT=1</script>\${window.HIT=1}`;
    const common = { align: ['center', 'right'], valign: ['center', 'end'], enter: ['fade', 'rise', 'zoom'], bg: ['#222222'], pad: [0, 80], radius: [0, 48], font: ['Google Sans Flex', 'Dela Gothic One', 'Lobster'] };
    for (const id in modules) {
      const add = (name, change) => { const c = e.defaultsOf(id); change(c); out.push({ name: `${id} ${name}`, html: e.compose(id, c).html }); };
      for (const [k, vs] of Object.entries(common)) for (const v of vs) add(`${k}=${v}`, (c) => { c[k] = v; });
      for (const font of ['Zen Kaku Gothic New', 'Roboto']) add('斜体と下線 ' + font, (c) => Object.assign(c, { font, italic: true, underline: true }));
      add('軸', (c) => Object.assign(c, { font: 'Google Sans Flex', wdth: 130, ROND: 100, slnt: -8, weight: 900 }));
      for (const f of modules[id].fields) {
        const vals = f.options ? f.options.map((o) => o[0]) : f.type === 'switch' ? [true, false] : f.type === 'range' ? [f.min, f.max] : ['text', 'area', 'url', 'datetime'].includes(f.type) ? ['', bad, 'あ'.repeat(120), 'W'.repeat(120)] : [];
        for (const v of vals) add(`${f.key}=${String(v).slice(0, 12)}`, (c) => { c[f.key] = v; });
        if (f.type === 'list') {
          add('1件', (c) => { c[f.key].length = 1; }); add('8件', (c) => { c[f.key] = Array.from({ length: 8 }, f.make); });
          for (const x of f.fields) for (const v of x.options ? x.options.map((o) => o[0]) : x.type === 'range' ? [x.min, x.max] : ['', bad, 'あ'.repeat(120), 'javascript:window.HIT=1']) add(`${x.key}=${String(v).slice(0, 12)}`, (c) => { c[f.key][0][x.key] = v; });
        }
      }
    }
    return out;
  }, base);
  count = jobs.length;
  await Promise.all(Array.from({ length: 8 }, async () => {
    const p = await ctx.newPage(); let name = '';
    p.on('pageerror', (e) => ng.push(`${name}: ${e.message}`));
    await p.goto(base + 'blank');
    for (let j; (j = jobs.shift());) {
      name = j.name;
      await p.goto(base + 'blank'); // 毎回まっさらなページで調べる
      await p.setContent(j.html, { waitUntil: 'domcontentloaded' });
      const r = await p.evaluate(() => { const o = { over: document.scrollingElement.scrollWidth - innerWidth, hit: window.HIT, js: [...document.links].some((a) => a.protocol === 'javascript:'), h: document.body.getBoundingClientRect().height, bad: /undefined|NaN|\[object/.test(document.documentElement.outerHTML) }; delete window.HIT; return o; });
      if (r.over > 0) ng.push(`${name}: 横に${r.over}pxはみ出す`);
      if (r.hit || r.js) ng.push(`${name}: 入力がコードとして実行される`);
      if (r.bad) ng.push(`${name}: undefined などが混ざる`);
      if (r.h < 1 && name !== 'marquee text=') ng.push(`${name}: 高さがない`);
    }
  }));
} finally { await browser.close(); server.close(); }
console.log(`${count}通り`, ng.length ? `NG ${ng.length}件\n${ng.join('\n')}` : 'すべてOK');
process.exitCode = ng.length ? 1 : 0;
