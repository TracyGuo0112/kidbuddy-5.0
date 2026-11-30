import { clearAccountData, emptyFamilySetup, readFamilySetup, setupKey as storageKey } from '../shared/demo-reset.js';
import { ageGroupFromBirthday, ageGroupLabels, ageGroups } from '../shared/age-groups.js';
import { mountScan } from './onboarding-scan.js';

const reloadApp = () => {
  window.parent.postMessage({ type: 'phone-reload-demo' }, location.origin);
};
const ximalayaChildren = [
  { name: '朵朵', gender: 'girl', birthday: '2021-05-18' },
];
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const genderText = (gender) => gender === 'boy' ? '男孩' : gender === 'girl' ? '女孩' : '';
const avatarFor = (gender) => gender === 'boy' ? './assets/onboarding/account-avatar.webp' : './assets/onboarding/child.webp';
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
  const importList = [];
  if (child?.name) importList.push(child);
  ximalayaChildren.forEach((item) => {
    if (!importList.some((existing) => existing.name === item.name)) importList.push(item);
  });
  const importCards = importList.map((item, index) => {
    const recommended = item.ageGroup || ageGroupFromBirthday(item.birthday) || '3-6';
    const meta = [genderText(item.gender), `推荐 ${ageGroupLabels[recommended]}`].filter(Boolean).join(' · ');
    return `<button class="onboard-child-option" data-choice="import" data-index="${index}" type="button">
      <img src="${avatarFor(item.gender)}" alt="">
      <span class="onboard-child-copy"><strong data-child-name>${escapeHTML(item.name)}</strong><small>${escapeHTML(meta)}</small></span>
      <span class="onboard-child-tag">导入</span>
    </button>`;
  }).join('');
  root.innerHTML = `
    <div class="onboard-screen onboard-child">
      ${back}
      <h1>选择要绑定的宝贝</h1>
      ${importList.length ? `<p class="onboard-child-group">导入喜马拉雅儿童已有宝贝档案</p>${importCards}` : ''}
      <p class="onboard-child-group">或新建宝贝档案</p>
      <button class="onboard-child-option" data-choice="new" type="button">
        <span class="onboard-plus" aria-hidden="true">+</span>
        <span class="onboard-child-copy"><strong>新建宝贝档案</strong><small>手动填写昵称、性别与生日</small></span><i aria-hidden="true"></i>
      </button>
    </div>`;
  root.querySelectorAll('[data-choice="import"]').forEach((button) => {
    button.onclick = () => onChoose(importList[Number(button.dataset.index)], 'imported');
  });
  root.querySelector('[data-choice="new"]').onclick = () => onChoose({ name: '', gender: '', birthday: '', ageGroup: '' }, 'created');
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

function mountProfile(root, { draft, source = 'created', onDraftChange, onSave, onBack }) {
  const imported = source === 'imported';
  root.innerHTML = `
    <form class="onboard-screen onboard-details onboard-profile">
      ${back}
      <header class="onboard-details-title">
        <h1>${imported ? '确认宝贝信息' : '填写宝贝信息'}</h1>
        ${imported ? '<p class="onboard-import-note">已从喜马拉雅儿童导入，可按需微调</p>' : ''}
      </header>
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
        <fieldset class="onboard-field">
          <legend>内容与对话分龄</legend>
          <div class="onboard-genders onboard-ages">
            ${ageGroups.map((age) => `<label><input class="onboard-sr-only" type="radio" name="ageGroup" value="${age}" required><span>${ageGroupLabels[age]}<em data-rec="${age}" hidden>推荐</em></span></label>`).join('')}
          </div>
        </fieldset>
      </div>
      <button class="onboard-primary onboard-profile-cta" type="submit">与设备建立连接</button>
    </form>`;
  const form = root.querySelector('form');
  const nickname = form.elements.nickname;
  const birthday = form.elements.birthday;
  nickname.value = draft.name;
  form.elements.gender.value = draft.gender;
  birthday.value = draft.birthday;
  const initialAge = draft.ageGroup || ageGroupFromBirthday(draft.birthday) || '3-6';
  form.elements.ageGroup.value = initialAge;
  const dateCopy = root.querySelector('.onboard-date-copy');
  const syncRecommended = () => {
    const rec = ageGroupFromBirthday(birthday.value);
    root.querySelectorAll('[data-rec]').forEach((tag) => { tag.hidden = tag.dataset.rec !== rec; });
  };
  const updateDraft = () => {
    draft.name = nickname.value;
    draft.gender = form.elements.gender.value;
    draft.birthday = birthday.value;
    draft.ageGroup = form.elements.ageGroup.value;
    const date = birthday.valueAsDate;
    dateCopy.textContent = date ? showDate.format(date) : '选择日期';
    dateCopy.classList.toggle('is-placeholder', !date);
    syncRecommended();
    nickname.setCustomValidity('');
  };
  updateDraft();
  birthday.addEventListener('change', () => {
    const rec = ageGroupFromBirthday(birthday.value);
    if (rec) form.elements.ageGroup.value = rec;
    updateDraft();
    onDraftChange(draft);
  });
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
  let setup = readFamilySetup();
  let cleanup;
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
    save({ progress: step === 'scan' ? null : { ...setup.progress, ...fields, step } });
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
  const resetFamily = () => {
    clearAccountData();
    save(emptyFamilySetup());
    onForgetBinding();
    onProfileChange(null);
    reloadApp();
  };
  const restartSetup = () => {
    save({ bound: false, started: false, progress: null });
    onProfileChange(null);
  };
  const onSubpageChange = (active) => {
    shell.dataset.scanning = String(active && shell.dataset.step === 'scan');
  };

  function show(step) {
    resetView();
    shell.hidden = false;
    shell.dataset.step = step;
    shell.dataset.scanning = 'false';
    document.title = '扫码绑定 · Kid Buddy';
    onStepChange(step);

    switch (step) {
      case 'scan':
        cleanup = mountScan(root, {
          onScan,
          onBound: () => goToBindingStep('child'),
          onBack: () => { save({ progress: null }); onOpenGuard(); },
          onSubpageChange,
        });
        break;
      case 'child':
        mountChild(root, {
          child: setup.profile,
          onBack: () => goToBindingStep('scan'),
          onChoose: (child, source) => {
            const draft = {
              name: child.name || '',
              gender: child.gender || '',
              birthday: child.birthday || '',
              ageGroup: child.ageGroup || ageGroupFromBirthday(child.birthday) || '',
            };
            goToBindingStep('role', { draft, role: child.role || '', source });
          },
        });
        break;
      case 'role':
        mountRole(root, {
          role: setup.progress.role,
          onBack: () => goToBindingStep('child'),
          onNext: (role) => goToBindingStep('profile', { role }),
        });
        break;
      case 'profile':
        mountProfile(root, {
          draft: { ...setup.progress.draft },
          source: setup.progress.source || 'created',
          onDraftChange: (draft) => save({ progress: { ...setup.progress, draft: { ...draft } } }),
          onBack: () => goToBindingStep('role'),
          onSave: async (child) => {
            const form = root.querySelector('form');
            form.inert = true;
            form.querySelector('.onboard-bind-error')?.remove();
            root.insertAdjacentHTML('beforeend', '<div class="onboard-progress"><div role="status"><i aria-hidden="true"></i>正在连接设备…</div></div>');
            const progress = root.querySelector('.onboard-progress');
            const profile = { ...child, role: setup.progress.role, source: setup.progress.source || 'created' };
            try {
              await onBind({ babyName: profile.name, ageGroup: profile.ageGroup });
              if (!form.isConnected) return;
              save({ profile, bound: true, started: false, progress: null });
              onProfileChange(profile, { paired: true });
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

  return {
    get needsResume() { return Boolean(setup.progress || setup.bound && !setup.started); },
    get binding() { return setup.bound ? 'bound' : setup.progress ? 'scanned' : 'unbound'; },
    get profile() { return setup.profile; },
    updateChildProfile(fields) {
      if (!setup.bound || !setup.profile) return false;
      const { gender = setup.profile.gender, birthday = setup.profile.birthday, ageGroup = setup.profile.ageGroup } = fields;
      const name = typeof fields.name === 'string' ? fields.name.trim() : setup.profile.name;
      if (!name || name.length > 16 || !['boy', 'girl'].includes(gender) || !ageGroupFromBirthday(birthday)) return false;
      if (ageGroup !== undefined && !ageGroups.includes(ageGroup)) return false;
      save({ profile: { ...setup.profile, name, gender, birthday, ...(ageGroup && { ageGroup }) } });
      onProfileChange(setup.profile);
      return true;
    },
    forgetBinding() {
      if (setup.bound || setup.progress) save({ bound: false, started: false, progress: null });
      onProfileChange(null);
    },
    restartSetup,
    resetFamily,
    open() {
      if (shell.hidden) show(pairingStep());
    },
    close() {
      shell.hidden = true;
      resetView();
    },
  };
}
