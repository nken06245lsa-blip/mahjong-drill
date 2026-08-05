# 同梱物のライセンス

## 麻雀計算ライブラリ

`js/vendor/majiang-core.js`

@kobalab/majiang-core v1.4.1
Copyright (c) 2021 Satoshi Kobayashi
MIT License — 全文は `js/vendor/LICENSE-majiang-core.txt`
https://github.com/kobalab/majiang-core

必要なモジュール（rule / shoupai / shan / xiangting / hule）のみを1ファイルの
ES モジュールにまとめたもの。各モジュールのソースは無改変で、ブラウザから
読み込めるようにするための小さな CommonJS シムのみを追加している。

## 牌画

`tiles/*.svg`

riichi-mahjong-tiles by FluffyStuff
CC0 1.0 Universal（パブリックドメイン）
https://github.com/FluffyStuff/riichi-mahjong-tiles
https://creativecommons.org/publicdomain/zero/1.0/

Regular セットの SVG から Inkscape 由来のメタデータを除去して同梱。

例外: `tiles/z5.svg`（白）は元素材が絵柄を持たない無地の牌で、クイズ内で
他の牌と区別できないため、本プロジェクトで枠を描いたものに差し替えている
（この1ファイルのみ本プロジェクトの著作物）。

## アイコン

`icon-180.png` / `icon-192.png` / `icon-512.png` は本プロジェクトで生成。
