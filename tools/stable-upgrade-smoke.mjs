// 1.0.0 -> new stable upgrade through each release's real UI. DEDICATED read-only emulator only:
// it uninstalls first to seed a genuine 1.0.0 state. Never run against a user device or real server.
import assert from 'node:assert/strict';
import {app, run, key, focus, nodes, waitText, launch, requireEmulator, setNumber, metrics, sleep} from './tv-test-driver.mjs';
const [oldApk, newApk] = process.argv.slice(2);
if (!oldApk || !newApk) throw new Error('Pass the published 1.0.0 APK and the new signed APK');
await requireEmulator();
try { await run('uninstall', app); } catch { /* not installed */ }
console.log(await run('install', oldApk));
await launch(); await waitText('连接站点');
// 1.0.0 login form, D-pad and IME only.
await setNumber('服务器地址（含 https://）', 'http://10.0.2.2:18765/prefix/');
await setNumber('账号', 'demo'); await setNumber('密码', 'demo');
if ((await focus('允许此站点使用 HTTP（局域网明文传输）')).checked !== 'true') await key(23);
await focus('连接站点'); await key(23); await waitText('9 项');
// 1.0.0 flat slideshow form: random walk, 13 s per image; Start commits the preferences.
await focus('开始轮播', 19); await key(23); await waitText('开始轮播');
await focus('随机游走', 19); await key(23);
await setNumber('图片停留秒数（1–3600）', 13);
await focus('开始'); await key(23); await sleep(1500); await key(127); await focus('退出'); await key(23); await waitText('9 项');
// Playback progress: play the WAV briefly, pause and exit so the position is saved.
await focus('打开 Tone.wav'); await key(23); await waitText('0:12'); await sleep(3000); await key(127); await focus('退出'); await key(23); await waitText('9 项');
const logins = (await metrics()).loginRequests;
console.log(await run('install', '-r', newApk));
await run('shell', 'am', 'force-stop', app); await launch(); await waitText('9 项');
assert.equal((await metrics()).loginRequests, logins, 'Overwrite must keep the encrypted session');
await focus('开始轮播', 19); await key(23); await waitText('播放节奏');
let list = await nodes();
assert.ok(list.some(n => n.text === '随机游走'), 'Slideshow mode lost'); assert.ok(list.some(n => n.text === '13 秒'), 'Image duration lost');
await key(4); await waitText('9 项');
await focus('打开 Tone.wav'); await key(23); await waitText('从头播放');
await focus('从头播放'); await key(23); await waitText('0:12'); await key(127); await focus('退出'); await key(23); await waitText('9 项');
console.log('PASS 1.0.0 -> new stable overwrite keeps session (no login), slideshow mode/duration and playback progress');
