import { mountAuth } from './onboarding-auth.js';
import { commerceKey } from '../shared/commerce.js';
import { guardChatKey, guardUsageKey, pendingDailyLimitKey } from '../shared/guard-activity.js';
import { personalLibraryKey } from '../shared/personal-library-store.js';
import { membershipCacheKey } from '../shared/membership-rules.js';
import { notifySettingsKey } from '../shared/notify-settings.js';
import { deviceScheduleKey } from '../shared/listening-schedule.js';
import { deviceFocusKey, parentFocusKey } from '../shared/focus-plan.js';
import { mountAccount } from './onboarding-account.js';
import { mountScan } from './onboarding-scan.js';

const storageKey = 'kidbuddy-parent-setup-v1';
const runtimeKeys = [commerceKey, guardChatKey, guardUsageKey, pendingDailyLimitKey, personalLibraryKey, 'kidbuddy.parent-schedule.v1', deviceScheduleKey, parentFocusKey, deviceFocusKey, 'kidbuddy.parent-family.v1', notifySettingsKey, membershipCacheKey];
// 注销账号或重走新手引导时，清掉会员、用量、聊天、收藏等运行时数据，避免新账号继承旧状态。
const clearRuntimeData = () => {
  try { runtimeKeys.forEach((key) => localStorage.removeItem(key)); } catch { /* 预览环境可能禁用存储 */ }
};
const reloadApp = () => setTimeout(() => location.reload(), 0);
const emptySetup = () => ({ consent: false, account: '', profile: null, bound: false, started: false, progress: null });
const readSetup = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return { ...emptySetup(), ...saved, bound: saved?.bound ?? Boolean(saved?.profile) };
  } catch {
    return emptySetup();
  }
};

const familyRoles = [
  ['爸爸', 'father'], ['妈妈', 'mother'], ['爷爷', 'paternal-grandfather'],
  ['奶奶', 'paternal-grandmother'], ['外公', 'maternal-grandfather'], ['外婆', 'maternal-grandmother'],
];
const back = '<button class="onboard-icon-button onboard-back onboard-step-back" type="button" data-step-back aria-label="返回"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>';
const showDate = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const localISODate = () => {
  const today = new Date();
  return new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

function mountChild(root, { child, onChoose, onBack }) {
  root.innerHTML = `
    <div class="onboard-screen onboard-child">
      ${back}
      <h1>选择要绑定的宝贝</h1>
      <button class="onboard-child-option" data-choice="existing" type="button">
        <img src="./assets/onboarding/child.webp" alt="">
        <span data-child-name></span><i aria-hidden="true"></i>
      </button>
      <button class="onboard-child-option" data-choice="new" type="button">
        <span class="onboard-plus" aria-hidden="true">+</span>
        <span>新建宝贝</span><i aria-hidden="true"></i>
      </button>
    </div>`;
  root.querySelector('[data-child-name]').textContent = child.name;
  root.querySelector('[data-choice="existing"]').onclick = () => onChoose(child);
  root.querySelector('[data-choice="new"]').onclick = () => onChoose({ name: '', gender: '', birthday: '' });
  root.querySelector('[data-step-back]').onclick = onBack;
}

function mountRole(root, { role = '', onNext, onBack }) {
  const custom = Boolean(role) && !familyRoles.some(([name]) => name === role);
  root.innerHTML = `
    <form class="onboard-screen onboard-details onboard-role">
      ${back}
      <header class="onboard-details-title"><h1>请选择您的家庭身份</h1></header>
      <div class="onboard-glass">
        <fieldset class="onboard-roles">
          <legend class="onboard-sr-only">家庭身份</legend>
          ${familyRoles.map(([name, image]) => `
            <label class="onboard-role-choice">
              <input class="onboard-sr-only" type="radio" name="role" value="${name}" ${name === role ? 'checked' : ''}>
              <img src="./assets/onboarding/${image}.webp" alt=""><span>${name}</span>
            </label>`).join('')}
          <label class="onboard-role-choice">
            <input class="onboard-sr-only" type="radio" name="role" value="custom" ${custom ? 'checked' : ''}>
            <span class="onboard-plus" aria-hidden="true">+</span><span>自定义</span>
          </label>
        </fieldset>
        <label class="onboard-custom" ${custom ? '' : 'hidden'}>自定义家庭身份
          <input type="text" name="custom" maxlength="12" ${custom ? 'required' : 'disabled'}>
        </label>
      </div>
      <p class="onboard-bind-error onboard-role-error" role="alert" hidden>请选择您的家庭身份</p>
      <button class="onboard-primary onboard-profile-cta" type="submit">下一步</button>
    </form>`;
  const form = root.querySelector('form');
  const error = root.querySelector('.onboard-role-error');
  const customInput = form.elements.custom;
  customInput.value = custom ? role : '';
  form.addEventListener('change', (event) => {
    if (event.target.name !== 'role') return;
    error.hidden = true;
    const selectedCustom = form.elements.role.value === 'custom';
    customInput.closest('label').hidden = !selectedCustom;
    customInput.disabled = !selectedCustom;
    customInput.required = selectedCustom;
    if (selectedCustom) customInput.focus();
  });
  customInput.addEventListener('input', () => customInput.setCustomValidity(''));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const selection = form.elements.role.value;
    const value = selection === 'custom' ? customInput.value.trim() : selection;
    if (value) return onNext(value);
    error.hidden = false;
    if (selection === 'custom') customInput.focus();
    else form.querySelector('input[name="role"]').focus();
  });
  root.querySelector('[data-step-back]').onclick = onBack;
}

function mountProfile(root, { draft, onDraftChange, onSave, onBack }) {
  root.innerHTML = `
    <form class="onboard-screen onboard-details onboard-profile">
      ${back}
      <header class="onboard-details-title"><h1>填写宝贝信息</h1></header>
      <div class="onboard-glass">
        <label class="onboard-field"><span>宝贝昵称</span>
          <input name="nickname" type="text" maxlength="16" autocomplete="off" required>
        </label>
        <fieldset class="onboard-field">
          <legend>性别</legend>
          <div class="onboard-genders">
            <label><input class="onboard-sr-only" type="radio" name="gender" value="boy" required><span><b aria-hidden="true">♂</b> 男孩</span></label>
            <label><input class="onboard-sr-only" type="radio" name="gender" value="girl" required><span><b aria-hidden="true">♀</b> 女孩</span></label>
          </div>
        </fieldset>
        <label class="onboard-field"><span>出生年月日</span>
          <span class="onboard-birthday">
            <input name="birthday" type="date" max="${localISODate()}" required>
            <span class="onboard-date-copy" aria-hidden="true"></span>
          </span>
        </label>
      </div>
      <button class="onboard-primary onboard-profile-cta" type="submit">与设备建立连接</button>
    </form>`;
  const form = root.querySelector('form');
  const nickname = form.elements.nickname;
  const birthday = form.elements.birthday;
  nickname.value = draft.name;
  form.elements.gender.value = draft.gender;
  birthday.value = draft.birthday;
  const dateCopy = root.querySelector('.onboard-date-copy');
  const updateDraft = () => {
    draft.name = nickname.value;
    draft.gender = form.elements.gender.value;
    draft.birthday = birthday.value;
    const date = birthday.valueAsDate;
    dateCopy.textContent = date ? showDate.format(date) : '选择日期';
    dateCopy.classList.toggle('is-placeholder', !date);
    nickname.setCustomValidity('');
  };
  updateDraft();
  const rememberDraft = () => {
    updateDraft();
    onDraftChange(draft);
  };
  form.addEventListener('input', rememberDraft);
  form.addEventListener('change', rememberDraft);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    updateDraft();
    if (nickname.value.trim()) onSave({ ...draft, name: nickname.value.trim() });
    else {
      nickname.setCustomValidity('请输入宝贝昵称');
      nickname.reportValidity();
    }
  });
  root.querySelector('[data-step-back]').onclick = onBack;
}

function mountReady(root, onFinish) {
  root.innerHTML = `
    <div class="onboard-screen onboard-details onboard-ready">
      <div class="onboard-ready-copy">
        <span aria-hidden="true">✓</span>
        <h1>设备已连接</h1>
      </div>
      <button class="onboard-primary onboard-profile-cta" type="button">开始陪伴</button>
    </div>`;
  root.querySelector('button').onclick = onFinish;
}

export function createOnboarding(shell, { onProfileChange, onScan, onBind, onOpenGuard, onFinish, onStepChange, onForgetBinding }) {
  const root = shell.querySelector('.onboard-view');
  const tabs = shell.querySelector('.onboard-tabs');
  const bindTab = tabs.querySelector('[data-onboard-tab="scan"]');
  const accountTab = tabs.querySelector('[data-onboard-tab="account"]');
  let setup = readSetup();
  let cleanup;
  let flow;
  const save = (patch) => {
    setup = { ...setup, ...patch };
    try { localStorage.setItem(storageKey, JSON.stringify(setup)); } catch { /* Storage can be disabled in a preview. */ }
  };
  const resetView = () => {
    cleanup?.();
    cleanup = undefined;
    root.replaceChildren();
  };
  const goToBindingStep = (step, fields = {}) => {
    save({ progress: { ...setup.progress, ...fields, step } });
    show(step);
  };
  const pairingStep = () => {
    if (setup.bound && !setup.started) return 'ready';
    const progress = setup.progress;
    if (progress?.draft && ['role', 'profile'].includes(progress.step)) return progress.step;
    return progress?.step === 'child' ? 'child' : 'scan';
  };
  const finish = () => {
    save({ started: true });
    onFinish();
  };
  const accountAction = (remove) => {
    if (remove) clearRuntimeData();
    save(remove ? emptySetup() : { account: '', progress: null });
    if (remove) onForgetBinding();
    onProfileChange(null);
    flow = 'login';
    show('auth');
    if (remove) reloadApp();
  };
  const onSubpageChange = (active) => {
    tabs.hidden = active;
    shell.dataset.scanning = String(active && shell.dataset.step === 'scan');
  };

  function show(step) {
    resetView();
    shell.hidden = false;
    shell.dataset.step = step;
    shell.dataset.scanning = 'false';
    tabs.hidden = step !== 'scan' && step !== 'account';
    bindTab.setAttribute('aria-pressed', String(step === 'scan'));
    accountTab.setAttribute('aria-pressed', String(step === 'account'));
    bindTab.querySelector('span').textContent = flow === 'account' || setup.started ? '返回守护' : '设备绑定';
    document.title = step === 'account' ? '账号管理 · Kid Buddy' : '新用户设置 · Kid Buddy';
    onStepChange(step);

    switch (step) {
      case 'auth':
        cleanup = mountAuth(root, {
          startAt: 'sms',
          consent: setup.consent,
          onConsent: () => save({ consent: true }),
          onLogin: (account) => {
            const keepProfile = setup.profile?.owner === account;
            const resetBinding = Boolean(setup.profile) && !keepProfile;
            save({ account, ...(!keepProfile && { profile: null, bound: false, started: false, progress: null }) });
            if (resetBinding) onForgetBinding();
            onProfileChange(setup.profile);
            if (flow === 'account') show('account');
            else if (setup.bound && !setup.started) show('ready');
            else onOpenGuard();
          },
        });
        break;
      case 'scan':
        cleanup = mountScan(root, {
          onScan,
          // 第一次连接还没有宝贝资料时，直接进入身份和资料填写。
          onBound: () => (setup.profile
            ? goToBindingStep('child')
            : goToBindingStep('role', { draft: { name: '', gender: '', birthday: '' }, role: '' })),
          onBack: onOpenGuard,
          onSubpageChange,
        });
        break;
      case 'account':
        cleanup = mountAccount(root, {
          account: setup.account,
          babyName: setup.profile?.name,
          avatar: setup.profile?.gender === 'boy' ? './assets/onboarding/account-avatar.webp'
            : setup.profile?.gender === 'girl' ? './assets/onboarding/child.webp' : '',
          onLogout: () => accountAction(false),
          onDelete: () => accountAction(true),
          onSubpageChange,
        });
        break;
      case 'child':
        if (!setup.profile) { show('role'); break; }
        mountChild(root, {
          child: setup.profile,
          onBack: () => show('scan'),
          onChoose: (child) => {
            const draft = { name: child.name, gender: child.gender, birthday: child.birthday };
            goToBindingStep('role', { draft, role: child.role || '' });
          },
        });
        break;
      case 'role':
        mountRole(root, {
          role: setup.progress.role,
          // 新用户没有宝贝列表可回，返回扫码页。
          onBack: () => goToBindingStep(setup.profile ? 'child' : 'scan'),
          onNext: (role) => goToBindingStep('profile', { role }),
        });
        break;
      case 'profile':
        mountProfile(root, {
          draft: { ...setup.progress.draft },
          onDraftChange: (draft) => save({ progress: { ...setup.progress, draft: { ...draft } } }),
          onBack: () => goToBindingStep('role'),
          onSave: async (child) => {
            const form = root.querySelector('form');
            form.inert = true;
            form.querySelector('.onboard-bind-error')?.remove();
            root.insertAdjacentHTML('beforeend', '<div class="onboard-progress"><div role="status"><i aria-hidden="true"></i>正在连接设备…</div></div>');
            const progress = root.querySelector('.onboard-progress');
            const profile = { ...child, role: setup.progress.role, owner: setup.account };
            try {
              await onBind();
              if (!form.isConnected) return;
              save({ profile, bound: true, started: false, progress: null });
              onProfileChange(profile);
              show('ready');
            } catch (error) {
              if (!form.isConnected) return;
              progress.remove();
              form.inert = false;
              const feedback = document.createElement('p');
              feedback.className = 'onboard-bind-error';
              feedback.setAttribute('role', 'alert');
              feedback.textContent = error.message;
              form.querySelector('.onboard-profile-cta').before(feedback);
              form.querySelector('.onboard-profile-cta').focus();
            }
          },
        });
        break;
      case 'ready':
        mountReady(root, finish);
        break;
    }
    if (!root.contains(document.activeElement)) {
      const heading = root.querySelector('h1');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
  }

  bindTab.onclick = () => {
    if (flow === 'account' || setup.bound && setup.started) onOpenGuard();
    else if (shell.dataset.step !== 'scan') show('scan');
  };
  accountTab.onclick = () => { if (shell.dataset.step !== 'account') show('account'); };
  return {
    get loggedIn() { return Boolean(setup.account); },
    get needsResume() { return Boolean(setup.account && (setup.progress || setup.bound && !setup.started)); },
    get binding() { return !setup.account ? 'unbound' : setup.bound ? 'bound' : setup.progress ? 'scanned' : 'unbound'; },
    get profile() { return setup.account ? setup.profile : null; },
    forgetBinding() {
      if (setup.bound || setup.progress) save({ bound: false, started: false, progress: null });
    },
    signOut(remove = false) {
      accountAction(remove);
    },
    open(mode, { restart = false } = {}) {
      if (restart) {
        clearRuntimeData();
        save(emptySetup());
        onProfileChange(null);
        reloadApp();
      } else if (flow === mode && !shell.hidden) return;
      flow = mode;
      if (!setup.account) show('auth');
      else if (mode === 'account') show('account');
      else if (mode === 'login') onOpenGuard();
      else show(pairingStep());
    },
    close() {
      flow = undefined;
      shell.hidden = true;
      resetView();
    },
  };
}
