// 画面の明るさの切り替え。配色そのものは css/app.css の先頭にまとめてある
export function applyTheme(dark, save) {
  document.documentElement.dataset.dark = dark ? '1' : '';
  document.querySelector('meta[name=theme-color]').content = dark ? '#202b3c' : '#b9bec9';
  // 自分で切り替えたときだけ覚える。それまではOSの設定に従う
  if (save) try { localStorage.setItem('sites-embed:theme', JSON.stringify({ dark })); } catch { /* 保存できない環境では何もしない */ }
}
