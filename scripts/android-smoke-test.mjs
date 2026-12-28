/**
 * Opens the app on a running emulator, goes through it as a new user would, and fails when the
 * page reports an error or a phone feature does not answer. Run by .github/workflows/android.yml:
 *   node scripts/android-smoke-test.mjs <folder with the debug APK> <folder for pictures>
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { _android } from 'playwright';

const PACKAGE = 'dev.pages.muneccime';
const [appFolder, outFolder] = process.argv.slice(2);
fs.mkdirSync(outFolder, { recursive: true });

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 60_000 });
const shell = (command) => adb('shell', command).trim();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let step = 0;
const picture = (name) => {
  const file = path.join(outFolder, `${String(++step).padStart(2, '0')}-${name}.png`);
  fs.writeFileSync(file, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64 * 1024 * 1024, timeout: 60_000 }));
};
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${detail}`);
  if (!ok) failures.push(name);
};
const focusedWindow = () => shell('dumpsys window | grep mCurrentFocus') || '';
async function until(test, ms = 30_000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(500)) {
    if (await test()) return true;
  }
  return false;
}

const apk = fs.readdirSync(appFolder, { recursive: true }).find((f) => String(f).endsWith('.apk'));
adb('install', '-r', '-g', path.join(appFolder, String(apk)));
// On a slow emulator other apps stop answering, and Android's window about them would take the back button.
shell('settings put global hide_error_dialogs 1');
shell('am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS');
adb('logcat', '-c');
shell(`am start -W -n ${PACKAGE}/.MainActivity`);

try {
  const [device] = await _android.devices();
  const page = await (await device.webView({ pkg: PACKAGE })).page();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.setDefaultTimeout(60_000);
  console.log('WebView:', await page.evaluate(() => navigator.userAgent));
  check('runs as the app', await page.evaluate(() => window.Capacitor.isNativePlatform()));

  await page.locator('#ritual-name').waitFor();
  picture('form');
  check('offers no install button', (await page.getByText('Telefona Kur').count()) === 0);
  await page.locator('#ritual-name').fill('Deniz');
  await page.locator('#ritual-surname').fill('Kaya');
  await page.locator('#ritual-city').fill('Ankara');
  await page.locator('#ritual-district').fill('Çankaya');
  await page.locator('#ritual-date').fill('1994-06-12');
  await page.locator('#ritual-time').fill('08:45');
  await page.locator('form button[type=submit]').click();
  const nav = page.locator('nav[aria-label="Alt menü"]');
  await nav.waitFor();
  await sleep(9000);
  picture('today');

  const openTab = (name) => nav.getByRole('button', { name, exact: true }).click();
  const speed = async (name) => {
    const seen = await page.evaluate(
      () =>
        new Promise((resolve) => {
          let frames = 0;
          const count = () => {
            frames++;
            requestAnimationFrame(count);
          };
          requestAnimationFrame(count);
          setTimeout(() => resolve(`${frames / 2} frames a second, ${document.visibilityState}`), 2000);
        })
    );
    console.log(`     ${name}: ${seen}, ${focusedWindow()}`);
  };
  await speed('Bugün');
  const active = () => nav.locator('[aria-current=page]').innerText();
  for (const name of ['Analiz', 'Fal']) {
    await openTab(name);
    await sleep(3500);
    picture(name.toLowerCase());
    await speed(name);
  }
  shell('input keyevent BACK');
  check('back button goes to the previous tab', await until(async () => (await active()).trim() === 'Analiz'));
  await speed('after going back');
  await nav.locator('button').last().click();
  await page.locator('#nav-more').waitFor();
  shell('input keyevent BACK');
  check('back button closes a sheet', await until(async () => (await page.locator('#nav-more').count()) === 0));

  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click();
  await page.getByRole('button', { name: 'Gizlilik ve verilerim' }).click();
  await page.getByRole('dialog').waitFor();
  picture('privacy');
  shell('input keyevent BACK');
  check('back button closes a window', await until(async () => (await page.getByRole('dialog').count()) === 0));

  // The plugins answer at the same names the page's own code uses.
  const native = (code) => page.evaluate(code);
  const pixel = await native(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    return canvas.toDataURL('image/jpeg').split(',')[1];
  });
  const saved = await page.evaluate(
    (data) => window.Capacitor.nativePromise('MuneccimeNative', 'saveImage', { data, fileName: 'deneme.jpg' }),
    pixel
  );
  check('saves a picture to the gallery', saved.saved === true);
  check(
    'the gallery holds the picture',
    shell('content query --uri content://media/external/images/media --projection _display_name:relative_path').includes('deneme')
  );
  // The person's own way: the offer on the first page, planned on the phone for two weeks.
  await openTab('Bugün');
  await page.getByRole('button', { name: 'Bildirimi aç' }).click();
  const waiting = async () => (await page.evaluate(() => window.Capacitor.nativePromise('LocalNotifications', 'getPending', {}))).notifications;
  check('daily notes are planned for two weeks', await until(async () => (await waiting()).length === 14));
  const [first] = await waiting();
  console.log('First note:', first?.title, '|', first?.body);
  picture('daily-notes');

  const soon = Date.now() + 8000;
  await page.evaluate(
    (at) =>
      window.Capacitor.nativePromise('LocalNotifications', 'schedule', {
        notifications: [
          { id: 1, title: 'Müneccime', body: 'Deneme bildirimi', schedule: { at: new Date(at), allowWhileIdle: true }, isExactNotification: false },
        ],
      }),
    soon
  );
  check('a notification is waiting', (await waiting()).some((n) => n.id === 1));
  check('the permission for exact alarms is not asked', !shell(`dumpsys package ${PACKAGE}`).includes('SCHEDULE_EXACT_ALARM'));
  // Without exact alarms Android may hold a notification back for some minutes.
  const shown = await until(() => shell('dumpsys notification --noredact').includes('Deneme bildirimi'), 150_000);
  check('the notification arrives', shown);
  if (shown) {
    shell('cmd statusbar expand-notifications');
    await sleep(2000);
    picture('notification');
    shell('cmd statusbar collapse');
    await sleep(1000);
  }

  // Google's window answers with an error here, because the emulator has no Google account.
  const signIn = await page.evaluate(() =>
    Promise.race([
      window.Capacitor.nativePromise('MuneccimeNative', 'signInWithGoogle', { serverClientId: 'x.apps.googleusercontent.com' }).then(
        () => 'signed in',
        (e) => `error: ${e.code || e.message}`
      ),
      new Promise((resolve) => setTimeout(() => resolve('window open'), 6000)),
    ])
  );
  check('Google sign-in answers', signIn !== 'signed in', signIn);
  picture('sign-in');
  if (signIn === 'window open') shell('input keyevent BACK');
  await sleep(1500);

  void page.evaluate(() => window.Capacitor.nativePromise('MuneccimeNative', 'print', { title: 'deneme' })).catch(() => undefined);
  check('the print window opens', await until(() => /print/i.test(focusedWindow())), focusedWindow());
  await sleep(3000);
  picture('print');
  shell('input keyevent BACK');
  await sleep(1500);

  const invitation = `https://muneccime.pages.dev/davet/${'a'.repeat(22)}#${'b'.repeat(43)}`;
  shell(`am start -W -a android.intent.action.VIEW -d "${invitation}" -p ${PACKAGE}`);
  await page.getByText('İlişki uyumu', { exact: true }).waitFor();
  check('an invitation link opens the app', focusedWindow().includes(PACKAGE), focusedWindow());
  picture('invitation');
  shell('input keyevent BACK');
  check('back button closes the invitation', await until(async () => (await page.getByLabel('Daveti kapat').count()) === 0));
  // Last, because the emulator has no graphics chip and the 3D chart keeps it busy for minutes.
  await openTab('Harita');
  check('the 3D chart is drawn', await until(async () => (await page.locator('canvas').count()) > 0, 60_000));
  await sleep(15_000);
  picture('harita');
  check('the page has no errors', pageErrors.length === 0, pageErrors.join(' | '));
} catch (err) {
  picture('failure');
  check('the walk through the app finished', false, String(err));
}

const log = adb('logcat', '-d');
fs.writeFileSync(path.join(outFolder, 'logcat.txt'), log);
check('the app did not crash', !/FATAL EXCEPTION/.test(log));
if (failures.length > 0) {
  console.error(`Failed: ${failures.join(', ')}`);
  process.exit(1);
}
// The open connection to the phone would keep the script alive.
process.exit(0);
