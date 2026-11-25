import { demoVersion } from '../shared/demo-version.js';

const caret = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
const back = '<button class="onboard-icon-button" data-account-back type="button" aria-label="返回"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>';
const titles = {
  settings: '家庭设置', guide: '产品使用指南', topic: '产品使用指南', about: '关于我们',
  privacy: '隐私政策', agreement: '用户协议', support: '联系客服', reminder: '来电提醒指引', log: '上传日志',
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
      ['首页与按键', '在主屏左右滑动可切换五个频道。点啵啵或短按 A 键进入 AI 问问，按住 A 说话。短按 B 返回或解锁。挑战倒计时中短按 B 暂停或继续。长按 B 三秒开关机。'],
      ['找故事', '在「找故事」查看最近收听和我的收藏，也可按分类选专辑、播放分集。', 'stories'],
      ['爱探索与探索图鉴', '点「爱探索」，可直接选择拍照识图、彩虹调音瓶子、探索图鉴、互动剧场、种子旅行或职业道具。识图后可以追问或听相关故事。探索图鉴记录知识卡、声音豆和冒险三类收藏。', 'explore'],
      ['能量豆喂养与装扮', '点主页爱心查看亲密度和能量豆。喂 2 颗豆增加 5 分亲密度，也可以用豆解锁波波装扮，或请认识的朋友来做客。'],
      ['互动剧场、种子旅行与职业道具', '在「爱探索」点「互动剧场」进入恐龙岛，点路线卡探索四个结局，按 B 返回。点「种子旅行」可吹飞蒲公英、收回信、请朋友做客。点「职业道具」可扮演消防员、小医生或宇航员。', 'explore'],
      ['语音英语陪练与边听边问', '对啵啵说「跟我练英语」进入陪练，说「说中文」或点「切回中文」结束。听故事时按 A 可点已听片段的问题；示范分集播完后可参加听后闯关。', 'stories'],
      ['家庭与好友', '滑到「家庭与好友」，点大图标打开联系人列表，再点家人的名字拨打电话。收到来电时可点「接听」或短按 AI 键。', 'family'],
      ['设置与快捷设置', '滑到「设置」可直接调整声音与亮度、查看会员权益和晚安计划，也可恢复出厂设置。从屏幕上沿下滑可打开快捷设置。', 'settings'],
    ],
  },
  app: {
    label: '家长 App', cover: './assets/children-mascot-transparent.png',
    topics: [
      ['连接我的啵啵', '在「守护」点「连接我的啵啵」。设备显示二维码后，在手机点「识别演示二维码」，选择家庭身份、填写宝贝资料，再点「与设备建立连接」。设备自动确认后，点「开始陪伴」。'],
      ['守护与今日轨迹', '在「守护」点最近位置，切换「实时位置」和「今日轨迹」查看演示路线。「今天」汇总听聊、拍照、种子旅行和挑战动态。展开「探索图鉴」查看与设备同步的三类收藏和能量豆。'],
      ['给孩子打电话或发语音', '在「守护」的设备卡上，点带有宝贝昵称的「打给」按钮呼叫设备。点「消息」可听孩子的回信，或按住说话、松开发送。', 'family'],
      ['陪伴时刻', '在「守护 → 陪伴时刻」发起刷牙、收玩具挑战或寄出秘密信号。完成的挑战会出现在「今天」里。', 'family'],
      ['选故事和定时播放', '在「故事」可搜索专辑、选集投播，也可免费投播恐龙岛互动剧场。点页面底部晚安仪式卡，设置睡前播放时间、时长、专辑和重复星期。', 'stories'],
      ['儿童档案与 AI 对话', '在「我的」点儿童档案旁的「编辑」，可调整昵称、性别、生日和年龄段。在「设备与陪伴设置」调整 AI 对话、上课禁用、每日时长、拍照权限和家庭通讯录。', 'settings'],
      ['主动陪伴与提醒', '在「我的」可以关闭主动陪伴的闲置邀约，或切换「孩子想听 VIP 提醒」。设备离线时，主动陪伴设置在重连后生效。', 'settings'],
      ['隐私与拍照权限', '在「我的 → 隐私与拍照权限」设置允许设备拍照，以及是否在本机留存此后拍下的孩子视角缩略图。', 'settings'],
      ['内容白名单', '在「我的 → 内容白名单」开启开关，至少勾选一个分类并保存。设备联网确认后，孩子只能收听所选分类内的专辑，免费互动剧场仍可打开。', 'settings'],
    ],
  },
};
const guideImage = (asset) => asset ? `./assets/bobo-modes/${asset}.webp` : './assets/onboarding-device.webp';
const handsets = ['华为手机', '小米手机', 'OPPO 手机', '荣耀手机', 'iPhone 手机', 'vivo 手机'];
const decisions = {
  delete: ['清除本地家庭数据？', '此操作将清除当前浏览器里的宝贝资料、设备绑定、使用记录和会员演示数据。清除后需要重新连接设备。', '确认清除'],
};

export const renderAccountLinks = () => [
  ['guide', '使用指南'], ['log', titles.log], ['support', titles.support], ['about', titles.about], ['settings', titles.settings],
].map(([route, label]) => row(label, route, { icon: route })).join('');

export function mountAccountSubpages(root, { onDelete, onSubpageChange }) {
  const stack = ['main'];
  let guideGroup = 'device';
  let topic;
  const expanded = { device: false, app: false };
  let guideScroll = 0;
  let dialog;
  let opener;
  let timer;

  function toast(text) {
    const popup = root.querySelector('.setup-account-toast');
    popup.textContent = text;
    popup.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { popup.hidden = true; }, 1800);
  }

  function content(page) {
    switch (page) {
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
    }
  }

  function render(scrollTop = 0) {
    clearTimeout(timer);
    const page = stack.at(-1);
    const subpage = page !== 'main';
    root.hidden = !subpage;
    onSubpageChange(subpage);
    if (!subpage) { root.replaceChildren(); return; }
    root.innerHTML = `<section class="onboard-screen setup-account-screen" data-account-page="${page}">
      <header class="setup-account-nav">${back}<h1>${titles[page]}</h1></header>${content(page)}
      <p class="setup-account-toast" role="status" hidden></p></section>`;
    root.querySelector('.setup-account-screen').scrollTop = scrollTop;
    const heading = root.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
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
    stack.pop();
    render(stack.at(-1) === 'guide' ? guideScroll : 0);
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { accountRoute, accountDecision, accountGroup, accountTopic } = button.dataset;
    if (dialog && !accountDecision) return;
    if (accountDecision) {
      closeDialog();
      if (accountDecision === 'delete') onDelete();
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
    if (Object.hasOwn(decisions, accountRoute)) return showDecision(accountRoute, button);
    if (Object.hasOwn(titles, accountRoute)) navigate(accountRoute);
  });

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
  });
  render();
  return {
    open(route) { if (Object.hasOwn(titles, route)) navigate(route); },
    reset() {
      if (dialog) closeDialog();
      if (stack.length > 1) { stack.length = 1; render(); }
    },
  };
}
