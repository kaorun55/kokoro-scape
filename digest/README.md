# ダイジェスト動画の再出力

[完成版](../docs/KokoroScape.mp4) は38秒、1600 × 900、30 fpsのMP4です。アプリの描画処理と保存済みの3シーンを使い、カメラを自動で動かします。質問画面は動画用に再構成し、生成待ち時間を省いています。

Macでアプリのビルド環境に加え、Python 3、NumPy、FFmpeg（libx264とAAC対応）が必要です。リポジトリ直下から実行してください。

```sh
npm ci
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install numpy
ffmpeg -version
npm run digest
```

一時フォルダに1,140枚のJPEGと音声を作り、エンコード成功後に `docs/KokoroScape.mp4` を上書きします。動画の再出力にCodexは使いません。

- [film.js](film.js) でカメラの経路、字幕、シーンの切り替えを調整します。
- [render.swift](render.swift) はWKWebViewで各フレームを描画します。
- [music.py](music.py) は背景音楽と効果音を合成します。
- [encode.sh](encode.sh) が各工程とFFmpegの実行をまとめています。
