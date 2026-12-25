// Dedicated local-fixture emulator only. Optional signed APK verifies overwrite retention.
import assert from 'node:assert/strict';
import {app, run, key, focus, nodes, waitText, launch, requireEmulator, setNumber, metrics, sleep} from './tv-test-driver.mjs';
await requireEmulator();
await run('shell', 'am', 'force-stop', app); await launch(); await waitText('9 项');
const interval = '自动刷新索引（0 关闭，5–1440 分钟）';
const modes = ['顺序深度遍历', '随机游走', '全目录树随机', '超大库公平抽样'];
async function activate(label, direction = 20) { await focus(label, direction); await key(23); }
async function dialog() {
  await activate('开始轮播', 19); await waitText('播放方式');
  // Android can initially focus the scroll container. Its rectangle is not a
  // navigable button: explicitly enter the form before geometry-based navigation.
  if ((await nodes()).some(n => n.focused === 'true' && n.class === 'android.widget.ScrollView')) await key(20);
}
async function toggle(label, value) { if ((await focus(label)).checked !== String(value)) await key(23); }
async function currentMode() { const mode = (await nodes()).find(n => modes.includes(n.text))?.text; assert.ok(mode); return mode; }
async function chooseMode(mode) { await activate('播放方式', 19); await waitText('当前选择'); await activate(mode); await waitText('包含子目录'); }
// Opens the advanced subpanel, returns the interval field text, applies a new value or cancels.
async function refreshInterval(value) {
  await activate('索引与高级选项'); await waitText(interval);
  const current = (await focus(interval)).text;
  if (value === undefined) await key(4); else { await setNumber(interval, value); await activate('应用'); }
  await waitText('播放方式'); return current;
}
async function finish() { await key(127); await key(4); await key(4); await waitText('9 项'); }
await dialog();
const previous = {
  mode: await currentMode(),
  images: (await focus('仅图片')).checked === 'true',
  recursive: (await focus('包含子目录', 19)).checked === 'true',
  interval: await refreshInterval(),
};
await chooseMode('全目录树随机');
await toggle('包含子目录', false); await toggle('仅图片', true);
await refreshInterval(5);
await focus('开始'); await key(23); await sleep(1200); await key(127);
// The control bar shows a brief line; full status, including the interval, is under More.
await waitText('上次更新'); await focus('索引状态', 22); await key(23); await waitText('自动刷新 5 分钟'); await key(4);
const before = (await metrics()).listRequests;
await focus('刷新索引', 22); await key(23); await sleep(800); // Through the player More menu.
assert.equal((await metrics()).listRequests, before + 1);
await key(4); // Hide controls, even while paused.
await key(82); await sleep(800); // Menu refresh must not reveal UI or resume playback.
assert.equal((await metrics()).listRequests, before + 2);
assert.ok(!(await nodes()).some(n => n.text === '刷新索引' || n.text === '更多'));
await key(20); await waitText('索引 · '); await finish();
console.log('PASS D-pad settings, More-menu refresh, menu-key silent refresh, index status');
if (process.argv[2]) console.log(await run('install', '-r', process.argv[2]));
await run('shell', 'am', 'force-stop', app); await launch(); await waitText('9 项');
await dialog(); assert.equal(await currentMode(), '全目录树随机'); assert.equal(await refreshInterval(), '5');
console.log('PASS restart/overwrite retains interval, site, mode and credentials');
await refreshInterval(previous.interval);
await chooseMode(previous.mode);
await toggle('包含子目录', previous.recursive); await toggle('仅图片', previous.images);
await focus('开始'); await key(23); await sleep(1000); await finish();
console.log('PASS original fixture preferences restored');
