const assets = {"mic":"<svg width=\"24\" height=\"24\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#dff5e9\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"8\" y=\"2\" width=\"8\" height=\"13\" rx=\"4\"/><path d=\"M4.5 10.5v1a7.5 7.5 0 0 0 15 0v-1M12 19v3M8 22h8\"/></svg>","check":"<svg width=\"24\" height=\"24\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#dff5e9\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m5 12 4.5 4.5L19 7\"/></svg>","thinking":"<svg width=\"24\" height=\"24\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#eeebff\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"5\" cy=\"12\" r=\"1.5\" fill=\"#eeebff\"/><circle cx=\"12\" cy=\"12\" r=\"1.5\" fill=\"#eeebff\"/><circle cx=\"19\" cy=\"12\" r=\"1.5\" fill=\"#eeebff\"/></svg>","speaking":"<svg width=\"24\" height=\"24\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#dff5e9\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 9h4l5-4v14l-5-4H4Z\"/><path d=\"M17 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14\"/></svg>","dino":"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<svg viewBox=\"0 0 240 200\" xmlns=\"http://www.w3.org/2000/svg\" width=\"240\" height=\"200\"><ellipse cx=\"120\" cy=\"180\" rx=\"75\" ry=\"9\" fill=\"#000\" opacity=\".2\"/><path d=\"M75 132Q34 141 22 110Q25 159 80 160L92 181H112L108 149L138 150L143 182H166L159 138Q188 121 174 100L194 90Q211 81 207 58Q204 32 179 29L149 32Q124 39 130 77L110 99Q80 95 75 132Z\" fill=\"#9ec868\" stroke=\"#648b39\" stroke-width=\"3\"/><path d=\"M137 84Q168 100 201 76L197 88L174 100L158 117Q134 124 119 117\" fill=\"#dfe7a8\"/><path d=\"M156 53l3 11 8-10m8 0 4 10 7-11\" fill=\"#fff\"/><circle cx=\"172\" cy=\"45\" r=\"5\" fill=\"#203225\"/><circle cx=\"173\" cy=\"43\" r=\"1.7\" fill=\"#fff\"/><path d=\"M119 102l-12 18 16 2m5-16-8 17 12 1\" stroke=\"#648b39\" stroke-width=\"7\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"m90 111-12-8 4 18m19-16-9-14 0 17\" fill=\"#648b39\"/></svg>\n","unclear":"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<svg viewBox=\"0 0 240 200\" xmlns=\"http://www.w3.org/2000/svg\" width=\"240\" height=\"200\"><ellipse cx=\"120\" cy=\"180\" rx=\"75\" ry=\"9\" fill=\"#000\" opacity=\".2\"/><circle cx=\"120\" cy=\"99\" r=\"59\" fill=\"#52574e\" opacity=\".5\"/><path d=\"M104 79Q103 58 124 60Q144 61 143 79Q141 90 124 97L122 113\" fill=\"none\" stroke=\"#a4aa9c\" stroke-width=\"10\" stroke-linecap=\"round\"/><circle cx=\"121\" cy=\"135\" r=\"6\" fill=\"#a4aa9c\"/></svg>\n","wave":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"90\" height=\"15\" viewBox=\"0 0 90 15\"><rect x=\"0\" y=\"3\" width=\"6\" height=\"9\" rx=\"3\" fill=\"#b8e7ce\"/><rect x=\"14\" y=\"0\" width=\"6\" height=\"15\" rx=\"3\" fill=\"#b8e7ce\"/><rect x=\"28\" y=\"1.5\" width=\"6\" height=\"12\" rx=\"3\" fill=\"#b8e7ce\"/><rect x=\"42\" y=\"3\" width=\"6\" height=\"9\" rx=\"3\" fill=\"#b8e7ce\"/><rect x=\"56\" y=\"0\" width=\"6\" height=\"15\" rx=\"3\" fill=\"#b8e7ce\"/><rect x=\"70\" y=\"1.5\" width=\"6\" height=\"12\" rx=\"3\" fill=\"#b8e7ce\"/><rect x=\"84\" y=\"3\" width=\"6\" height=\"9\" rx=\"3\" fill=\"#b8e7ce\"/></svg>","focus":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"192\" height=\"144\" viewBox=\"0 0 192 144\"><path d=\"M0 33V12Q0 0 12 0H33m126 0h21q12 0 12 12v21m0 78v21q0 12-12 12h-21m-126 0H12q-12 0-12-12v-21\" fill=\"none\" stroke=\"#f7f5e6\" stroke-opacity=\".69\" stroke-width=\"1.8\"/></svg>"};
const copy = {"intro":"我是啵啵，一个 AI。\n我有时会答错，重要的事问问爸爸妈妈。","answer":"白天也能看见月亮。只是太阳太亮啦，有时不容易发现它。","storyAnswer":"孙悟空本领很大。他觉得自己受了委屈，就到天宫闹了一场。","camera":{"dino":{"label":"霸王龙","english":"Tyrannosaurus","answer":"它有大大的牙齿，是一种恐龙。"},"unclear":{"label":"我没看清","english":"","answer":"拿稳一点，再拍一次吧。"}}};
const shell = await figma.getNodeByIdAsync('3:2');
if (!shell || shell.type !== 'COMPONENT') throw new Error('Shared Kid Buddy shell is missing');
const regular = { family: 'Noto Sans SC', style: 'Regular' };
const bold = { family: 'Noto Sans SC', style: 'Bold' };
await Promise.all([figma.loadFontAsync(regular), figma.loadFontAsync(bold)]);
const page = figma.currentPage;
if (page.children.some(node => node.name === 'AI / 01 身份说明')) throw new Error('AI frames already exist; inspect before retrying');
const roots = [];
const frames = {};
const images = [];
const color = value => figma.util.solidPaint(value);
const makeText = (parent, name, value, width, size = 15, strong = false, fill = '#f8f5ff') => {
  const node = figma.createText();
  node.name = name;
  node.fontName = strong ? bold : regular;
  node.fontSize = size;
  node.lineHeight = { unit: 'PERCENT', value: 145 };
  node.fills = [color(fill)];
  node.textAlignHorizontal = 'CENTER';
  node.characters = value;
  node.resize(width, Math.max(size * 1.45, node.height));
  node.textAutoResize = 'HEIGHT';
  parent.appendChild(node);
  return node;
};
const layout = (parent, name, x, y, width, gap = 9, direction = 'VERTICAL') => {
  const node = figma.createAutoLayout(direction);
  node.name = name;
  node.fills = [];
  node.resize(width, 1);
  node.primaryAxisSizingMode = direction === 'VERTICAL' ? 'AUTO' : 'FIXED';
  node.counterAxisSizingMode = direction === 'VERTICAL' ? 'FIXED' : 'AUTO';
  node.counterAxisAlignItems = 'CENTER';
  node.itemSpacing = gap;
  parent.appendChild(node);
  node.x = x;
  node.y = y;
  return node;
};
const vector = (parent, name, svg, width, height = width) => {
  const node = figma.createNodeFromSvg(svg);
  node.name = name;
  node.resize(width, height);
  parent.appendChild(node);
  return node;
};
const bobo = (parent, width = 75, height = 60) => {
  const node = figma.createRectangle();
  node.name = '啵啵 / 独立透明图片';
  node.resize(width, height);
  node.fills = [{ type: 'IMAGE', imageHash: '112e715d457f3ce06c3027d0ea1f6220422f343b', scaleMode: 'FIT' }];
  parent.appendChild(node);
  images.push({ id: node.id, path: 'assets/children-mascot-transparent.png', width, height });
  return node;
};
const buttonMain = (name, y, fill, ink) => {
  const node = figma.createComponent();
  node.name = name;
  node.description = 'Editable action used by the AI conversation; label and width adapt to the action.';
  node.resize(222, 39);
  node.layoutMode = 'HORIZONTAL';
  node.primaryAxisSizingMode = 'FIXED';
  node.counterAxisSizingMode = 'FIXED';
  node.primaryAxisAlignItems = 'CENTER';
  node.counterAxisAlignItems = 'CENTER';
  node.cornerRadius = 20;
  node.fills = [color(fill)];
  node.paddingLeft = 12; node.paddingRight = 12;
  const label = makeText(node, 'Label', '知道啦', 198, 14, true, ink);
  label.layoutSizingHorizontal = 'FILL';
  label.layoutSizingVertical = 'HUG';
  page.appendChild(node);
  node.x = 5900; node.y = y;
  roots.push(node);
  return node;
};
const actionMain = buttonMain('AI / 组件 / 主要操作', 0, '#ffdf22', '#28220a');
const exampleMain = buttonMain('AI / 组件 / 问句入口', 90, '#332f18', '#f8f6e8');
const stopMain = buttonMain('AI / 组件 / 停止播报', 180, '#fff0c8', '#2e2b20');
const button = (parent, label, main = actionMain, width = 144) => {
  const node = main.createInstance();
  node.name = label;
  parent.appendChild(node);
  node.resize(width, 39);
  const labelNode = node.findOne(child => child.type === 'TEXT' && child.name === 'Label');
  labelNode.characters = label;
  return node;
};
const symbol = (parent, kind, size = 39) => {
  const node = figma.createAutoLayout();
  node.name = `状态图标 / ${kind}`;
  node.resize(size, size);
  node.primaryAxisSizingMode = 'FIXED';
  node.counterAxisSizingMode = 'FIXED';
  node.primaryAxisAlignItems = 'CENTER';
  node.counterAxisAlignItems = 'CENTER';
  node.cornerRadius = size / 2;
  node.fills = [color(kind === 'thinking' ? '#484578' : '#315d4e')];
  parent.appendChild(node);
  vector(node, kind, assets[kind], 21);
  return node;
};
const hotspot = (parent, name, x, y, w, h) => {
  const node = figma.createRectangle();
  node.name = name;
  node.resize(w, h);
  node.fills = [color('#ffffff')];
  node.opacity = 0.001;
  parent.appendChild(node);
  node.x = x; node.y = y;
  return node;
};
const board = (key, name, index, fill = '#000000') => {
  const frame = figma.createFrame();
  frame.name = name;
  frame.resize(480, 480);
  frame.fills = [];
  page.appendChild(frame);
  frame.x = 3100 + (index % 4) * 540;
  frame.y = Math.floor(index / 4) * 540;
  roots.push(frame);
  const body = shell.createInstance();
  frame.appendChild(body); body.x = 0; body.y = 0;
  const screen = figma.createFrame();
  screen.name = '圆屏 / 可编辑内容';
  screen.resize(300, 300); screen.cornerRadius = 150;
  screen.fills = [color(fill)]; screen.clipsContent = true;
  frame.appendChild(screen); screen.x = 90; screen.y = 90;
  const handle = hotspot(screen, '下拉设置入口', 105, 3, 90, 24);
  const line = figma.createRectangle(); line.name = '下拉提示'; line.resize(31, 3);
  line.cornerRadius = 1.5; line.fills = [color('#6d766c')];
  screen.appendChild(line); line.x = 134.5; line.y = 9;
  const ai = hotspot(frame, '橙色 AI 键', 322, 58, 116, 100);
  const back = hotspot(frame, '侧边返回键', 421, 197, 40, 86);
  const entry = { frame, screen, ai, back, handle, controls: {} };
  frames[key] = entry;
  return entry;
};
const intro = board('intro', 'AI / 01 身份说明', 0);
const introContent = layout(intro.screen, '身份说明内容', 48, 42, 204, 12);
bobo(introContent);
makeText(introContent, 'AI 身份说明', copy.intro, 204, 15);
intro.controls.confirm = button(introContent, '知道啦');

const idle = board('idle', 'AI / 02 待机与看一看', 1);
const idleContent = layout(idle.screen, 'AI 入口', 30, 30, 240, 7);
bobo(idleContent);
makeText(idleContent, '按住提示', '按住 AI 键说话', 240, 15.6, true);
const examples = layout(idleContent, '问句与相机入口', 0, 0, 222, 9);
idle.controls.audio = button(examples, '我想听科普故事', exampleMain, 222);
idle.controls.exactAudio = button(examples, '播放《西游记》', exampleMain, 222);
idle.controls.camera = button(examples, '看一看', exampleMain, 222);

const listening = board('recording', 'AI / 03 正在听你说', 2);
const listenContent = layout(listening.screen, '录音反馈', 33, 39, 234, 9);
bobo(listenContent, 90, 78);
symbol(listenContent, 'mic');
vector(listenContent, '收音波形', assets.wave, 90, 15);
makeText(listenContent, '录音状态', '正在听你说', 234, 15.6, true);
makeText(listenContent, '释放动作', '松手发送', 234, 12, false, '#adbbb2');

const thinking = board('thinking', 'AI / 04 想一想', 3);
const thinkContent = layout(thinking.screen, '思考反馈', 33, 48, 234, 9);
bobo(thinkContent, 90, 78);
symbol(thinkContent, 'thinking');
makeText(thinkContent, '思考状态', '想一想…', 234, 15.6, true);
makeText(thinkContent, '已听见的问题', '为什么白天能看见月亮？', 200, 11, false, '#9cafa5');

const answerFrame = (key, name, index, label, stopped = false, story = false) => {
  const entry = board(key, name, index);
  const header = layout(entry.screen, '回答状态', 54, 24, 192, 4.5);
  symbol(header, key === 'speaking' ? 'speaking' : 'check', 33);
  makeText(header, '回答阶段', label, 192, 15, true);
  const content = layout(entry.screen, '回答内容', 39, 87, 222, 9);
  const bubble = layout(content, 'AI 回答气泡', 0, 0, 216, 0);
  bubble.paddingTop = 12; bubble.paddingBottom = 12;
  bubble.paddingLeft = 12; bubble.paddingRight = 12;
  bubble.cornerRadius = 12; bubble.fills = [color('#17221d')];
  const answerText = makeText(bubble, '回答', copy.answer, 192, 15.3, false, '#f4fbf7');
  answerText.textAlignHorizontal = 'LEFT';
  if (story) {
    entry.controls.storyReturn = button(content, '继续听《西游记》\n03:12', exampleMain, 216);
    entry.controls.storyReturn.resize(216, 54);
  }
  if (key === 'speaking') {
    entry.controls.stop = button(entry.screen, '停止播报', stopMain, 150);
    entry.controls.stop.x = 75; entry.controls.stop.y = 225;
  }
  return entry;
};
const speaking = answerFrame('speaking', 'AI / 05 正在回答', 4, '正在回答');
const stopped = answerFrame('stopped', 'AI / 06 已停止播报', 5, '已停止播报', true);
const answered = answerFrame('answered', 'AI / 07 回答完成与故事恢复', 6, '回答完啦', false, true);

const retry = board('retry', 'AI / 08 我没听清', 7);
const retryContent = layout(retry.screen, '重说入口', 33, 45, 234, 9);
bobo(retryContent, 90, 81);
makeText(retryContent, '失败原因', '我没听清', 234, 15.6, true);
makeText(retryContent, '恢复提示', '可以再说一次', 234, 12, false, '#adbbb2');
retry.controls.retry = button(retryContent, '再说一次');

const offline = board('offline', 'AI / 09 暂时没网', 8);
const offlineContent = layout(offline.screen, '离线恢复', 33, 45, 234, 9);
bobo(offlineContent, 90, 81);
makeText(offlineContent, '网络状态', '暂时没网', 234, 15.6, true);
makeText(offlineContent, '离线出口', '可以回去听故事', 234, 12, false, '#adbbb2');
offline.controls.storyReturn = button(offlineContent, '继续听《西游记》\n03:12', exampleMain, 216);
offline.controls.storyReturn.resize(216, 54);

const camera = board('camera', '相机 / 01 拍照取景', 9, '#151a15');
const focus = vector(camera.screen, '取景框', assets.focus, 192, 144);
focus.x = 54; focus.y = 75;
const subject = vector(camera.screen, '恐龙 / 源码矢量', assets.dino, 210, 175);
subject.x = 45; subject.y = 62;
const cross = makeText(camera.screen, '对焦中心', '＋', 30, 21, false, '#ffffffa6');
cross.x = 135; cross.y = 135;
camera.controls.shutter = button(camera.screen, '拍照', exampleMain, 104);
camera.controls.shutter.x = 98; camera.controls.shutter.y = 228;

const cameraResult = (key, name, index, item) => {
  const entry = board(key, name, index, '#1f261c');
  const art = vector(entry.screen, '识别对象 / 源码矢量', assets[item], 129, 107.5);
  art.x = 85.5; art.y = 24;
  const card = layout(entry.screen, '识别结果卡片', 0, 114, 300, 3);
  card.paddingLeft = 42; card.paddingRight = 42; card.paddingTop = 9; card.paddingBottom = 27;
  card.cornerRadius = 24; card.fills = [color('#11140f')];
  makeText(card, '对象名称', copy.camera[item].label, 216, 18, true);
  if (copy.camera[item].english) makeText(card, '英文名称', copy.camera[item].english, 216, 10, false, '#ffdf22');
  makeText(card, '对象介绍', copy.camera[item].answer, 216, 12, false, '#d9ddcf');
  if (item !== 'unclear') vector(card, '正在播报', assets.wave, 90, 15);
  const row = layout(card, '识别后操作', 0, 0, 198, 6, 'HORIZONTAL');
  entry.controls.again = button(row, '再拍一张', actionMain, 96);
  entry.controls.home = button(row, '回到首页', exampleMain, 96);
  return entry;
};
const result = cameraResult('cameraResult', '相机 / 02 识别霸王龙', 10, 'dino');
const unclear = cameraResult('cameraUnclear', '相机 / 03 我没看清', 11, 'unclear');

const nav = (node, destination, trigger = { type: 'ON_CLICK' }) => node.setReactionsAsync([{ trigger, actions: [{ type: 'NODE', destinationId: destination.frame.id, navigation: 'NAVIGATE', transition: null, resetScrollPosition: false }] }]);
await Promise.all([
  nav(intro.controls.confirm, idle), nav(idle.controls.camera, camera),
  nav(idle.ai, listening), nav(listening.ai, thinking),
  nav(thinking.frame, speaking, { type: 'AFTER_TIMEOUT', timeout: 1.6 }),
  nav(speaking.controls.stop, stopped), nav(speaking.frame, answered, { type: 'AFTER_TIMEOUT', timeout: 3.5 }),
  ...[thinking, speaking, stopped, answered, retry, offline].map(entry => nav(entry.ai, listening)),
  nav(retry.controls.retry, idle), nav(camera.controls.shutter, result), nav(camera.ai, result),
  nav(result.controls.again, camera), nav(unclear.controls.again, camera),
  nav(result.frame, camera, { type: 'AFTER_TIMEOUT', timeout: 3 }),
]);
for (const entry of Object.values(frames)) {
  await entry.back.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }]);
}
const createdNodeIds = [...new Set(roots.flatMap(root => [root.id, ...root.findAll(() => true).map(node => node.id)]))];
const counts = {};
for (const root of roots) for (const node of [root, ...root.findAll(() => true)]) counts[node.type] = (counts[node.type] || 0) + 1;
return {
  createdNodeIds, counts, imageTargets: images,
  frames: Object.fromEntries(Object.entries(frames).map(([key, entry]) => [key, {
    id: entry.frame.id, name: entry.frame.name, screenId: entry.screen.id, aiKeyId: entry.ai.id, returnKeyId: entry.back.id,
    settingsEntryId: entry.handle.id, controls: Object.fromEntries(Object.entries(entry.controls).map(([name, node]) => [name, node.id])),
  }])),
  fontCheck: roots.flatMap(root => root.findAllWithCriteria({ types: ['TEXT'] })).every(node => node.fontName.family === 'Noto Sans SC'),
  note: 'Original transparent Bobo PNG fills are independent layers; no UI raster is imported. Hardware hold timing is demonstrated by sequential prototype steps.'
};
