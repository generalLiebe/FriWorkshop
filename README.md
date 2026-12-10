# FriWorkshop

ゼミの課題の作業リポジトリです．

| テーマ | 内容 | ページ |
|---|---|---|
| 0 | GitとGitHubの基本・演習（課題00〜09） | このページ（下記） |
| 1 | HTTPリクエストとレスポンスの基礎（課題10〜19） | [theme1/README.md](theme1/README.md) |
| 2 | HTML・CSSの基本とWebページ公開（課題20〜29） | [theme2/README.md](theme2/README.md)（公開ページ：https://generalliebe.github.io/FriWorkshop/ ） |
| 4 | API設計・実装の基礎（課題40〜49） | [theme4/README.md](theme4/README.md) |
| 5 | データベースとの連携（課題50〜59） | [theme5/README.md](theme5/README.md) |
| 6 | ユーザ認証とセッション管理（課題60〜69） | [theme6/README.md](theme6/README.md) |

以下はテーマ0「GitとGitHubの基本・演習」の各課題の作業内容と証跡（コマンドと実行結果）です．

| 課題 | 内容 | 状態 |
|---|---|---|
| 00 | Gitのインストールと初期設定 | ✅ |
| 01 | リポジトリの初期化と最初のコミット | ✅ |
| 02 | GitHubアカウント・2FA・SSHキー登録 | ✅ |
| 03 | ローカルとGitHubリポジトリの連携 | ✅ |
| 04 | ファイルの変更とpush/pull | ✅ |
| 05 | .gitignoreの作成 | ✅ |
| 06 | ブランチの作成と切り替え | ✅ |
| 07 | Pull Requestの作成 | ✅ |
| 08 | コミット履歴と差分の確認 | ✅ |
| 09 | コンフリクトの発生と解消 | ✅ |

---

## 00. Gitのインストールと初期設定

自分のMac（macOS）にはGitがインストール済みであった．`git config --global` で名前・メールアドレス・既定ブランチ名を設定した．`user.email` はGitHubの公開用アドレス（noreply）になっている．

```
$ git config --global user.name "generalLiebe"
$ git config --global user.email "130543432+generalLiebe@users.noreply.github.com"
$ git config --global init.defaultBranch main
$ git --version
git version 2.39.5 (Apple Git-154)
$ git config --global --list
user.name=generalLiebe
user.email=130543432+generalLiebe@users.noreply.github.com
core.editor=nano
credential.https://github.com.helper=
credential.https://github.com.helper=!/opt/homebrew/bin/gh auth git-credential
credential.https://gist.github.com.helper=
credential.https://gist.github.com.helper=!/opt/homebrew/bin/gh auth git-credential
init.defaultbranch=main
```

---

## 01. リポジトリの初期化と最初のコミット

`git init` でリポジトリを作り，`README.md` を作成して最初のコミットを行った．名前とメールアドレスはGitHubの公開用アドレス（noreply）を使用している．

```
$ git init -b main
Initialized empty Git repository in /sessions/rcw-01bhfdlqxcrz8fdbtclfq6zt/mnt/FriWorkshop/.git/
$ git config user.name generalLiebe
$ git config user.email 130543432+generalLiebe@users.noreply.github.com
$ echo "# FriWorkshop" > README.md
$ git add README.md
$ git commit -m "first commit: README.mdを追加"
[main (root-commit) 18a82f1] first commit: README.mdを追加
 1 file changed, 1 insertion(+)
 create mode 100644 README.md
$ git log --oneline
18a82f1 first commit: README.mdを追加
$ git rev-parse HEAD
18a82f122160443140e858603009802b8bc033e8
```

**最初のコミットID：** `18a82f122160443140e858603009802b8bc033e8`

---

## 02. GitHubアカウント・2段階認証・SSHキー登録

- GitHubアカウント `generalLiebe` で2段階認証（2FA）を有効化．
- 既存のEd25519鍵（`~/.ssh/id_ed25519`）の公開鍵（`id_ed25519.pub`）をGitHubの「Settings → SSH and GPG keys」に登録．秘密鍵の中身は公開していない．

![SSH鍵の登録画面](evidence/02_ssh_keys.png)

```
$ ssh -T git@github.com
Enter passphrase for key '/Users/sousuimoribe/.ssh/id_ed25519': 
Hi generalLiebe! You've successfully authenticated, but GitHub does not provide shell access.
```

---

## 03. ローカルリポジトリとGitHubリポジトリの連携

GitHubに空のリポジトリ `generalLiebe/FriWorkshop` を作成し，SSHのURLでリモート `origin` として登録した．

```
$ git remote add origin git@github.com:generalLiebe/FriWorkshop.git
$ git remote -v
origin	git@github.com:generalLiebe/FriWorkshop.git (fetch)
origin	git@github.com:generalLiebe/FriWorkshop.git (push)
$ git push -u origin main develop feature/english
```

---

## 04. ファイルの変更とpush/pull

1. ローカルで README.md などを編集し，`git add` → `git commit` → `git push` でGitHubに反映した（課題01〜09のコミット群）．
2. GitHub上でREADME.mdを直接編集し，末尾に1行を追加してコミットした（`dae865e Update README with note on GitHub editing`）．
3. ローカルで `git pull` してその変更を取り込んだ．

ローカルの `main` とリモートの `origin/main` の最新コミットが同じ `dae865e` であり，`git status` も `up to date with 'origin/main'` となっているため，両者が一致していることがわかる．

```
$ git pull
$ git log --oneline -5
dae865e Update README with note on GitHub editing
d55f350 docs: 課題01・05・06・08・09の証跡をREADMEにまとめる
105ac95 merge: feature/englishを取り込み、日英併記でコンフリクトを解消
43c128f feat: あいさつに「世界」を追加
732fea6 feat: あいさつを英語にする

$ git log --oneline -5 origin/main
dae865e Update README with note on GitHub editing
d55f350 docs: 課題01・05・06・08・09の証跡をREADMEにまとめる
105ac95 merge: feature/englishを取り込み、日英併記でコンフリクトを解消
43c128f feat: あいさつに「世界」を追加
732fea6 feat: あいさつを英語にする

$ git status
On branch main
Your branch is up to date with 'origin/main'.

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	evidence/

nothing added to commit but untracked files present (use "git add" to track)
```

---

## 05. .gitignoreファイルの作成

### .gitignoreの内容

```gitignore
# 依存パッケージ（npm install で再生成できる・容量が大きい）
node_modules/

# 環境変数・秘密情報（APIキーやパスワードが漏れる）
.env
.env.*
!.env.example

# macOSが自動生成するメタデータ（作業内容と無関係）
.DS_Store

# ログ・ビルド成果物（実行のたびに変わる／再生成できる）
*.log
dist/
```

### 無視する理由

| パターン | 理由 |
|---|---|
| `node_modules/` | `npm install` でいつでも再生成でき，容量も非常に大きいため． |
| `.env`（`.env.*`） | APIキーやパスワードなどの秘密情報が入るため．公開すると漏洩する．（ひな形の `.env.example` だけは共有する） |
| `.DS_Store` | macOSが自動生成するフォルダ表示用のメタデータで，作業内容と無関係なため． |
| `*.log`，`dist/` | 実行やビルドのたびに生成・変化するもので，ソースから再生成できるため． |

### 反映と確認

ダミーの `node_modules/`・`.env`・`.DS_Store` を置いた状態で確認した．`!!` は「無視されている」ことを示す．コミット後の `git status` はクリーンである．

```
$ git status --short --ignored
?? .gitignore
!! .DS_Store
!! .env
!! node_modules/
$ git add .gitignore
$ git commit -m "chore: .gitignoreを追加"
[main ce6cf89] chore: .gitignoreを追加
 1 file changed, 14 insertions(+)
 create mode 100644 .gitignore
$ git status
On branch main
nothing to commit, working tree clean
$ git check-ignore -v node_modules/dummy.js .env .DS_Store
.gitignore:2:node_modules/	node_modules/dummy.js
.gitignore:5:.env	.env
.gitignore:10:.DS_Store	.DS_Store
```

---

## 06. ブランチの作成と切り替え

`develop` ブランチを作成・切り替えし，自己紹介ページ `practice/profile.md` を追加してコミットした．`main` に戻ると `practice/` が存在しないことから，変更が `develop` ブランチだけにあることを確認できる．

```
$ git branch
* main
$ git switch -c develop
Switched to a new branch 'develop'
$ git add practice/profile.md
$ git commit -m "feat: 自己紹介ページ(practice/profile.md)を追加"
[develop feb1f50] feat: 自己紹介ページ(practice/profile.md)を追加
 1 file changed, 4 insertions(+)
 create mode 100644 practice/profile.md
$ git branch
* develop
  main
$ git switch main
Switched to branch 'main'
$ git branch
  develop
* main
$ ls practice
ls: cannot access 'practice': No such file or directory
$ git switch develop
Switched to branch 'develop'
$ git log --oneline --all --graph
* feb1f50 feat: 自己紹介ページ(practice/profile.md)を追加
* ce6cf89 chore: .gitignoreを追加
* 18a82f1 first commit: README.mdを追加
```

**変更内容：** `practice/profile.md`（GitHubユーザー名とワークショップの目標を書いた自己紹介ページ）を新規追加．このブランチは課題07でPRを通して `main` にマージする．

---

## 07. Pull Request（PR）の作成

`develop` ブランチ（課題06で `practice/profile.md` を追加したもの）から `main` へのPull Request [#1](https://github.com/generalLiebe/FriWorkshop/pull/1) を作成し，マージした．

**PRの説明欄**

- **何を変更したか：** 自己紹介ページ `practice/profile.md` を追加した（GitHubユーザー名とワークショップの目標）．
- **なぜ変更したか：** 作業用ブランチ（`develop`）で変更し，PRを通して `main` に取り込む流れを練習するため．

**PR作成画面**

![PR作成画面](evidence/07_pr.png)

**マージ完了画面**

![マージ完了画面](evidence/07_merged.png)

マージ後，ローカルで `git pull` して取り込んだ．

```
$ git log --oneline --graph -4
*   2672124 Merge pull request #1 from generalLiebe/develop
|\
| * feb1f50 feat: 自己紹介ページ(practice/profile.md)を追加
* | dae865e Update README with note on GitHub editing
* | d55f350 docs: 課題01・05・06・08・09の証跡をREADMEにまとめる
```

---

## 08. 過去のコミット履歴の確認と差分の確認

- `git log --oneline`：コミットを1行ずつ表示
- `git diff`：作業ツリーの未コミットの変更を表示
- `git diff <コミットA> <コミットB>`：2つのコミット間の差分を表示
- `git diff main develop --stat`：ブランチ間で変わったファイルの一覧

```
$ git log --oneline
105ac95 merge: feature/englishを取り込み、日英併記でコンフリクトを解消
43c128f feat: あいさつに「世界」を追加
732fea6 feat: あいさつを英語にする
48b84f9 feat: あいさつファイルを追加
ce6cf89 chore: .gitignoreを追加
18a82f1 first commit: README.mdを追加
$ git log --oneline --all --graph
*   105ac95 merge: feature/englishを取り込み、日英併記でコンフリクトを解消
|\  
| * 732fea6 feat: あいさつを英語にする
* | 43c128f feat: あいさつに「世界」を追加
|/  
* 48b84f9 feat: あいさつファイルを追加
| * feb1f50 feat: 自己紹介ページ(practice/profile.md)を追加
|/  
* ce6cf89 chore: .gitignoreを追加
* 18a82f1 first commit: README.mdを追加
$ git diff
diff --git a/practice/greeting.md b/practice/greeting.md
index 2837bf3..8b22570 100644
--- a/practice/greeting.md
+++ b/practice/greeting.md
@@ -1,3 +1,4 @@
 # あいさつ
 
 メッセージ: こんにちは、世界！ / Hello, world!
+練習用の追記です。
$ git diff --stat
 practice/greeting.md | 1 +
 1 file changed, 1 insertion(+)
$ git restore practice/greeting.md
$ git diff 48b84f9 105ac95
diff --git a/practice/greeting.md b/practice/greeting.md
index 4b49a80..2837bf3 100644
--- a/practice/greeting.md
+++ b/practice/greeting.md
@@ -1,3 +1,3 @@
 # あいさつ
 
-メッセージ: こんにちは
+メッセージ: こんにちは、世界！ / Hello, world!
$ git diff main develop --stat
 practice/greeting.md | 3 ---
 practice/profile.md  | 4 ++++
 2 files changed, 4 insertions(+), 3 deletions(-)
```

---

## 09. コンフリクトの発生と解消

### 手順

1. `main` に `practice/greeting.md`（`メッセージ: こんにちは`）を作成．
2. `feature/english` ブランチで同じ行を `Hello, world!` に変更してコミット．
3. `main` で同じ行を `こんにちは、世界！` に変更してコミット．
4. `main` に `feature/english` をマージ → コンフリクト発生．

```
$ git switch -c feature/english
Switched to a new branch 'feature/english'
$ sed -i 's/メッセージ: こんにちは/メッセージ: Hello, world!/' practice/greeting.md
$ git commit -am "feat: あいさつを英語にする"
[feature/english 732fea6] feat: あいさつを英語にする
 1 file changed, 1 insertion(+), 1 deletion(-)
$ git switch main
Switched to branch 'main'
$ sed -i 's/メッセージ: こんにちは/メッセージ: こんにちは、世界！/' practice/greeting.md
$ git commit -am "feat: あいさつに「世界」を追加"
[main 43c128f] feat: あいさつに「世界」を追加
 1 file changed, 1 insertion(+), 1 deletion(-)
$ git merge feature/english
Auto-merging practice/greeting.md
CONFLICT (content): Merge conflict in practice/greeting.md
Automatic merge failed; fix conflicts and then commit the result.
```

### コンフリクト発生時の `git status` とファイル内容

```
$ git status
On branch main
You have unmerged paths.
  (fix conflicts and run "git commit")
  (use "git merge --abort" to abort the merge)

Unmerged paths:
  (use "git add <file>..." to mark resolution)
	both modified:   practice/greeting.md

no changes added to commit (use "git add" and/or "git commit -a")
$ cat practice/greeting.md
# あいさつ

<<<<<<< HEAD
メッセージ: こんにちは、世界！
=======
メッセージ: Hello, world!
>>>>>>> feature/english
```

### コンフリクトマーカーの意味

| マーカー | 意味 |
|---|---|
| `<<<<<<< HEAD` | ここから下が現在のブランチ（`main`）側の内容 |
| `=======` | 2つの変更の区切り |
| `>>>>>>> feature/english` | ここより上が取り込もうとしたブランチ（`feature/english`）側の内容 |

### 解消

両方の意図を残すため，日本語と英語を併記する形に手作業で書き換え，マーカーをすべて削除してからコミットした．

```
$ cat practice/greeting.md
# あいさつ

メッセージ: こんにちは、世界！ / Hello, world!
$ git add practice/greeting.md
$ git commit -m "merge: feature/englishを取り込み、日英併記でコンフリクトを解消"
[main 105ac95] merge: feature/englishを取り込み、日英併記でコンフリクトを解消
$ git status
On branch main
nothing to commit, working tree clean
$ git log --graph --oneline
*   105ac95 merge: feature/englishを取り込み、日英併記でコンフリクトを解消
|\  
| * 732fea6 feat: あいさつを英語にする
* | 43c128f feat: あいさつに「世界」を追加
|/  
* 48b84f9 feat: あいさつファイルを追加
* ce6cf89 chore: .gitignoreを追加
* 18a82f1 first commit: README.mdを追加
```

> この行はGitHub上で直接編集しました（課題04）
