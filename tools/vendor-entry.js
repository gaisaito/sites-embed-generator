// 外部ライブラリを1ファイルにまとめるための入口。
// Material Web：Google公式のWebコンポーネント
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/select/outlined-select.js';
import '@material/web/select/select-option.js';
import '@material/web/slider/slider.js';
import '@material/web/switch/switch.js';
import '@material/web/ripple/ripple.js';
import '@material/web/focus/md-focus-ring.js';
// QRコードの計算
export { default as qrcode } from 'qrcode-generator';
