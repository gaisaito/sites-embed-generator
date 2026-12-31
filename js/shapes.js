// Material 3 Expressive の図形を、極座標の式で近似する。
// 頂点の数がどれも同じなので、CSSだけで形から形へ滑らかに変形できる。
const cookie = (n, a, turn = 0) => (t) => 1 + a * Math.cos(n * (t + turn));
const SHAPES = {
  circle: () => 1,
  cookie4: cookie(4, 0.13, Math.PI / 4),
  cookie6: cookie(6, 0.075),
  cookie7: cookie(7, 0.065),
  cookie9: cookie(9, 0.05),
  cookie12: cookie(12, 0.038),
  clover: (t) => 0.72 + 0.28 * Math.sqrt(Math.abs(Math.sin(2 * t))),
  flower: (t) => 0.8 + 0.2 * Math.sqrt(Math.abs(Math.sin(4 * t))),
  sunny: cookie(8, 0.1),
  square: (t) => superellipse(t, 5),
  pill: (t) => { // 斜めのピル
    const u = t + Math.PI / 4;
    return 1 / Math.pow(Math.pow(Math.abs(Math.cos(u)), 2.6) + Math.pow(Math.abs(Math.sin(u)) / 0.68, 2.6), 1 / 2.6);
  },
  gem: cookie(5, 0.085),
};
function superellipse(t, n) {
  return 1 / Math.pow(Math.pow(Math.abs(Math.cos(t)), n) + Math.pow(Math.abs(Math.sin(t)), n), 1 / n);
}

function points(name, count) {
  const fn = SHAPES[name] ?? SHAPES.circle;
  const raw = Array.from({ length: count }, (_, i) => {
    const t = (i / count) * Math.PI * 2 - Math.PI / 2;
    const r = fn(t);
    return [r * Math.cos(t), r * Math.sin(t)];
  });
  const max = Math.max(...raw.flat().map(Math.abs));
  return raw.map(([x, y]) => [50 + (x / max) * 50, 50 + (y / max) * 50]);
}

export const shapeNames = Object.keys(SHAPES);
export const clip = (name, count = 72) =>
  `polygon(${points(name, count).map(([x, y]) => `${+x.toFixed(1)}% ${+y.toFixed(1)}%`).join(',')})`;
