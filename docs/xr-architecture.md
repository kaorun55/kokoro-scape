# Quest・Apple Vision Proへの拡張案

**ステータス　設計案（未実装）**

KokoroScapeで生成した世界をMeta QuestとApple Vision Proの両方で体験するための案です。まずは同じネットワークにあるMacとヘッドセット1台で、質問への回答から3D空間に入るまでを検証します。

## 現在のMac版

[Generator.swift](../src/mac/Generator.swift) が生成ごとに `codex app-server` を子プロセスとして起動し、標準入出力でJSON-RPCをやり取りします。生成結果を [world.js](../src/web/world.js) がThree.jsで描画します。現在のアプリにネットワークの待ち受け機能はありません。

## 提案する構成

ヘッドセットで質問への回答と3D描画を行い、Macで生成処理を引き受けます。端末に渡すのはシーンのJSONです。頭の動きに合わせた視点変更や宝石の取得判定は端末内で完結します。

```mermaid
flowchart LR
    Q[Meta Quest] <-->|HTTPS| API
    V[Apple Vision Pro] <-->|HTTPS| API
    subgraph Mac
        API[生成用の中継サーバー] <-->|標準入出力| C[Codex App Server]
    end
    C <-->|生成リクエストと応答| M[GPT-6.3 Astra]
```

| 対象 | 最初に試す技術 | 担当する処理 |
| --- | --- | --- |
| Meta Quest | [WebXR](https://developers.meta.com/vr/documentation/web/webxr-overview/) とThree.js。ネイティブ化する場合はUnityと[OpenXR](https://developers.meta.com/vr/documentation/native/android/mobile-openxr/)も候補 | 既存の描画処理を再利用し、両眼描画とコントローラー移動に対応 |
| Apple Vision Pro | SwiftUI、[RealityKitとImmersiveSpace](https://developer.apple.com/documentation/visionOS/adding-3d-content-to-your-app) | JSONからEntityを組み立て、視線や手の操作に対応 |
| Mac | Swiftと[Codex App Server](https://developers.openai.com/codex/app-server/) | 端末の認証、生成指示の作成、生成結果の検証と返却 |

ヘッドセット単体でのApp Server起動は未検証です。Mac上のCLIにはWebSocket接続もありますが、既存の標準入出力方式を維持すれば、端末にApp Serverの汎用操作を公開せずに済みます。

## 生成から表示まで

1. Macで一時的なペアリングコードを表示し、ヘッドセットに短時間だけ有効なアクセス権を付与します。Macと端末の間は証明書を検証できるHTTPSを使います。
2. ヘッドセットから選択肢のIDまたは自由入力を送ります。Macは[質問の定義](../src/web/guide.js)をもとに生成指示を作り、ジョブIDを返します。
3. 生成中は端末に今の世界を表示したまま、ジョブIDで進捗を確認します。キャンセルとタイムアウトを扱い、同時生成数に上限を設けます。
4. Macで色、形状、部品数、座標、サイズの範囲を検証し、要求元の端末にだけシーンJSONを返します。Codexの認証情報はMacに置きます。
5. ヘッドセットがシーンを読み込み、切り替えます。読み込み後はMacとの接続が切れても、再生成するまで探索を続けられる設計にします。

### 中継APIの候補

| 操作 | 目的 |
| --- | --- |
| `POST /v1/generations` | 生成を依頼し、ジョブIDを受け取る |
| `GET /v1/generations/{id}` | 処理状態、完了時のシーン、失敗時のメッセージを取得 |
| `DELETE /v1/generations/{id}` | 自分が開始した生成を中止 |

中継サーバーで受け付けるのは空間生成に必要な操作に限定します。任意のJSON-RPC、コマンド、ファイルパス、モデルの設定は端末から受け取りません。

## 共通シーンの検証

最初は生成処理を使わず、動画と同じ[灯りの繭](../scenes/cocoon.json)、[天環の水庭](../scenes/rings.json)、[鍵穴のきのこ森](../scenes/mushrooms.json)を各端末で読み込みます。

- **座標と大きさ**　右手系、Y軸が上、正面が−Z、1単位を1メートルとして扱う案です。各部品の位置は中心点、寸法は全幅・全高・奥行き、回転はY軸まわりの度数です。目の高さは端末のトラッキングに合わせます。
- **見た目**　地面、山、空、樹木、湖の桟橋などは描画側が補っています。同じJSONで配置が一致するように、生成規則と乱数シードを共通化します。水面反射と発光表現は実機の描画負荷に応じて簡略化します。
- **体験**　宝石の配置と取得判定は現在Mac側の描画コードにあります。各端末で同じ5個を集められることを検証します。移動にはテレポートや段階的な方向転換を用意し、飛行は利用者が選べるようにします。

## 実装の順序

1. シーン形式にバージョンを付け、座標変換とサンプルの読み込みをテストする。
2. Macの生成処理を画面から分離して、認証付きの中継APIを追加する。
3. QuestのWebXR版で生成、キャンセル、再接続、移動を実機確認する。
4. Apple Vision Proに同じシーンを読み込み、大きさや配置、操作を比較する。

将来はMacの代わりにクラウドで生成を引き受ける構成も検討できます。複数人で同じ空間に入る場合は、生成済みJSONの共有に加え、位置や宝石の取得状態を同期する仕組みが必要です。
