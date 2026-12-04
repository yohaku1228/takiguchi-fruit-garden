# 管理ページ付き・Cloudflare版

写真・文章の入力 → GitHubへ保存 → Cloudflare Pagesが再デプロイ → 公開ページに反映。
見本の注文画面は送信されません。実注文・決済・FAX取込はWordPress側の機能であり、この更新機能には含みません。

## 初期設定（制作担当者が一度行う）
1. このソースを yohaku1228/takiguchi-fruit-garden のmainに保存する。
2. Cloudflare PagesでGitHubリポジトリを連携する。ビルド `npm run build`、出力 `dist`、Node 22以上。
3. Pages名は `takiguchi-fruit-garden` を候補にする。利用可否は作成時に確認。
4. CloudflareのSecretsに `ADMIN_PASSWORD`（ランダム16文字以上）、`SESSION_SECRET`（ランダム32文字以上）、`GITHUB_TOKEN` を設定する。
5. GitHubのfine-grained tokenはこのリポジトリだけを対象に、Contents read/writeを付ける。有効期限・定期更新を管理する。トークンをチャットやGitHubへ貼らない。
6. 任意変数 `GITHUB_REPO=yohaku1228/takiguchi-fruit-garden`、`GITHUB_BRANCH=main`。シークレット設定後に再デプロイ。
7. 管理ページは `https://公開ホスト/admin/`。パスワードでログイン。
8. 公開前に、ログイン・写真アップロード・文章保存・別端末反映・下書き非公開を実アカウントで確認する。

## 利用者の更新
- 「トップの文章・写真」からトップ写真・見出し・紹介文・季節のお知らせを変更。
- 「商品紹介・販売状況」から各果物の写真・名前・紹介文・時期・販売状況を変更。品種別の価格・規格・注文計算の編集は今回の対象外。
- 「お知らせを書く」から写真・タイトル・日付・本文を入力。「公開する」を外すと下書き。
- 最後に「保存して公開サイトに反映」。GitHubへ保存済みでも、デプロイ完了までは公開ページに反映されない。
- 写真はJPEG/PNG/WebP、5MB以下。個人情報や注文データは投稿しない。写真はリポジトリ履歴にも残る。
- 同時編集は競合を検出して保存を止め、入力を画面に残す。別画面で同じ内容を編集しない。

## 安全性と運用
管理ページとAPIはログイン必須。シークレットをブラウザーへ返さず、HTTPS/Secure/HttpOnly/SameSiteクッキーと同一Origin確認を使用。
パスワード・SESSION_SECRET変更でセッションを失効できる。Cloudflare側でもログインURLへのレート制限/WAF設定を推奨。
Pagesのプレビュー環境に書込トークンを設定しない（本番のみ）。共有端末ではログアウト。
下書きは公開ビルドに含めない。ただし公開GitHubリポジトリではソースの下書きが見えるため、機密の下書きを扱うならリポジトリを非公開にする。
無料枠を超えたビルド・ストレージ・実行回数の扱いはCloudflare/GitHubの契約条件に従う。

## 開発
`npm test` → `npm run build`。依存パッケージなし。ローカルAPI確認は `wrangler pages dev dist` と `.dev.vars` を使う。
ブログ側の構成を参考にした独立実装。元ブログやWordPressデータは変更しない。
