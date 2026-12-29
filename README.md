# YouTubeBridge

YouTubeの動画カードから、PersonalHub MediaPlayerで動画を開いたり、PersonalHubの「あとでみる」に登録したりするChrome拡張機能です。

## 対応環境
- Google Chrome（Manifest V3）
- YouTube（`https://www.youtube.com/*`）
- PersonalHub（`http://localhost:5000`）

## 機能
YouTubeのトップページや検索結果などの動画カードに次のボタンを追加します。
- **MediaPlayerで開く**: MediaPlayerで対象動画を新しいタブに開きます。
- **あとでみるに追加**: PersonalHubの `POST /api/watch-later` に動画ID、タイトル、チャンネル名、サムネイルURL、動画URL、追加日時を送信します。

動画IDの重複はPersonalHub API側で防止されます。API通信は拡張機能のService Worker経由で行います。

## インストール（開発者モード）
1. リポジトリをローカルにクローンします。
2. Chromeで `chrome://extensions` を開きます。
3. 「デベロッパー モード」を有効にします。
4. 「パッケージ化されていない拡張機能を読み込む」を選択します。
5. クローンしたフォルダーを選択し、YouTubeを再読み込みします。

## 開発メモ
- Manifest V3
- Content Scriptによるボタン追加
- Service Worker経由でPersonalHub APIと通信
- 外部ライブラリなし
