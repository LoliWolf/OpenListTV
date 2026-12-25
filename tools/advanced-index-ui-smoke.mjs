// Dedicated fixture emulator only. Optional APK verifies signed overwrite, never uninstall.
import assert from 'node:assert/strict';
import {app,run,key,focus,nodes,waitText,launch,requireEmulator,setNumber,metrics,sleep} from './tv-test-driver.mjs';
await requireEmulator();
await run('shell','am','force-stop',app); await launch(); await waitText('9 项');
const reuse='复用轮播索引（6 小时）', force='本次重新扫描（忽略旧快照）', duration='图片停留秒数（1–3600）';
const modes=['顺序深度遍历','随机游走','全目录树随机','超大库公平抽样'];
async function activate(label,direction=20){await focus(label,direction);await key(23);}
async function dialog(){await activate('开始轮播',19);await waitText('播放方式');if((await nodes()).some(n=>n.focused==='true'&&n.class==='android.widget.ScrollView'))await key(20);}
async function toggle(label,value){const n=await focus(label);if((n.checked==='true')!==value)await key(23);}
async function currentMode(){const mode=(await nodes()).find(n=>modes.includes(n.text))?.text;assert.ok(mode);return mode;}
async function chooseMode(mode){await activate('播放方式',19);await waitText('当前选择');await activate(mode);await waitText('包含子目录');}
async function seconds(){const text=(await nodes()).find(n=>/^\d+ 秒$/.test(n.text))?.text;assert.ok(text);return +text.split(' ')[0];}
async function imageSeconds(value){await activate('图片停留时间');await setNumber(duration,value);await activate('应用');await waitText('播放方式');}
// Reads the advanced subpanel; applies `change` when given, otherwise cancels without touching the draft.
async function advanced(change){
 await activate('索引与高级选项');await waitText(reuse);
 const state={reuse:(await focus(reuse)).checked==='true',force:(await focus(force)).checked==='true'};
 if(change){await change();await activate('应用');}else await key(4);
 await waitText('播放方式');return state;
}
async function startAndStop(){
 await focus('开始');await key(23);await sleep(1800);await key(127);await key(4);await key(4);await waitText('9 项');
}
await dialog();
const previous={mode:await currentMode(),recursive:(await focus('包含子目录')).checked==='true',images:(await focus('仅图片')).checked==='true',duration:await seconds(),reuse:(await advanced()).reuse};
await chooseMode('超大库公平抽样');
await toggle('包含子目录',false);await toggle('仅图片',true);
await advanced(async()=>{await toggle(reuse,true);await toggle(force,true);});await imageSeconds(1);
await startAndStop();
const afterCold=(await metrics()).listRequests;
if(process.argv[2])console.log(await run('install','-r',process.argv[2]));
await run('shell','am','force-stop',app);await launch();await waitText('9 项');await dialog();
assert.equal(await currentMode(),'超大库公平抽样');
const kept=await advanced();assert.equal(kept.reuse,true);assert.equal(kept.force,false,'One-shot rescan must not persist');
// Normal session validation intentionally refreshes the browser's root listing. Measure
// the slideshow itself after that refresh, not all traffic since the previous process.
const beforeWarm=(await metrics()).listRequests;
assert.ok(beforeWarm>=afterCold);
await startAndStop();
assert.equal((await metrics()).listRequests,beforeWarm,'Warm snapshot should not request directory lists again');
console.log('PASS D-pad sampling/reuse/one-shot rescan; restart/overwrite preserves choices and avoids list re-scan');
await dialog();await chooseMode(previous.mode);
await toggle('包含子目录',previous.recursive);await toggle('仅图片',previous.images);
await advanced(async()=>{await toggle(reuse,previous.reuse);});await imageSeconds(previous.duration);
await startAndStop();
console.log('PASS original fixture slideshow preferences restored');
