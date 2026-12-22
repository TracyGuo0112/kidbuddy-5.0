import { demoVersion } from '../shared/demo-version.js';

const caret = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
const back = '<button class="onboard-icon-button" data-account-back type="button" aria-label="返回"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>';
const titles = {
  settings: '家庭设置', guide: '产品使用指南', topic: '产品使用指南', about: '关于我们',
  privacy: '隐私政策', agreement: '用户协议', support: '联系客服', reminder: '来电提醒指引', log: '上传日志',
};
const documents = {
  agreement: '欢迎使用喜马拉雅儿童 App 内的 Kid Buddy 智能陪伴服务。绑定设备并完善宝贝档案后，即可体验 4G 家庭通话、精选音频投播、AI 问答与英语陪练以及远程守护功能。',
  privacy: '我们仅在提供陪伴与守护服务所必需的范围内处理宝贝昵称、年龄分档、位置及互动摘要；拍照视角相册默认关闭，由家长在「隐私与拍照权限」中自主决定是否留存，且随时可在「家庭设置」中解绑设备并清除数据。',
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
      ['首页与按键', '在主屏左右循环滑动可切换五个频道。主屏或听专辑时按橙色 AI 键可进入对话，按住说话。侧边 B 键单按返回或解锁，双击锁屏，长按三秒开关机。'],
      ['波波的书房', '在「波波的书房」查看最近收听和我的收藏，也可按分类选专辑、播放分集。', 'stories'],
      ['波波的花园', '点「波波的花园」，可进入拍照识物、拍照识单词、调音瓶和种子旅行。收集到的卡片、IP 朋友和声音豆可在主屏亲密度里的「探索图鉴」查看。', 'explore'],
      ['能量值与 6 款装扮', '听故事、聊天和花园探索都能赚取能量值（每日上限 50 点）。点主页 5 颗爱心看关系进度条：可用 5 点能量喂波波涨亲密，或用纯能量兑换 6 款探险/可爱风装扮（换装同步涨亲密）；达 Lv.5 超级铁哥们后永久保级。'],
      ['语音英语陪练与边听边问', '在 AI 对话页顶弧点「中文｜ABC」或口说「跟我练英语」可切英语陪练。听故事时按橙色 AI 键可直接提问剧情或说「再听一遍」精准回放片段，答完 5 秒自动回原故事续播。', 'stories'],
      ['波波的朋友们', '滑到「波波的朋友们」，点大图标打开家庭通讯录，再点家人的名字发起通话或进语音信箱按住说话。收到来电时直接在圆屏点「接听」或「挂断」（AI 键仅用于语音对话，通话纯触屏防误触）；同时长按 A+B 键 2 秒可触发紧急 SOS 求助。', 'family'],
      ['波波的工具箱与下拉设置', '滑到「波波的工具箱」可管理息屏设置、设备信息、软件升级、重启/关闭设备及恢复出厂设置。从屏幕上沿下滑可调节音量与亮度。', 'settings'],
    ],
  },
  app: {
    label: '家长 App', cover: './assets/children-mascot-transparent.webp',
    topics: [
      ['连接我的波波', '在「守护」或「我的」点「连接我的波波」。设备开机自动 4G 联网显示二维码后，用喜马拉雅儿童 App 扫码，选择家庭身份并填写宝贝档案即可完成绑定，底部导航自动解锁「故事」Tab。'],
      ['守护、定位轨迹与紧急 SOS', '在「守护」点最近位置，可切换「实时位置」与「今日轨迹」并手动刷新定位。「今天」按时间倒序汇总 SOS、听故事、AI 对话、拍照、声音豆与种子旅行动态，18:00 自动定稿「晚餐一起聊」亲子开场白。'],
      ['给孩子打电话、发语音与秘密信号', '在「守护」的设备卡上，点带有宝贝昵称的「打给」按钮呼叫设备。点「消息」可听孩子的回信、按住说话，或在【按住说话】上方点击「埋一个秘密信号」定时寄出语音。', 'family'],
      ['选故事和定时播放', '在「故事」可搜索专辑、选集投播（家长主动投播不受白名单限制）。点页面顶部标题旁的晚安仪式胶囊，即可原地设置睡前时间、时长、专辑和重复星期。', 'stories'],
      ['儿童档案与 AI 对话', '在「我的」点儿童档案旁的「编辑」，可调整昵称、性别、生日和年龄段。在「设备与陪伴设置」调整 AI 对话、上课禁用、每日时长、拍照权限和家庭通讯录。', 'settings'],
      ['主动陪伴与提醒', '在「我的」可以关闭主动陪伴的闲置邀约；设备离线时，设置在重连后生效。「孩子想听 VIP 提醒」默认常开（22:00–07:00 自动夜间静默）。', 'settings'],
      ['隐私与拍照权限', '在「我的 → 隐私与拍照权限」设置允许设备拍照，以及是否在本机留存此后拍下的孩子视角缩略图。', 'settings'],
      ['内容白名单', '在「我的 → 内容白名单」开启开关，至少勾选一个分类并保存。设备联网确认后，孩子只能收听所选分类内的专辑。', 'settings'],
    ],
  },
};
const guideImage = (asset) => asset ? `./assets/bobo-modes/${asset}.webp` : './assets/onboarding-device.webp';
const handsets = ['华为手机', '小米手机', 'OPPO 手机', '荣耀手机', 'iPhone 手机', 'vivo 手机'];
const decisions = {
  delete: ['解绑当前设备？', '解绑后将断开本机与波波设备的绑定关系，设备会恢复待扫码状态，并清除当前关联的家庭记录，需重新扫码配对。', '确认解绑'],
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
        return list(row('解绑当前设备', 'delete'));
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
        return `<div class="setup-account-brand"><strong>Kid<br>Buddy</strong><p>版本 ${demoVersion}</p></div>
          ${list(row('Kid Buddy 隐私政策', 'privacy') + row('用户协议', 'agreement'))}`;
      case 'privacy': case 'agreement':
        return `<article class="setup-account-document"><h2>${titles[page]}</h2><p>${documents[page]}</p></article>`;
      case 'support':
        return `${list(row('使用攻略', 'guide') + row('来电提醒指引', 'reminder'))}
          <footer class="setup-account-footer"><p>在线客服 · 每日 08:00–22:00</p></footer>`;
      case 'reminder':
        return `<article class="setup-account-document"><h2>喜马拉雅儿童 App 接收不到设备来电提醒</h2>${handsets.map((handset, index) => `<details><summary>${index + 1}. ${handset}</summary><p>在手机系统设置中找到「喜马拉雅儿童」App，打开通知权限，允许声音、横幅和锁屏提醒，并关闭勿扰模式限制。</p></details>`).join('')}</article>`;
      case 'log':
        return `<article class="setup-account-document"><h2>上传设备与 App 诊断日志</h2><p>提交最近 7 天的设备和 App 运行日志，帮助技术团队快速排查连接、通话或播放异常（仅含运行状态，不含录音与照片隐私）。</p></article>
          <footer class="setup-account-footer"><button class="onboard-primary" type="button" data-account-upload>上传最近 7 天日志</button></footer>`;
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
    if (Object.hasOwn(button.dataset, 'accountUpload')) return toast('诊断日志已上传，感谢反馈');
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
