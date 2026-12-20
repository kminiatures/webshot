# webshot

A tiny CLI that takes a screenshot of a web page with headless Chromium (via
[playwright-core](https://playwright.dev)). It uses its own browser instance and
never touches your everyday browser or its profile.

## Install

```sh
git clone https://github.com/kminiatures/webshot.git
cd webshot
npm install
npx playwright install chromium-headless-shell   # the build matching the pinned playwright-core
ln -s "$PWD/bin/webshot" ~/.local/bin/webshot    # any directory on your PATH
```

`bin/webshot` follows symlinks to find `webshot.mjs`, so it works from wherever you clone the repo. Requires Node.js 18+.

## Usage

```sh
webshot [options] URL OUT.png
```

## Options

| Option | Description |
| --- | --- |
| `--full` | Capture the full page |
| `--width N --height N` | Viewport size (default 1440x900) |
| `--mobile` | 390x844, deviceScaleFactor 3, isMobile/hasTouch |
| `--locale TAG` | Browser locale (default `ja-JP`, e.g. `en-US`) |
| `--timezone TZ` | Browser timezone (default `Asia/Tokyo`) |
| `--wait MS` | Wait after load (default 500) |
| `--selector CSS` | Wait until the element appears |
| `--storage FILE` | Load a Playwright storageState JSON (logged-in state) |
| `--save-storage FILE` | Write storageState after the shot |
| `--login URL EMAIL PASSWORD` | Simple login: open URL, fill `input[type=email]` / `input[type=password]`, submit |
| `-h`, `--help` | Show help |

### Login behavior

`--login` is generic and not tied to any app. It opens the URL and waits for an
email field. If no password field is visible, it looks for a button or link whose
text contains "password" (or "パスワード") and clicks it, which reveals the
password field on pages that hide it behind a toggle. It then fills both fields
and presses Enter, and fails if the page did not navigate away from the login URL.

## Examples

```sh
# Plain screenshot
webshot https://example.com/ /tmp/example.png

# Mobile viewport
webshot --mobile https://example.com/ /tmp/mobile.png

# Full page, English locale
webshot --full --locale en-US --timezone America/New_York https://example.com/ /tmp/full.png

# Log in once and save the session, then reuse it
webshot --login https://app.test/login me@example.com 'secret' \
        --save-storage /tmp/state.json https://app.test/ /tmp/home.png
webshot --storage /tmp/state.json https://app.test/settings /tmp/settings.png
```

## Notes

- HTTPS certificate errors are ignored, so self-signed certificates on local development servers work.
- Passwords on the command line are visible in the process list; use only for throwaway or development accounts.
- Your own browser, profile and cookies are never used.

## 日本語

headless Chromium でウェブページのスクリーンショットを撮る小さな CLI です。普段使いのブラウザには触れません。
インストールは上記のとおり（`git clone` → `npm install` → `npx playwright install chromium-headless-shell` → `bin/webshot` を PATH に symlink）。
既定のロケールは `ja-JP`、タイムゾーンは `Asia/Tokyo` で、`--locale` / `--timezone` で変えられます。
証明書エラーは無視するので、ローカル開発の自己署名証明書でも撮れます。
`--login` はパスワード欄が見えないとき、「password」「パスワード」を含むボタンやリンクを探して押します。
