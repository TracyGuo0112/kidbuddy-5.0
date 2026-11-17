const assets = {"check":"<svg height=\"24\" width=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#ffdf22\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m5 12 4.5 4.5L19 7\"/></svg>","update":"<svg height=\"24\" width=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#ffdf22\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(-90 12 12)\"><path d=\"M4 12h15m-6-6 6 6-6 6\"/></g></svg>","play":"<svg height=\"24\" width=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#ffdf22\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m8 4 12 8-12 8Z\" fill=\"#ffdf22\" stroke=\"none\"/></svg>","pause":"<svg height=\"24\" width=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#ffdf22\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M8 5v14M16 5v14\" stroke-width=\"4.6\"/></svg>","boot":"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<svg viewBox=\"0 0 300 250\" xmlns=\"http://www.w3.org/2000/svg\" width=\"300\" height=\"250\">\n    <defs>\n      <linearGradient id=\"figma-audio-happy-disc\" x1=\"0\" y1=\"0\" x2=\".75\" y2=\"1\">\n        <stop stop-color=\"#fff2a3\"/><stop offset=\".45\" stop-color=\"#ffdf22\"/><stop offset=\"1\" stop-color=\"#f2b71b\"/>\n      </linearGradient>\n    </defs>\n    <circle cx=\"150\" cy=\"125\" r=\"105\" fill=\"none\" stroke=\"#ffdf22\" stroke-width=\"2\" opacity=\".16\"/>\n    <circle cx=\"150\" cy=\"125\" r=\"92\" fill=\"#ffdf22\" opacity=\".08\"/>\n    <circle cx=\"150\" cy=\"125\" r=\"78\" fill=\"url(#figma-audio-happy-disc)\"/>\n    <g fill=\"#3d3216\"><rect x=\"103\" y=\"110\" width=\"14\" height=\"30\" rx=\"7\"/><rect x=\"123\" y=\"96\" width=\"14\" height=\"58\" rx=\"7\"/><rect x=\"143\" y=\"82\" width=\"14\" height=\"86\" rx=\"7\"/><rect x=\"163\" y=\"96\" width=\"14\" height=\"58\" rx=\"7\"/><rect x=\"183\" y=\"110\" width=\"14\" height=\"30\" rx=\"7\"/></g>\n  </svg>\n","qr":"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<svg viewBox=\"0 0 60 60\" xmlns=\"http://www.w3.org/2000/svg\" width=\"60\" height=\"60\"><path fill=\"#fff\" d=\"M0 0h60v60H0z\"/><path fill=\"#111\" d=\"M5 5h20v20H5zM35 5h20v20H35zM5 35h20v20H5zM31 29h7v7h-7zM43 31h12v7H43zM29 43h8v12h-8zM43 43h5v5h-5zM50 50h5v5h-5zM10 29h11v3H10zM29 9h3v12h-3z\"/><path fill=\"#fff\" d=\"M10 10h10v10H10zM40 10h10v10H40zM10 40h10v10H10z\"/><path fill=\"#111\" d=\"M13 13h4v4h-4zM43 13h4v4h-4zM13 43h4v4h-4z\"/></svg>\n"};
await Promise.all([figma.loadFontAsync({ family: 'Noto Sans SC', style: 'Regular' }), figma.loadFontAsync({ family: 'Noto Sans SC', style: 'Bold' })]);
const [shell, primary, home] = await Promise.all(['3:2', '6:3143', '6:4334'].map(id => figma.getNodeByIdAsync(id)));
if (shell?.type !== 'COMPONENT' || primary?.type !== 'COMPONENT' || home?.type !== 'FRAME') throw new Error('Shared device components are unavailable');
const page = figma.currentPage;
if (page.children.some(n => n.name === '系统 / 01 首次开机')) throw new Error('Secondary states already exist; inspect before retrying');
const roots = [], frames = {}, colors = { text: '#f3f3ee', accent: '#ffdf22', ink: '#28220a' };
const paint = value => figma.util.solidPaint(value);
const text = (parent, name, value, width, size = 16, bold = false, fill = colors.text) => {
  const n = figma.createText(); n.name = name;
  n.fontName = { family: 'Noto Sans SC', style: bold ? 'Bold' : 'Regular' };
  n.characters = value; n.fontSize = size; n.lineHeight = { unit: 'PERCENT', value: 145 };
  n.fills = [paint(fill)]; n.textAlignHorizontal = 'CENTER';
  n.resize(width, size * 1.45); n.textAutoResize = 'HEIGHT';
  parent.appendChild(n); return n;
};
const stack = (parent, name, x, y, width, gap = 9, horizontal = false) => {
  const n = figma.createAutoLayout(horizontal ? 'HORIZONTAL' : 'VERTICAL');
  n.name = name; n.fills = []; n.resize(width, 1);
  n.primaryAxisSizingMode = horizontal ? 'FIXED' : 'AUTO';
  n.counterAxisSizingMode = horizontal ? 'AUTO' : 'FIXED';
  n.primaryAxisAlignItems = 'CENTER'; n.counterAxisAlignItems = 'CENTER'; n.itemSpacing = gap;
  parent.appendChild(n); n.x = x; n.y = y; return n;
};
const vector = (parent, name, svg, width, height = width) => {
  const n = figma.createNodeFromSvg(svg); n.name = name; n.resize(width, height); parent.appendChild(n); return n;
};
const hit = (parent, name, x, y, width, height) => {
  const n = figma.createRectangle(); n.name = name; n.resize(width, height); n.fills = [paint('#ffffff')]; n.opacity = .001;
  parent.appendChild(n); n.x = x; n.y = y; return n;
};
const action = (parent, label, width = 132, secondary = false) => {
  const n = primary.createInstance(); n.name = label; parent.appendChild(n); n.resize(width, 36);
  const labelNode = n.findOne(child => child.type === 'TEXT' && child.name === 'Label'); labelNode.characters = label;
  if (secondary) { n.fills = [paint('#292924')]; labelNode.fills = [paint('#eeeeee')]; }
  return n;
};
const badgeMasters = {};
for (const [i, kind] of ['sim', 'check', 'update'].entries()) {
  const n = figma.createComponent(); n.name = `系统 / 组件 / ${kind}`;
  n.description = 'Reusable system-state symbol from the Demo source.';
  n.resize(60, 60); n.layoutMode = 'HORIZONTAL'; n.primaryAxisSizingMode = 'FIXED'; n.counterAxisSizingMode = 'FIXED';
  n.primaryAxisAlignItems = 'CENTER'; n.counterAxisAlignItems = 'CENTER';
  n.cornerRadius = kind === 'check' ? 30 : 18; n.fills = [paint('#332f18')]; n.strokes = [paint('#766a26')]; n.strokeWeight = 2;
  if (kind === 'sim') text(n, 'SIM 卡符号', '▤', 52, 45, false, colors.accent);
  else vector(n, '源代码图标', assets[kind], 36);
  page.appendChild(n); n.x = 5900; n.y = 2100 + i * 90; roots.push(n); badgeMasters[kind] = n;
}
const badge = (parent, kind) => { const n = badgeMasters[kind].createInstance(); parent.appendChild(n); return n; };
const position = (n, index) => { n.x = 3100 + (index % 4) * 540; n.y = 2100 + Math.floor(index / 4) * 540; };
const board = (key, name, index, fromHome = false) => {
  let frame, screen, ai, back;
  if (fromHome) {
    frame = home.clone(); frame.name = name; page.appendChild(frame);
    screen = frame.children.find(n => n.type === 'FRAME' && n.name.startsWith('圆屏'));
    ai = frame.children.find(n => n.name.includes('AI侧键'));
    back = frame.children.find(n => n.name.includes('返回 / 电源'));
  } else {
    frame = figma.createFrame(); frame.name = name; frame.resize(480, 480); frame.fills = []; page.appendChild(frame);
    const body = shell.createInstance(); frame.appendChild(body); body.x = 0; body.y = 0;
    screen = figma.createFrame(); screen.name = '圆屏 / 系统内容'; screen.resize(300, 300); screen.cornerRadius = 150;
    screen.fills = [paint('#000000')]; screen.clipsContent = true; frame.appendChild(screen); screen.x = 90; screen.y = 90;
    ai = hit(frame, '橙色 AI 键', 322, 58, 116, 100);
    back = hit(frame, '侧边返回 / 电源键', 421, 197, 40, 86);
  }
  position(frame, index); roots.push(frame);
  const result = { frame, screen, ai, back, controls: {} }; frames[key] = result; return result;
};
const boot = (key, name, index) => {
  const entry = board(key, name, index);
  const content = stack(entry.screen, '开机内容', 52.5, 60, 195, 0);
  vector(content, '开机声波图形 / 源码矢量', assets.boot, 195, 162.5);
  text(content, '开机问候', '我在呢', 195, 20.4, true);
  entry.controls.skip = hit(entry.screen, '跳过开机动画', 0, 0, 300, 300);
  return entry;
};
const firstBoot = boot('firstBoot', '系统 / 01 首次开机', 0);
const off = board('off', '系统 / 02 关机', 1);
const offText = text(off.screen, '开机提示', '长按电源键开机', 240, 12.6, false, '#777777'); offText.x = 30; offText.y = 140;
const lock = board('lock', '系统 / 03 锁屏', 2);
const clock = text(lock.screen, '时间', '10:36', 240, 57); clock.x = 30; clock.y = 108;
const sim = board('sim', '绑定 / 01 插入 SIM 卡', 3);
const simContent = stack(sim.screen, '插卡步骤', 36, 70, 228, 15);
badge(simContent, 'sim'); text(simContent, '插卡标题', '请插入 SIM 卡', 228, 19.5, true);
sim.controls.confirm = action(simContent, '我已插卡', 144);
const qr = board('qr', '绑定 / 02 家长扫码', 4);
const qrContent = stack(qr.screen, '扫码步骤', 36, 42, 228, 5);
text(qrContent, '家长参与提示', '让爸爸妈妈来绑定', 228, 15.6, true);
text(qrContent, '绑定码', '268 913', 228, 27, true);
vector(qrContent, '模拟扫码图案 / 非真实二维码', assets.qr, 69);
text(qrContent, '扫码工具', '用 Kid Buddy App 扫一下', 228, 11.1);
qr.controls.confirm = action(qrContent, '模拟扫码成功', 144);
const paired = board('paired', '绑定 / 03 绑定成功', 5);
const pairedContent = stack(paired.screen, '完成绑定', 36, 93, 228, 15);
badge(pairedContent, 'check'); text(pairedContent, '绑定结果', '绑定成功', 228, 19.5, true);
const readyBoot = boot('readyBoot', '系统 / 04 已绑定设备开机', 6);
const otaPrompt = board('otaPrompt', '升级 / 01 可用更新', 7);
const promptContent = stack(otaPrompt.screen, '升级提示', 36, 65, 228, 9);
badge(promptContent, 'update'); text(promptContent, '升级标题', '有新的小本领啦', 228, 18, true);
text(promptContent, '版本变化', 'v1.0.3 → v1.0.4', 228, 12.9, false, colors.accent);
const promptActions = stack(promptContent, '升级操作', 0, 0, 228, 9, true);
otaPrompt.controls.upgrade = action(promptActions, '立即升级', 108);
otaPrompt.controls.later = action(promptActions, '稍后', 108, true);
const otaState = (key, name, index, progress) => {
  const entry = board(key, name, index);
  const content = stack(entry.screen, '升级进度内容', 36, progress === 100 ? 53 : 65, 228, 9);
  badge(content, progress === 100 ? 'check' : 'update');
  text(content, '升级阶段', progress === 100 ? '升级完成' : '正在升级…', 228, 18, true);
  const bar = figma.createFrame(); bar.name = '升级进度轨道'; bar.resize(186, 9); bar.cornerRadius = 4.5; bar.fills = [paint('#33342b')]; bar.clipsContent = true; content.appendChild(bar);
  const fill = figma.createRectangle(); fill.name = '升级进度填充'; fill.resize(186 * progress / 100, 9); fill.cornerRadius = 4.5; fill.fills = [paint(colors.accent)]; bar.appendChild(fill);
  text(content, '升级百分比', `${progress}%`, 228, 24, true);
  if (progress === 100) text(content, '重启提示', '正在重启', 228, 12.3);
  return entry;
};
const otaProgress = otaState('otaProgress', '升级 / 02 正在升级', 8, 62);
const otaDone = otaState('otaDone', '升级 / 03 升级完成', 9, 100);
const voiceState = (key, name, index, playing) => {
  const entry = board(key, name, index, true);
  const notice = stack(entry.screen, '家长语音通知', 51, 60, 198, 6, true);
  notice.paddingLeft = 8; notice.paddingRight = 8; notice.paddingTop = 8; notice.paddingBottom = 8;
  notice.cornerRadius = 18; notice.fills = [paint('#292717f5')]; notice.strokes = [paint('#766a26')]; notice.strokeWeight = 1.2;
  vector(notice, playing ? '暂停图标' : '播放图标', assets[playing ? 'pause' : 'play'], 15);
  text(notice, '语音通知文案', playing ? '正在播放妈妈的语音' : '妈妈发来语音', 150, 10.5, false, colors.accent);
  entry.controls.notice = notice;
  return entry;
};
const voiceNotice = voiceState('voiceNotice', '通知 / 01 妈妈发来语音', 10, false);
const voicePlaying = voiceState('voicePlaying', '通知 / 02 语音播放中', 11, true);
const low = board('lowBattery', '系统 / 05 低电量提醒', 12, true);
const batteryText = low.screen.findOne(n => n.type === 'TEXT' && n.name === '电量值');
if (batteryText) { batteryText.characters = '10%'; batteryText.fills = [paint('#b94632')]; }
const batteryIcon = low.screen.findOne(n => n.type === 'FRAME' && n.name === '电池图标');
const batteryFill = batteryIcon?.children.at(-1);
if (batteryFill?.type === 'VECTOR') { batteryFill.resize(1.275, 6); batteryFill.fills = [paint('#b94632')]; }
const lowToast = stack(low.screen, '低电量提示', 42, 186, 216, 0);
lowToast.paddingLeft = 15; lowToast.paddingRight = 15; lowToast.paddingTop = 12; lowToast.paddingBottom = 12;
lowToast.cornerRadius = 15; lowToast.fills = [paint('#352220f5')]; lowToast.strokes = [paint('#ed665f')]; lowToast.strokeWeight = 1.2;
text(lowToast, '低电量文案', '电量很低啦，记得充电哦', 186, 13.2, false, '#ffa39d');

const nav = (node, destinationId, trigger = { type: 'ON_CLICK' }) => node.setReactionsAsync([{ trigger, actions: [{ type: 'NODE', destinationId, navigation: 'NAVIGATE', transition: null, resetScrollPosition: false }] }]);
await Promise.all([
  nav(firstBoot.frame, sim.frame.id, { type: 'AFTER_TIMEOUT', timeout: 2 }), nav(firstBoot.controls.skip, sim.frame.id),
  nav(off.back, readyBoot.frame.id, { type: 'MOUSE_DOWN', delay: 3 }),
  nav(lock.ai, home.id), nav(lock.back, home.id),
  nav(sim.controls.confirm, qr.frame.id), nav(qr.controls.confirm, paired.frame.id),
  nav(paired.frame, home.id, { type: 'AFTER_TIMEOUT', timeout: 1.5 }),
  nav(readyBoot.frame, home.id, { type: 'AFTER_TIMEOUT', timeout: 2 }), nav(readyBoot.controls.skip, home.id),
  nav(otaPrompt.controls.upgrade, otaProgress.frame.id), nav(otaPrompt.controls.later, home.id), nav(otaPrompt.back, home.id),
  nav(otaProgress.frame, otaDone.frame.id, { type: 'AFTER_TIMEOUT', timeout: 4 }),
  nav(otaDone.frame, readyBoot.frame.id, { type: 'AFTER_TIMEOUT', timeout: 1 }),
  nav(voiceNotice.controls.notice, voicePlaying.frame.id), nav(voicePlaying.frame, home.id, { type: 'AFTER_TIMEOUT', timeout: 3 }),
  nav(low.frame, home.id, { type: 'AFTER_TIMEOUT', timeout: 3 }),
]);
const clonedFlowIds = new Set([voiceNotice.frame.id, voicePlaying.frame.id, low.frame.id]);
const startingPoints = [...page.flowStartingPoints.filter(flow => !clonedFlowIds.has(flow.nodeId)), { nodeId: firstBoot.frame.id, name: '首次开机 · SIM 与家长绑定' }, { nodeId: off.frame.id, name: '系统 · 长按电源开机' }, { nodeId: lock.frame.id, name: '系统 · 锁屏唤醒' }, { nodeId: otaPrompt.frame.id, name: '系统 · 更新与重启' }, { nodeId: voiceNotice.frame.id, name: '系统 · 家长语音通知' }, { nodeId: low.frame.id, name: '系统 · 低电量' }];
page.flowStartingPoints = [...new Map(startingPoints.map(flow => [flow.nodeId, flow])).values()];
const all = roots.flatMap(root => [root, ...root.findAll(() => true)]);
const counts = {}; all.forEach(n => { counts[n.type] = (counts[n.type] || 0) + 1; });
return {
  createdNodeIds: [...new Set(all.map(n => n.id))], mutatedNodeIds: [page.id], counts,
  frames: Object.fromEntries(Object.entries(frames).map(([key, entry]) => [key, { id: entry.frame.id, name: entry.frame.name, screenId: entry.screen.id, aiKeyId: entry.ai.id, returnKeyId: entry.back.id, controls: Object.fromEntries(Object.entries(entry.controls).map(([name, node]) => [name, node.id])) }])),
  fontCheck: all.filter(n => n.type === 'TEXT').every(n => n.fontName.family === 'Noto Sans SC'),
  homeDestination: home.id,
  note: 'Independent startup-and-binding flow; QR is the source demo placeholder, not a live binding code.'
};
