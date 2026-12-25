// Public GitHub check via actual settings UI, with no automatic installation.
import assert from 'node:assert/strict';
import { app, run, key, focus, nodes, waitText, requireEmulator, launch, sleep } from './tv-test-driver.mjs';
// GitHub responses can take far longer than the default UI wait; the client itself allows 60 s.
async function waitGithub(expected) {
  for (let end = Date.now() + 70000; Date.now() < end;) {
    const list = await nodes();
    if (list.some(n => n.text.includes(expected))) return list;
    if (expected !== '检查更新失败' && list.some(n => n.text.includes('检查更新失败'))) throw new Error('GitHub check failed from the emulator network; environment, not a product verdict');
    await sleep(500);
  }
  throw new Error(`No GitHub result: ${expected}`);
}

await requireEmulator(); await run('shell', 'am', 'force-stop', app); await launch(); await waitText('9 项');
const installed = (await run('shell', 'dumpsys', 'package', app)).match(/versionName=(\S+)/)?.[1];
assert.ok(installed);
await focus('设置', 19); await key(23); await focus('应用更新'); await key(23); await focus('检查 GitHub 更新'); await key(23);
const list = await waitGithub('没有可用更新');
// Only a newer official release may be offered; otherwise the dialog names the installed and latest versions.
assert.ok(list.some(n => n.text.includes(`当前版本：${installed}`) && /\d+\.\d+\.\d+/.test(n.text.split('\n').at(-1))));
await focus('确定'); await key(23);
assert.equal((await focus('检查 GitHub 更新')).enabled, 'true');
await focus('完成'); await key(23); await focus('返回文件浏览'); await key(23); await waitText('9 项');
console.log(`PASS actual GitHub release list compared with installed ${installed}; settings check completes without offering a downgrade`);
