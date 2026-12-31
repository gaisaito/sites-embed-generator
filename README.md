# Sites 埋め込みジェネレータ

Googleサイトの「埋め込みコード」に貼るHTMLを作るページです。

https://gaisaito.github.io/sites-embed-generator/

## 使い方

1. 左の一覧から部品を選ぶ
2. 右の「内容」「文字」「見た目」を変える
3. 「コピー」を押す
4. Googleサイトの編集画面で「挿入」→「埋め込む」→「埋め込みコード」に貼り付け、「次へ」→「挿入」
5. 枠の高さを、画面に表示された「枠の高さ」以上に広げて「公開」

コピーした部品は右上の「コピーの履歴」に50件まで残り、あとから開いて直せます。

設定と履歴はブラウザの中（localStorage）だけに保存されます。入力した内容が作者のサーバーに送られることはありません。書体の表示にはGoogle Fontsへの通信が発生します。書体選択画面では、見本を表示するため、入力中の言葉の先頭14文字までがGoogle Fontsへの要求に含まれます。

## 作れる部品（20種）

| 分類 | 部品 |
|---|---|
| 文字 | 見出し、文章（縦書き・ふりがな）、流れる文字、会話 |
| 案内 | ボタン、リンクカード、お知らせ、新着一覧 |
| 整理 | 折りたたみ、タブ、手順・年表、検索できる表 |
| 数値 | カウントダウン、時計、大きな数字、進み具合 |
| 素材 | 区切り線、QRコード、コード表示、見比べる写真 |

生成するHTMLには、デザインシステムもライブラリも入りません。書体の読み込み、`<style>`、中身、必要な部品だけ短い`<script>`という構成です。

## 技術と選定理由

| 技術 | 選んだ理由 |
|---|---|
| 素の HTML / CSS / JavaScript（ESモジュール） | フレームワークなしで足りる規模。公開したファイルがそのまま読めて直せる |
| Material 3 Expressive | Googleが公開している現行のデザインシステム。画面の色・角丸・文字・動きの基準に使う |
| @material/web 2.5.0 | Google公式のWeb部品。入力欄・スライダー・スイッチを自作せずに済み、キーボード操作と読み上げにも対応。保守は縮小中（READMEに maintenance mode と記載）なので、版を固定して同梱 |
| @material/material-color-utilities 0.4.0 | Google公式の配色計算。1つの種色から明暗両方の配色を作れる |
| AndroidXのバネの値 → CSS `linear()` | Expressiveの動きの数値はAndroid版の公式コードに公開されている。CSSに変換すれば、アニメーション用ライブラリが要らない |
| View Transitions API | 明暗の切り替えを、ブラウザの標準機能だけで画面全体の動きにできる |
| Google Sans Flex / Google Sans Code / Noto Sans JP | 画面の書体。Googleが公開しており、Google Sans Flexは太さ・幅・丸みを連続して変えられる。日本語はNoto Sans JPで補う |
| Material Symbols Rounded | Google公式のアイコン。使う分だけ読み込める |
| Google Fonts CSS API v2 | Googleサイトにない書体を`<link>`1行で使える。料金もAPIキーも不要 |
| 書体一覧の同梱（data/fonts.json） | Google Fontsの一覧は、別サイトのページからは直接読めない（CORS）ため |
| `<details>` `<progress>` など標準の要素 | 生成コードを短くするため。開閉や読み上げをブラウザに任せられる |
| sandbox付き`<iframe>`でのプレビュー | 実際に公開されているGoogleサイトの枠と同じ制限で表示し、貼ってから動かない事故を防ぐ |
| qrcode-generator 2.0.4 | QRの計算を自作せずに済み、小さい。結果はSVGとして埋め込むので、外部サービスに依存しない |
| localStorage | 途中の設定を残すため。サーバーもログインも不要 |
| esbuild 0.28.2 | 外部ライブラリを1ファイルにまとめるためだけに使用。CDNの障害や版の変化に影響されない |
| playwright-core 1.66.1 | 実際のChromeで描画と操作を点検するため。公開物には含まれない |
| GitHub Pages | リポジトリからそのまま公開でき、公開リポジトリなら無料 |

アイコンの形は、Material 3 Expressiveの図形を数式で近似したもので、公式の図形データそのものではありません。

## 手元で動かす

Node.jsが必要です。

```
npm install
node tools/serve.mjs
```

http://127.0.0.1:8765/ を開きます。`index.html`を直接開くと、ブラウザの制限で動きません。

| コマンド | 内容 |
|---|---|
| `npm run build` | ライブラリ、トークン、書体一覧を作り直す |
| `npm run check` | 全部品をPC幅とスマホ幅で描画して点検（Chromeが必要） |
| `npm run check:options` | 選択肢を総当たりし、危険な文字列や長い文字列も試す |
| `npm run check:ui` | 画面の操作を通しで試す |

## 構成

```
index.html        画面の骨組みとスケルトン
css/              tokens.css（公式トークン・自動生成）、app.css（画面）
js/app.js         画面全体の動き
js/embed.js       生成HTMLの組み立て
js/modules/       部品の定義。追加するときはここに足す
js/preview.js     プレビューと高さの測定
data/fonts.json   書体一覧
tools/            ビルドと点検
```

## ライセンス

同梱ライブラリのライセンスは [licenses/](licenses/README.md) にあります。このリポジトリ自体のライセンスは未設定です。

Google および Google サイトは Google LLC の商標です。このページはGoogleの公式サービスではありません。
