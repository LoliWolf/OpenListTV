// Same-signature overwrite, no uninstall or data reset. Dedicated local fixture only.
// Covers what the retired alpha/preview upgrade scripts checked: session, slideshow draft defaults,
// update switches and proxy, and explicitly downloaded local copies.
import assert from 'node:assert/strict';
import {app, run, launch, waitText, requireEmulator, metrics, focus, key, nodes} from './tv-test-driver.mjs';
const apk = process.argv[2]; if (!apk) throw new Error('Pass the signed APK');
await requireEmulator();
async function snapshot() {
  await run('shell', 'am', 'force-stop', app); await launch(); await waitText('9 项');
  await focus('开始轮播', 19); await key(23); await waitText('播放节奏');
  let list = await nodes();
  const result = {
    text: list.map(n => n.text).filter(text => text && text !== '开始' && text !== '取消'),
    toggles: list.filter(n => n.class === 'android.widget.Switch').map(n => [n['content-desc'] || n.text, n.checked]),
  };
  await key(4); await waitText('9 项');
  await focus('设置', 19); await key(23); await focus('应用更新'); await key(23); await waitText('更新偏好');
  list = await nodes();
  result.updates = list.filter(n => n.class === 'android.widget.Switch').map(n => [n.text, n.checked]);
  result.proxy = list.find(n => n.text.startsWith('更新代理'))?.text;
  await focus('完成'); await key(23); await focus('本机下载'); await key(23); await waitText('返回文件浏览');
  result.downloads = (await nodes()).filter(n => n['content-desc'].startsWith('下载文件 ')).map(n => [n['content-desc'], n.text]);
  await focus('返回文件浏览', 19); await key(23); await waitText('9 项');
  return result;
}
const before = await snapshot(), login = (await metrics()).loginRequests;
console.log(await run('install', '-r', apk));
const after = await snapshot();
assert.deepEqual(after, before);
assert.equal((await metrics()).loginRequests, login);
console.log('PASS signed overwrite retains session, slideshow mode/range/duration/index preferences, update switches/proxy and local downloads', { updates: after.updates, downloads: after.downloads.length });
