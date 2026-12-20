import { chromium } from 'playwright-core';

const HELP = `Usage: webshot [options] URL OUT.png
Take a screenshot with headless Chromium (Playwright). Does not touch the user's Chrome.

Options:
  --full                 capture the full page
  --width N --height N   viewport (default 1440x900)
  --mobile               390x844, deviceScaleFactor 3, isMobile/hasTouch
  --locale TAG           browser locale (default ja-JP, e.g. en-US)
  --timezone TZ          browser timezone (default Asia/Tokyo)
  --wait MS             wait after load (default 500)
  --selector CSS         wait until the element appears
  --storage FILE         load Playwright storageState JSON (logged-in state)
  --save-storage FILE    write storageState after the shot
  --login URL EMAIL PASSWORD
                         simple login: open URL, fill input[type=email]/[type=password], submit
  -h, --help             show this help
HTTPS errors are ignored.`;

const die = (m) => { console.error('webshot: ' + m); process.exit(1); };
const a = process.argv.slice(2);
const o = { wait: 500, width: 1440, height: 900, locale: 'ja-JP', timezone: 'Asia/Tokyo' };
const pos = [];
const num = (v, n) => { const x = Number(v); if (!Number.isFinite(x) || x < 0) die(`${n} needs a number`); return x; };
for (let i = 0; i < a.length; i++) {
  const k = a[i];
  const val = () => { if (i + 1 >= a.length) die(`${k} needs a value`); return a[++i]; };
  switch (k) {
    case '-h': case '--help': console.log(HELP); process.exit(0);
    case '--full': o.full = true; break;
    case '--mobile': o.mobile = true; break;
    case '--width': o.width = num(val(), k); break;
    case '--height': o.height = num(val(), k); break;
    case '--locale': o.locale = val(); break;
    case '--timezone': o.timezone = val(); break;
    case '--wait': o.wait = num(val(), k); break;
    case '--selector': o.selector = val(); break;
    case '--storage': o.storage = val(); break;
    case '--save-storage': o.save = val(); break;
    case '--login': o.login = [val(), val(), val()]; break;
    default:
      if (k.startsWith('--')) die(`unknown option ${k}`);
      pos.push(k);
  }
}
if (pos.length !== 2) { console.error(HELP); process.exit(2); }
const [url, out] = pos;

let browser;
try {
  browser = await chromium.launch({ headless: true });
  const ctxOpts = { ignoreHTTPSErrors: true, locale: o.locale, timezoneId: o.timezone, viewport: { width: o.width, height: o.height } };
  if (o.mobile) Object.assign(ctxOpts, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  if (o.storage) ctxOpts.storageState = o.storage;
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  if (o.login) {
    const [lu, email, pw] = o.login;
    await page.goto(lu, { waitUntil: 'load' });
    await page.waitForSelector('input[type=email]', { timeout: 15000 });
    // password field may be hidden behind a toggle ("Log in with a password")
    if (!(await page.locator('input[type=password]:visible').count())) {
      await page.locator('button, a, [role=button]').filter({ hasText: /password|パスワード/i }).first().click({ timeout: 5000 }).catch(() => {});
    }
    await page.fill('input[type=email]', email);
    await page.fill('input[type=password]', pw);
    await Promise.all([
      page.waitForURL((u) => u.href !== lu, { timeout: 15000 }).catch(() => {}),
      page.locator('input[type=password]').press('Enter'),
    ]);
    await page.waitForLoadState('networkidle').catch(() => {});
    if (page.url() === lu) die('login did not navigate away from ' + lu);
  }
  await page.goto(url, { waitUntil: 'load' });
  if (o.selector) await page.waitForSelector(o.selector, { timeout: 15000 });
  await page.waitForTimeout(o.wait);
  await page.screenshot({ path: out, fullPage: !!o.full });
  if (o.save) await ctx.storageState({ path: o.save });
  console.log(out);
} catch (e) {
  console.error('webshot: ' + e.message.split('\n')[0]);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
