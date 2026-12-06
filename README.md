# YouTubeBridge

YouTubeの動画カードから、ローカルのPersonalHub MediaPlayerで動画を開くためのChrome拡張機能です。

## 対応環境

- Google Chrome
- YouTube（`https://www.youtube.com/*`）
- PersonalHub MediaPlayer（`http://localhost:5000`）

## 機能

YouTubeのトップページ、検索結果などに表示される動画カードへ「MediaPlayerで開く」ボタンを追加します。

ボタンを押すと、次の形式のURLへ移動します。

```text
http://localhost:5000/react/MediaPlayer/watch?v={video_id}&type=youtube
```

YouTubeの動的なコンテンツ追加やページ内遷移にも対応するため、DOMの変更を監視してボタンを追加します。

## インストール（開発者モード）

1. このリポジトリをローカルにクローンします。
2. Chromeで `chrome://extensions` を開きます。
3. 右上の「デベロッパー モード」を有効にします。
4. 「パッケージ化されていない拡張機能を読み込む」を選択します。
5. クローンしたリポジトリのフォルダーを選択します。
6. YouTubeを再読み込みします。

## 設定

現時点ではMediaPlayerの接続先を `http://localhost:5000` に固定しています。

## 開発メモ

- Manifest V3
- Content ScriptによるYouTube画面へのボタン追加
- 外部ライブラリ・追加権限なし
