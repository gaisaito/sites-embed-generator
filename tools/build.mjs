// 公式パッケージから、サイトで使う部品とデータを作るスクリプト。
// 実行：npm install → npm run build（公開済みのファイルを使うだけなら不要）
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const web = 'node_modules/@material/web/';

async function vendor() {
  await build({
    entryPoints: ['tools/vendor-entry.js'],
    bundle: true, minify: true, format: 'esm', target: 'es2022',
    legalComments: 'linked', outfile: 'js/vendor.js',
  });
}

// バネの運動方程式を解いて、CSSの linear() に変換する（質量1）
function spring(damping, stiffness) {
  const w = Math.sqrt(stiffness);
  const at = damping < 1
    ? (t) => {
        const wd = w * Math.sqrt(1 - damping ** 2);
        return 1 - Math.exp(-damping * w * t) * (Math.cos(wd * t) + (damping * w / wd) * Math.sin(wd * t));
      }
    : (t) => 1 - Math.exp(-w * t) * (1 + w * t);
  // 揺れが0.4%未満に収まる時刻を長さにする
  let end = 0;
  for (let t = 0; t < 3; t += 0.001) if (Math.abs(at(t) - 1) > 0.004) end = t;
  const steps = 28;
  const points = Array.from({ length: steps + 1 }, (_, i) =>
    i === steps ? 1 : +at((end * i) / steps).toFixed(3));
  return { easing: `linear(${points.join(',')})`, ms: Math.round(end * 1000) };
}

// androidx の ExpressiveMotionTokens.kt（VERSION 41.1.19）の値
const SPRINGS = {
  'fast-spatial': [0.6, 800],
  'default-spatial': [0.8, 380],
  'slow-spatial': [0.8, 200],
  'fast-effects': [1, 3800],
  'default-effects': [1, 1600],
  'slow-effects': [1, 800],
};

async function tokens() {
  const files = ['typography/md-typography-tokens', 'shape/md-shape-tokens', 'motion/md-motion-tokens-easing'];
  let css = '/* tools/build.mjs が @material/web の公式トークンから生成。手で編集しない */\n';
  for (const f of files) {
    css += (await readFile(`${web}labs/gb/styles/${f}.css`, 'utf8')).replace(/\/\*# sourceMapping.*?\*\//, '') + '\n';
  }
  css += ':root{\n';
  for (const [name, [d, s]] of Object.entries(SPRINGS)) {
    const v = spring(d, s);
    css += `  --spring-${name}:${v.easing};\n  --spring-${name}-ms:${v.ms}ms;\n`;
  }
  css += '}\n';
  await writeFile('css/tokens.css', css);
}

async function data() {
  const raw = await (await fetch('https://fonts.google.com/metadata/fonts')).text();
  const list = JSON.parse(raw.replace(/^\)\]\}'/, '')).familyMetadataList;
  const cat = { 'Sans Serif': 's', Serif: 'r', Display: 'd', Handwriting: 'h', Monospace: 'm' };
  // [書体名, 分類, 太さ, 日本語対応, 調整できる軸, 斜体の字形]
  const fonts = list
    .filter((f) => !f.family.startsWith('Material ') && !/Emoji|Barcode/.test(f.family))
    .filter((f) => f.subsets.includes('latin') || f.subsets.includes('japanese'))
    .sort((a, b) => a.popularity - b.popularity)
    .map((f) => {
      const weights = [...new Set(Object.keys(f.fonts).map((k) => parseInt(k)))].sort((a, b) => a - b);
      const axes = Object.fromEntries(f.axes.filter((a) => ['wdth', 'ROND', 'slnt'].includes(a.tag))
        .map((a) => [a.tag, [a.min, a.max, a.defaultValue]]));
      const row = [f.family, cat[f.category], weights, f.subsets.includes('japanese') ? 1 : 0];
      // 斜体用の字形が、すべての太さにそろっているか
      const ital = weights.every((w) => f.fonts[`${w}i`]);
      if (Object.keys(axes).length || ital) row.push(Object.keys(axes).length ? axes : 0);
      if (ital) row.push(1);
      return row;
    });
  await writeFile('data/fonts.json', JSON.stringify(fonts));

  console.log(`書体 ${fonts.length}`);
}

await Promise.all([vendor(), tokens(), data()]);
