<img align="right" src="assets/AppIcon.png" width="110" alt="KokoroScape" />

# KokoroScape

「ちょっと疲れた」「ほっとしたい」「ぼーっと眺めたい」。そんな気分を選ぶと、歩いたり、空を飛んだりできる小さな3Dの世界が生まれます。日本語で使えるmacOS向けのデモアプリです。

[![桜に囲まれた灯りの繭、空に輪が浮かぶ天環の水庭、宝探しができる鍵穴のきのこ森](docs/preview.jpg)](https://github.com/kaorun55/kokoro-scape/raw/refs/heads/main/docs/KokoroScape.mp4)

**[38秒のデモ動画を見る・ダウンロードする](https://github.com/kaorun55/kokoro-scape/raw/refs/heads/main/docs/KokoroScape.mp4)**　·　[ビルドと起動](#ビルドと起動)　·　[新しい世界を作る](#新しい世界を作る)

**同梱の6シーンは、ビルド後にオフラインで遊べます。** 新しい空間を生成するときだけ、Codexのログインとモデルへのアクセスが必要です。

## ビルドと起動

Macに [Node.js](https://nodejs.org/) 22以上とnpm、XcodeまたはCommand Line Toolsを用意してください。Swiftコンパイラがない場合はターミナルで `xcode-select --install` を実行し、インストールが終わってから進めます。

```sh
git clone https://github.com/kaorun55/kokoro-scape.git
cd kokoro-scape
npm ci
npm run build
npm start
```

ビルドするとフォルダ直下に `KokoroScape.app` ができます。次回からはFinderで開けます。アプリは手元のMacでアドホック署名します。公証済みのバイナリは配布していません。

### まずは動画の世界に入ってみる

起動したら左上の **「夕凪の鳥居」** をクリックして、空間名を選んでください。質問への回答や生成ボタンの操作は不要です。

| 空間 | 試してみること |
| --- | --- |
| 灯りの繭 | 桜のあいだを抜けて、暖かな明かりに近づく |
| 天環の水庭 | Eで上昇し、Wで空中に浮かぶ輪をくぐる |
| 鍵穴のきのこ森 | 水色に光る宝石に近づいて5個集める。同じ空間を選び直すと再挑戦できる |

ほかに「夕凪の鳥居」「蒼月の星見台」「蛍の桜庭園」もあります。

| 操作 | できること |
| --- | --- |
| ドラッグ | 周囲を見回す |
| W / A / S / D | 前 / 左 / 後ろ / 右に移動 |
| Q / E | 下降 / 上昇 |
| R | 初期位置に戻る |
| H | 操作パネルを隠す・再表示する |
| Esc | テキスト入力を抜ける、質問パネルを閉じる |

## 新しい世界を作る

1. [Codex CLI](https://developers.openai.com/codex/cli/) をインストールします。`codex login` でログインし、`codex login status` で確認してください。生成にはインターネット接続と `gpt-6.3-astra` を利用できるアカウントが必要です。**生成はCodexの利用枠を消費します。**
2. 起動時の質問パネルか、画面下の **「気分からつくる」** を開きます。今の気分、なりたい気分、過ごし方を選びます。迷ったら「おまかせ」で進めます。
3. 確認画面で回答を選び直すか、**「この内容で生成」** を押します。生成中も今の景色を見回せます。完了すると新しい空間に切り替わります。

**「自分で書く」** からは、例えば「青い月の下、紫色の水晶に囲まれた浮遊する天文台」と入力できます。同じ回答や文章でも毎回異なる景色になります。

### データの扱いと仕組み

- 質問モードでは[選択肢の定義](src/web/guide.js)を使って、気分のラベルを光、色、配置などの指示に変換します。自由入力では入力した文章を送信します。機密情報や個人情報は入力しないでください。
- [Swift側](src/mac/Generator.swift)でローカルの [Codex App Server](https://developers.openai.com/codex/app-server/) を起動し、標準入出力で通信します。読み取り専用の一時スレッドに生成を依頼し、返ってきたJSONを[Three.jsで描画](src/web/world.js)します。モデルが生成したコードを実行する仕組みはありません。
- 生成された空間のデータは、Mac上のWKWebViewのローカルストレージに直近20件まで保存します。左上のメニューから開き直せます。

### 困ったときは

| 症状 | 確認すること |
| --- | --- |
| Codex CLI が見つからない | ターミナルで `command -v codex` を実行します。パスが表示されるのにFinderから検出できない場合は、下の起動方法を試してください。 |
| 生成エラーやタイムアウト | `codex login status`、モデルの利用可否、通信状態を確認してください。150秒で生成を打ち切ります。サンプルは引き続き使えます。 |
| WASDで動かない | Escで入力欄から離れ、景色をクリックします。迷ったらRで戻れます。 |
| 変更が反映されない | アプリを終了してから `npm run build` と `npm start` を実行します。 |

CLIの場所を指定する場合は、アプリを終了し、リポジトリ直下で実行してください。

```sh
KOKOROSCAPE_CODEX="$(command -v codex)" ./KokoroScape.app/Contents/MacOS/KokoroScape
```

## 開発と制限

- `npm test` で質問の組み合わせ全125通りと、[同梱JSON](scenes/)の形式を確認できます。テストはCodexを呼び出しません。
- [アプリ本体](src/mac/)はSwift・AppKit、[画面と描画](src/web/)はWKWebView・Three.jsで実装しています。動画の再出力は[動画制作手順](digest/README.md)を参照してください。
- 動作確認環境はApple Silicon、macOS 27.2、Swift 6.4.2、Node.js 22.23.4、Codex CLI 0.172.0です。
- 現在はmacOS専用です。QuestやWebXRには対応していません。移動は自由飛行で、壁との衝突判定はありません。地形は陸地と湖の2種類です。宝探しのルールと宝石の配置はアプリ側で固定しています。

## Quest・Apple Vision Proへの拡張案

[XR版の構成案](docs/xr-architecture.md) に、Macで空間を生成し、各ヘッドセットで描画する仕組みと検証手順をまとめました。現在は設計段階です。

## ライセンス

[MIT](LICENSE) · Three.jsの[MITライセンス](https://github.com/mrdoob/three.js/blob/r180/LICENSE)はビルド時にアプリにも同梱します。
