import { demoVersion } from '../shared/demo-version.js';
import { formatTrafficExpiry, readTrafficDemo, renewTrafficDemo, trafficPlan } from '../shared/traffic-demo.js';

const caret = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
const back = '<button class="onboard-icon-button" data-account-back type="button" aria-label="返回"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>';
const titles = {
  settings: '家庭设置', guide: '产品使用指南', topic: '产品使用指南', about: '关于我们',
  privacy: '隐私政策', agreement: '用户协议', support: '联系客服', reminder: '来电提醒指引', log: '上传日志', traffic: '流量专区',
};
const documents = {
  agreement: 'Kid Buddy 是亲子陪伴产品的交互演示。你可以连接演示设备，创建宝贝资料，体验通话、故事播放和家庭互动。',
  privacy: '宝贝资料、设备连接信息和使用记录保存在当前浏览器中。你可以在「家庭设置」里清除本地家庭数据。',
};
const icons = {
  settings: 'M5 4h14v16H5zM12 8v8m-4-4h8m-7-3 6 6m0-6-6 6',
  guide: 'M4 5h16v14H4zM8 9h8m-8 4h4',
  log: 'M13 20H5V4h14v8M8 9h7m-7 4h4m2 4 4-4 4 4m-4-4v8',
  about: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18m-4 10a4 4 0 0 0 8 0',
  support: 'M4 14v-2a8 8 0 0 1 16 0v2m-16 0h4v5H4zm12 0h4v4l-3 3h-4',
};
const list = (children) => `<div class="setup-account-list">${children}</div>`;
const row = (label, route, { icon = '' } = {}) => `<button class="setup-account-row" type="button" data-account-route="${route}">
  ${icon ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[icon]}"/></svg>` : ''}
  <span>${label}</span>${caret}
</button>`;
const guideGroups = {
  device: {
    label: '设备操作', cover: './assets/onboarding-device.webp',
    topics: [
      ['首页与按键', '在首页左右滑动切换频道。点击啵啵或短按 AI 键进入 AI 问问；短按侧面电源键返回或解锁，长按可开关机。'],
      ['最近收听与找故事', '从啵啵主页向左滑，点「找故事」按分类选专辑。听过故事后，可以在分类清单里点「最近收听」接着听。家长也可以在 App 的「内容与设置」里搜索并投播。', 'stories'],
      ['爱探索', '点「爱探索」可以拍照识图，也可以打开「彩虹调音瓶子」，拍两种颜色合成声音豆。收集到的声音和声音豆图鉴都在「声音收集」里。', 'explore'],
      ['啵啵养成', '点啵啵主屏上的爱心，查看你和啵啵的亲密度。'],
      ['家庭与好友', '滑到「家庭与好友」，点联系人可以拨打电话。收到来电时可点「接听」或短按 AI 键。', 'family'],
      ['设置与快捷设置', '滑到「设置」可以调整设备；也可以从屏幕上沿向下滑动打开快捷设置，调整声音、亮度。', 'settings'],
    ],
  },
  app: {
    label: '家长 App', cover: './assets/children-mascot-transparent.png',
    topics: [
      ['连接我的啵啵', '在「守护」点击「连接我的啵啵」，识别设备上的演示二维码，再选择家庭身份并填写宝贝资料。'],
      ['守护与动态', '在「守护」查看设备状态和最近位置。「陪伴时刻」可以发起刷牙、收玩具挑战或寄出秘密信号。「今天」可以查看挑战记录和声音豆图鉴。'],
      ['给孩子打电话或发语音', '在「守护」点「打给孩子」呼叫设备，或点「发语音」进入会话，按住说话、松开发送。', 'family'],
      ['选故事和定时播放', '在「内容与设置」选择专辑投播到设备，也可以设置睡前播放时间、时长和内容。', 'stories'],
      ['儿童档案与 AI 对话', '在「内容与设置」编辑昵称、年龄段和 AI 对话开关。', 'settings'],
    ],
  },
};
const guideImage = (asset) => asset ? `./assets/bobo-modes/${asset}.webp` : './assets/onboarding-device.webp';
const handsets = ['华为手机', '小米手机', 'OPPO 手机', '荣耀手机', 'iPhone 手机', 'vivo 手机'];
const decisions = {
  traffic: ['模拟续订流量套餐？', '有效期延长 30 天。本次操作仅用于演示。', '确认模拟续订'],
  delete: ['清除本地家庭数据？', '此操作将清除当前浏览器里的宝贝资料、设备绑定、使用记录和会员演示数据。清除后需要重新连接设备。', '确认清除'],
};

export function mountAccount(root, { babyName, avatar = '', onDelete, onSubpageChange, onDirectBack = () => {} }) {
  const controller = new AbortController();
  const stack = ['main'];
  let guideGroup = 'device';
  let topic;
  const expanded = { device: false, app: false };
  let guideScroll = 0;
  let dialog;
  let opener;
  let timer;
  let directEntry = false;

  function toast(text) {
    const popup = root.querySelector('.setup-account-toast');
    popup.textContent = text;
    popup.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { popup.hidden = true; }, 1800);
  }

  function content(page) {
    switch (page) {
      case 'main':
        return `<header class="setup-account-hero">${avatar ? `<img src="${avatar}" alt="">` : ''}<h1 data-account-baby></h1></header>
          ${list(row(titles.settings, 'settings', { icon: 'settings' }))}
          ${list(row('使用指南', 'guide', { icon: 'guide' }) + row('上传日志', 'log', { icon: 'log' }) + row('关于我们', 'about', { icon: 'about' }) + row('联系客服', 'support', { icon: 'support' }))}`;
      case 'settings':
        return list(row('清除本地家庭数据', 'delete'));
      case 'guide': {
        const { label, cover, topics } = guideGroups[guideGroup];
        const isExpanded = expanded[guideGroup];
        return `<div class="setup-account-model" role="group" aria-label="指南分类">
          ${Object.entries(guideGroups).map(([key, group]) => `<button data-account-group="${key}" type="button" aria-pressed="${key === guideGroup}">${group.label}</button>`).join('')}
          </div><div class="setup-account-guide-banner" data-group="${guideGroup}"><img src="${cover}" alt=""></div>
          <section class="setup-account-guide" aria-label="${label}">
          <div id="setup-account-topics">${topics.slice(0, isExpanded ? topics.length : 4).map(([title, , asset], index) => `<button type="button" data-account-topic="${index}"><img src="${guideImage(asset)}" alt=""><span>${title}</span></button>`).join('')}</div>
          <button class="setup-account-expand" type="button" data-account-expand aria-expanded="${isExpanded}" aria-controls="setup-account-topics">${isExpanded ? '收起' : '展开'}${caret}</button></section>`;
      }
      case 'topic': {
        const [title, description] = topic;
        return `<article class="setup-account-document"><h2>${title}</h2><p>${description}</p></article>`;
      }
      case 'about':
        return `<div class="setup-account-brand"><strong>Kid<br>Buddy</strong><p>Demo ${demoVersion}</p></div>
          ${list(row('Kid Buddy 隐私政策', 'privacy') + row('用户协议', 'agreement'))}`;
      case 'privacy': case 'agreement':
        return `<article class="setup-account-document"><h2>${titles[page]}</h2><p>${documents[page]}</p></article>`;
      case 'support':
        return `${list(row('使用攻略', 'guide') + row('来电提醒指引', 'reminder'))}
          <footer class="setup-account-footer"><p>在线客服 · 演示未接入</p></footer>`;
      case 'reminder':
        return `<article class="setup-account-document"><h2>Kid Buddy App 接收不到设备来电提醒</h2>${handsets.map((handset, index) => `<details><summary>${index + 1}. ${handset}</summary><p>在手机系统设置中找到 Kid Buddy，打开通知权限，允许声音和锁屏提醒，再检查勿扰模式。</p></details>`).join('')}</article>`;
      case 'log':
        return `<article class="setup-account-document"><h2>演示提交</h2><p>模拟提交最近 7 天的设备和 App 日志，用于展示故障反馈流程。</p></article>
          <footer class="setup-account-footer"><button class="onboard-primary" type="button" data-account-upload>模拟提交日志</button></footer>`;
      case 'traffic': {
        const until = readTrafficDemo();
        return `<article class="setup-account-document setup-traffic"><h2>示例套餐</h2><p><strong>${trafficPlan.name}</strong></p>
          <p data-traffic-expiry>${until > Date.now() ? '有效期至' : '已到期于'} ${formatTrafficExpiry(until)}</p>
          <label for="traffic-usage">示例用量 ${trafficPlan.usedGB} / ${trafficPlan.totalGB} GB</label>
          <meter id="traffic-usage" min="0" max="${trafficPlan.totalGB}" value="${trafficPlan.usedGB}">${trafficPlan.usedGB} GB</meter>
          <p>套餐、用量和续订均为演示数据。</p></article>
          <footer class="setup-account-footer"><button class="onboard-primary" type="button" data-account-action="traffic">模拟续订</button></footer>`;
      }
    }
  }

  function render(scrollTop = 0) {
    clearTimeout(timer);
    const page = stack.at(-1);
    const subpage = page !== 'main';
    root.innerHTML = `<section class="onboard-screen setup-account-screen" data-account-page="${page}">
      ${subpage ? `<header class="setup-account-nav">${back}<h1>${titles[page]}</h1></header>` : ''}${content(page)}
      <p class="setup-account-toast" role="status" hidden></p></section>`;
    if (!subpage) root.querySelector('[data-account-baby]').textContent = babyName || '没有宝贝信息';
    root.querySelector('.setup-account-screen').scrollTop = scrollTop;
    onSubpageChange(subpage);
    if (subpage) {
      const heading = root.querySelector('h1');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function closeDialog() {
    dialog.remove();
    dialog = undefined;
    root.querySelector('.setup-account-screen').inert = false;
    opener?.focus();
  }

  function showDecision(action, button) {
    const [title, description, confirm] = decisions[action];
    opener = button;
    root.querySelector('.setup-account-screen').inert = true;
    root.insertAdjacentHTML('beforeend', `<div class="setup-account-overlay">
      <section role="dialog" aria-modal="true" aria-labelledby="setup-account-decision">
        <h2 id="setup-account-decision">${title}</h2>${description ? `<p>${description}</p>` : ''}
        <div><button type="button" data-account-decision="cancel">取消</button><button class="onboard-primary" type="button" data-account-decision="${action}">${confirm}</button></div>
      </section></div>`);
    dialog = root.querySelector('.setup-account-overlay');
    dialog.querySelector('button').focus();
  }

  function navigate(to) {
    stack.push(to);
    render();
  }

  function goBack() {
    if (stack.length <= 1) return;
    if (stack.length === 2 && directEntry) return onDirectBack();
    stack.pop();
    render(stack.at(-1) === 'guide' ? guideScroll : 0);
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { accountRoute, accountAction, accountDecision, accountGroup, accountTopic } = button.dataset;
    if (dialog && !accountDecision) return;
    if (accountDecision) {
      closeDialog();
      if (accountDecision === 'delete') onDelete();
      if (accountDecision === 'traffic') {
        const until = renewTrafficDemo();
        root.querySelector('[data-traffic-expiry]').textContent = `有效期至 ${formatTrafficExpiry(until)}`;
        toast('模拟续订成功');
      }
      return;
    }
    if (Object.hasOwn(button.dataset, 'accountBack')) return goBack();
    if (accountGroup) {
      guideGroup = accountGroup;
      render();
      root.querySelector(`[data-account-group="${guideGroup}"]`).focus();
      return;
    }
    if (Object.hasOwn(button.dataset, 'accountExpand')) {
      expanded[guideGroup] = !expanded[guideGroup];
      render(root.querySelector('.setup-account-screen').scrollTop);
      root.querySelector('[data-account-expand]').focus({ preventScroll: true });
      return;
    }
    if (accountTopic !== undefined) {
      guideScroll = root.querySelector('.setup-account-screen').scrollTop;
      topic = guideGroups[guideGroup].topics[Number(accountTopic)];
      return navigate('topic');
    }
    if (Object.hasOwn(button.dataset, 'accountUpload')) return toast('日志演示提交完成');
    if (Object.hasOwn(decisions, accountAction)) return showDecision(accountAction, button);
    if (Object.hasOwn(decisions, accountRoute)) return showDecision(accountRoute, button);
    if (Object.hasOwn(titles, accountRoute)) navigate(accountRoute);
  }, { signal: controller.signal });

  root.addEventListener('keydown', (event) => {
    if (dialog && event.key === 'Tab') {
      const [cancel, confirm] = dialog.querySelectorAll('button');
      if (document.activeElement === (event.shiftKey ? cancel : confirm)) {
        event.preventDefault();
        (event.shiftKey ? confirm : cancel).focus();
      }
      return;
    }
    if (event.key !== 'Escape') return;
    if (dialog) closeDialog();
    else goBack();
  }, { signal: controller.signal });
  render();
  const destroy = () => { clearTimeout(timer); controller.abort(); };
  // 供「我的」直接跳到某个子页（使用指南/上传日志/关于我们/联系客服）。
  destroy.navigate = (route, { fromMy = false } = {}) => {
    if (!Object.hasOwn(titles, route)) return false;
    directEntry = fromMy;
    stack.length = 1;
    stack.push(route);
    render();
    return true;
  };
  return destroy;
}
