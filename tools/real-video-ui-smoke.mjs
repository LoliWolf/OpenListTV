// Video/subtitle integration against the isolated real OpenList fixture (not a user server).
// Start tools/real-openlist-fixture.mjs with the pinned Silent25s.mp4 first. Uses observed UI
// bounds for setup; D-pad navigation is covered separately by ui-smoke / modern-ui-smoke.
import { app, run, nodes, sleep, launch, requireEmulator } from './tv-test-driver.mjs';
async function tap(label) {
  const item = (await nodes()).find(n => n.text === label || n['content-desc'] === label);
  if (!item) throw new Error(`Missing ${label}`);
  const b = item.bounds.match(/\d+/g).map(Number);
  await run('shell', 'input', 'tap', String((b[0] + b[2]) / 2), String((b[1] + b[3]) / 2)); await sleep(300);
}
async function fill(label, text) { await tap(label); await run('shell', 'input', 'text', text); await sleep(150); if ((await run('shell', 'dumpsys', 'input_method')).includes('mInputShown=true')) { await run('shell', 'input', 'keyevent', '4'); await sleep(200); } }
async function wait(text) { for (let i = 0; i < 12; i++) { const list = await nodes(); if (list.some(n => n.text.includes(text) || n['content-desc'].includes(text))) return list; await sleep(250); } throw new Error(`Missing ${text}`); }
async function playerMore(label) { await run('shell', 'input', 'keyevent', '19'); await tap('更多'); await wait('播放选项'); await tap(label); }
async function sites() { await tap('更多'); await wait('资源库操作'); await tap('站点'); return wait('我的站点'); }
const modes = ['顺序深度遍历', '随机游走', '全目录树随机', '超大库公平抽样'];
const node = async label => (await nodes()).find(n => n.text === label || n['content-desc'] === label);
async function setup() { await tap('开始轮播'); return wait('播放节奏'); }
async function setToggle(label, value) { if (((await node(label)).checked === 'true') !== value) await tap(label); }
async function chooseMode(mode) { await tap('播放方式'); await wait('当前选择'); await tap(mode); await wait('播放节奏'); }
await requireEmulator();
await run('shell', 'am', 'force-stop', app); await launch(); await wait(' 项');
// Remember the active fixture site so later mock-based scripts start from the same state.
// Site rows share default labels, so identify the previous one by its account summary.
const previous = (await sites()).find(n => n.text.endsWith(' · 当前站点'))?.text.replace(' · 当前站点', '');
await tap('添加站点');
await fill('服务器地址（含 https://）', 'http://10.0.2.2:18766/');
await fill('账号', 'tv-fixture'); await fill('密码', 'demo-fixture-only');
await tap('允许此站点使用 HTTP（局域网明文传输）'); await tap('连接站点');
await wait('tv-fixture · /'); await wait('Silent25s.mp4'); await tap('打开 Silent25s.mp4');
if ((await nodes()).some(n => n.text === '从头播放')) await tap('从头播放');
await sleep(2000); await run('shell', 'input', 'keyevent', '85');
const list = await wait('0:25');
if (list.some(n => n.text.includes('无法硬件解码'))) throw new Error('Video decoder unavailable');
console.log('PASS real OpenList signed MP4 playback and duration');
await playerMore('音轨 / 字幕'); await wait('音轨 / 内嵌字幕');
await tap('选择同目录外挂字幕（SRT / VTT）'); await wait('选择外挂字幕'); await tap('Silent25s.srt'); await sleep(900);
// Subtitle registration is checked through the track chooser; visual cue QA is separate.
await playerMore('音轨 / 字幕'); await wait('Silent25s.srt'); console.log('PASS same-directory external SRT registration');
await run('shell', 'input', 'keyevent', '4'); await sleep(300);
await playerMore('退出'); await wait('tv-fixture · /');
// Ordered, this directory only: the undecodable 0-broken.mp4 must be skipped, then an image plays.
const saved = await (async () => { const list = await setup(); return { mode: list.find(n => modes.includes(n.text))?.text, recursive: (await node('包含子目录')).checked === 'true', images: (await node('仅图片')).checked === 'true' }; })();
await chooseMode('顺序深度遍历'); await setToggle('包含子目录', false); await setToggle('仅图片', false);
await tap('开始'); await sleep(4500); await run('shell', 'input', 'keyevent', '127'); await sleep(300);
const skipped = await nodes();
if (!skipped.some(n => n.text.includes('已跳过 1 项'))) throw new Error(`No skip confirmation: ${skipped.filter(n => n.text).map(n => n.text).join(' | ')}`);
if (!skipped.some(n => /^(2|10)\.png$/.test(n.text))) throw new Error('Did not continue to an image after the broken video');
console.log('PASS undecodable MP4 without an alternative is skipped; ordered slideshow continues to an image');
await playerMore('退出'); await wait('tv-fixture · /');
if (previous) { await sites(); await tap(previous); await wait(' 项'); }
// Slideshow preferences are global and only Start commits them: restore on the original site.
await setup(); if (saved.mode) await chooseMode(saved.mode); await setToggle('包含子目录', saved.recursive); await setToggle('仅图片', saved.images);
await tap('开始'); await sleep(1200); await run('shell', 'input', 'keyevent', '127'); await playerMore('退出'); await wait(' 项');
// Later scripts drive the remote and assume non-touch mode; one D-pad key leaves touch mode.
await run('shell', 'input', 'dpad', 'keyevent', '20');
console.log(JSON.stringify({ passed: 3, server: 'isolated real OpenList fixture (version printed by real-openlist-fixture.mjs)', media: 'AndroidX silent-black-25s.mp4 fixture', limitations: 'Not a real projector, 4K, all-format, or visual-caption certification' }));
