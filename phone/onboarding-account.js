import { authDocuments } from './onboarding-auth.js';

const caret = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
const back = '<button class="onboard-icon-button" data-account-back type="button" aria-label="返回"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>';
const titles = {
  settings: '账号管理', guide: '产品使用指南', topic: '产品使用指南', about: '关于我们',
  privacy: '隐私政策', agreement: '用户协议', support: '联系客服', reminder: '来电提醒指引', fallback: '在线客服', log: '上传日志',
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
const guideData = {
  M1: ['产品外观', '首次使用', '设置', 'AI 问问', '连续对话', '故事问答', '语音唤醒', '双向通话', '拍照', 'APP 绑定设备'],
  M2: ['开机、绑定 APP 和设备', '定位', '家庭通讯', '好友列表', '听世界', '学英语', '趣探索', '玩运动', '设备管理', '定时熏听'],
};
const guideImage = (model, index) => index < 6
  ? `./assets/onboarding/guides/${model.toLowerCase()}-${index}.webp`
  : './assets/onboarding-device.webp';
const bindingGuide = '在守护页点「连接我的啵啵」，扫描设备二维码并填写宝贝信息。';
const guidance = {
  '产品外观': '右上侧的 AI 键用来发起对话或拍照。右侧的电源键短按返回，按住 3 秒可开关机。',
  '首次使用': bindingGuide,
  '开机、绑定 APP 和设备': bindingGuide,
  '设置': '从设备屏幕上沿向下滑动，可调整声音和亮度。',
  'AI 问问': '短按 AI 键进入聊天，按住 AI 键说话，松手即可发送。',
  '连续对话': '在 AI 问问中等待啵啵回答，再按住 AI 键继续提问。',
  '故事问答': '播放故事时短按 AI 键，按住说出想问的问题，回答结束后继续播放。',
  '语音唤醒': '短按 AI 键唤醒啵啵，然后按住 AI 键说话。',
  '双向通话': '在家长端的设备卡点击「通话」，孩子按 AI 键接听。',
  '拍照': '滑到「看一看」，按 AI 键拍照，查看识别结果。',
  'APP 绑定设备': bindingGuide,
  '定位': '在家长端设备卡选择「查看位置」。',
  '家庭通讯': '在家长端设备卡点击「通话」，或在消息页按住说话，松手发送语音。',
  '好友列表': '在家长端的「我的」中打开「家庭成员」，可以邀请或移除成员。',
  '听世界': '在设备主页左右滑动，选择「啵啵讲故事」，就能浏览和播放故事。',
  '学英语': '在设备上滑到「啵啵学英语」，点击啵啵开始练习。',
  '趣探索': '滑到「啵啵爱探索」，和啵啵一起认识新事物。',
  '玩运动': '滑到「啵啵陪你玩」，点击啵啵进入游戏模式。',
  '设备管理': '从设备屏幕上沿向下滑动打开快捷设置，也可以在家长端的「我的」页调整。',
  '定时熏听': '在家长端「我的」打开「定时熏听」，选择故事、时间和重复日期。',
};
const handsets = ['华为手机', '小米手机', 'OPPO 手机', '荣耀手机', 'iPhone 手机', 'vivo 手机'];
const decisions = {
  log: ['上传日志？', '', '上传'],
  logout: ['退出登录？', '', '退出'],
  delete: ['注销账号', '注销将清除本浏览器里的账号与宝贝演示资料。', '确认注销'],
};

export function mountAccount(root, { account, babyName, avatar = '', onLogout, onDelete, onSubpageChange }) {
  const controller = new AbortController();
  const stack = ['main'];
  let model = 'M1';
  let topic;
  const expanded = { M1: false, M2: false };
  let guideScroll = 0;
  let dialog;
  let opener;
  let timer;

  const displayDocument = (type) => {
    const [title, description] = authDocuments[type];
    return `<article class="setup-account-document"><h2>${title}</h2><p>${description}</p></article>`;
  };

  function content(page) {
    switch (page) {
      case 'main':
        return `<header class="setup-account-hero">${avatar ? `<img src="${avatar}" alt="">` : ''}<h1 data-account-baby></h1></header>
          ${list(row('账号管理', 'settings', { icon: 'settings' }))}
          ${list(row('使用指南', 'guide', { icon: 'guide' }) + row('上传日志', 'log', { icon: 'log' }) + row('关于我们', 'about', { icon: 'about' }) + row('联系客服', 'support', { icon: 'support' }))}`;
      case 'settings':
        return `${list('<div class="setup-account-row"><strong>登录账号</strong><small data-account-number></small></div>' + row('注销账号', 'delete'))}
          <footer class="setup-account-footer"><button type="button" class="onboard-primary setup-account-white" data-account-route="logout">退出登录</button></footer>`;
      case 'guide':
        return `<div class="setup-account-model" role="group" aria-label="产品型号">
          ${Object.keys(guideData).map((key) => `<button data-account-model="${key}" type="button" aria-pressed="${key === model}">Kid Buddy ${key}</button>`).join('')}
          </div><div class="setup-account-guide-banner" data-model="${model}"><img src="./assets/onboarding/guides/${model.toLowerCase()}-cover.webp" alt="Kid Buddy ${model}"></div>
          <section class="setup-account-guide" aria-label="功能指南">
          <div id="setup-account-topics">${guideData[model].slice(0, expanded[model] ? undefined : 4).map((label, index) => `<button type="button" data-account-topic="${index}"><img src="${guideImage(model, index)}" alt=""><span>${label}</span></button>`).join('')}</div>
          <button class="setup-account-expand" type="button" data-account-expand aria-expanded="${expanded[model]}" aria-controls="setup-account-topics">${expanded[model] ? '收起' : '展开'}${caret}</button></section>`;
      case 'topic':
        return `<article class="setup-account-document"><h2>${topic}</h2><p>${guidance[topic]}</p></article>`;
      case 'about':
        return `<div class="setup-account-brand"><strong>Kid<br>Buddy</strong><p>V7.2</p></div>
          ${list(row('Kid Buddy 隐私政策', 'privacy') + row('用户协议', 'agreement'))}`;
      case 'privacy': case 'agreement':
        return displayDocument(page);
      case 'support':
        return `${list(row('使用攻略', 'guide') + row('来电提醒指引', 'reminder'))}
          <footer class="setup-account-footer"><p>在线时间 09:00–22:00</p><button type="button" class="onboard-primary" data-account-route="fallback">Kid Buddy 在线客服</button></footer>`;
      case 'reminder':
        return `<article class="setup-account-document"><h2>Kid Buddy App 接收不到设备来电提醒</h2>${handsets.map((handset, index) => `<details><summary>${index + 1}. ${handset}</summary><p>在手机系统设置中找到 Kid Buddy，打开通知权限，允许声音和锁屏提醒，再检查勿扰模式。</p></details>`).join('')}</article>`;
      case 'fallback':
        return `${list(row('使用攻略', 'guide') + row('来电提醒指引', 'reminder'))}
          <footer class="setup-account-footer"><p>在线客服暂未接入（演示）。服务时间 09:00–22:00。</p></footer>`;
      case 'log':
        return `<article class="setup-account-document"><h2>上传日志</h2><p>上传最近 7 天的设备与 App 日志，帮助客服定位问题。日志不包含录音和照片，客服收到后会在 09:00–22:00 内回复。</p></article>
          <footer class="setup-account-footer"><button class="onboard-primary" type="button" data-account-upload>上传日志</button></footer>`;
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
    if (page === 'settings') root.querySelector('[data-account-number]').textContent = account;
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
    stack.pop();
    render(stack.at(-1) === 'guide' ? guideScroll : 0);
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { accountRoute, accountDecision, accountModel, accountTopic } = button.dataset;
    if (dialog && !accountDecision) return;
    if (accountDecision) {
      closeDialog();
      if (accountDecision === 'logout') onLogout();
      if (accountDecision === 'delete') onDelete();
      if (accountDecision === 'log') {
        const toast = root.querySelector('.setup-account-toast');
        toast.textContent = '日志上传成功 · 演示';
        toast.hidden = false;
        timer = setTimeout(() => { toast.hidden = true; }, 1800);
      }
      return;
    }
    if (Object.hasOwn(button.dataset, 'accountBack')) return goBack();
    if (accountModel) {
      model = accountModel;
      render();
      root.querySelector(`[data-account-model="${model}"]`).focus();
      return;
    }
    if (Object.hasOwn(button.dataset, 'accountExpand')) {
      expanded[model] = !expanded[model];
      render(root.querySelector('.setup-account-screen').scrollTop);
      root.querySelector('[data-account-expand]').focus({ preventScroll: true });
      return;
    }
    if (accountTopic !== undefined) {
      guideScroll = root.querySelector('.setup-account-screen').scrollTop;
      topic = guideData[model][Number(accountTopic)];
      return navigate('topic');
    }
    if (Object.hasOwn(button.dataset, 'accountUpload')) {
      const toast = root.querySelector('.setup-account-toast');
      toast.textContent = '日志上传成功 · 演示';
      toast.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(() => { toast.hidden = true; }, 1800);
      return;
    }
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
  destroy.navigate = (route) => {
    if (!Object.hasOwn(titles, route)) return false;
    stack.length = 1;
    stack.push(route);
    render();
    return true;
  };
  return destroy;
}
