// D-pad-only navigation smoke test for all four real PlaybackPanel strategies (local mock only).
import { app, run, key, focus, nodes, waitText, launch, requireEmulator, setNumber, metrics, sleep } from './tv-test-driver.mjs';
await requireEmulator();
async function activate(label, direction = 20) { await focus(label, direction); await key(23); }
await run('shell', 'am', 'force-stop', app); await launch();
await waitText('9 项'); await activate('打开 Photos'); await waitText('demo · /Photos');
const report = [];
for (const mode of ['顺序深度遍历', '随机游走', '全目录树随机', '超大库公平抽样']) {
  await activate('开始轮播', 19); await waitText('播放节奏');
  await activate('播放方式', 19); await waitText('当前选择'); await activate(mode); await waitText('播放节奏');
  await activate('图片停留时间'); await setNumber('图片停留秒数（1–3600）', 2); await activate('应用'); await waitText('播放节奏');
  await focus('开始');
  const before = await metrics();
  await key(23); await waitText('图片 '); await sleep(6500);
  const after = await metrics();
  if (after.mediaRequests - before.mediaRequests < 2) throw new Error(`${mode} did not advance media`);
  const pss = (await run('shell', 'dumpsys', 'meminfo', app)).match(/TOTAL PSS:\s+(\d+)/)?.[1];
  report.push({ mode, mediaRequests: after.mediaRequests - before.mediaRequests, pssKiB: pss ? Number(pss) : null });
  console.log(`PASS ${mode}, ${after.mediaRequests - before.mediaRequests} media requests, PSS ${pss} KiB`);
  // Pause before hierarchy polling: periodic slide changes otherwise keep UIAutomator busy
  // until its idle timeout and the normal 5-second overlay timeout can expire during polling.
  await key(127); await focus('退出'); await key(23); await waitText('demo · /Photos');
}
await key(4); await waitText('9 项');
console.log(JSON.stringify({ passed: report.length, samples: report, note: 'Short emulator checks, not a P95 or endurance benchmark' }, null, 2));
