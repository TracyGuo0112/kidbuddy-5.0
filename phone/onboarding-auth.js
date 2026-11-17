const carrierAccount = '138****0000';
const demoCode = '2468';
const validPhone = (value) => /^1[3-9]\d{9}$/.test(value);
const maskPhone = (value) => `${value.slice(0, 3)}****${value.slice(-4)}`;
const termsLink = (name, title) => `<button class="onboard-auth-link" type="button" data-auth-document="${name}">《${title}》</button>`;

export const authDocuments = {
  agreement: ['用户协议', '这是 Kid Buddy 的交互原型。你可以体验登录、新用户设置及设备绑定。请使用演示号码和页面提供的验证码。'],
  privacy: ['隐私政策', '原型在当前浏览器中保存你的设置。手机号码仅用于本次登录演示，原型不保存完整手机号，也不会发送短信。页面中的系统权限选项同样用于演示。'],
  carrier: ['天翼账号认证服务条款', '本机号码一键登录展示的是模拟号码。此操作不会读取设备号码或连接运营商。'],
};

const agreementLinks = `${termsLink('agreement', '用户协议')}${termsLink('privacy', '隐私政策')}`;
const backButton = '<button class="onboard-icon-button onboard-back onboard-auth-back" type="button" data-auth-action="back" aria-label="返回"><span aria-hidden="true"></span></button>';

function acknowledgment(carrier, checked) {
  return `<div class="onboard-auth-acknowledgment">
    <label><input type="checkbox" name="auth-acknowledgment" aria-label="我已阅读并同意相关条款" ${checked ? 'checked' : ''}><span>我已阅读并同意</span></label>${carrier ? `${termsLink('carrier', '天翼账号认证服务条款')} 和 ` : ''}${agreementLinks}
  </div>`;
}

function launchScreen() {
  return `<div class="onboard-auth-launch" aria-label="Kid Buddy">
    <div class="onboard-auth-launch-brand"><strong>Kid<br>Buddy</strong></div>
  </div>`;
}

function policyDialog() {
  return `<section class="onboard-auth-policy" aria-labelledby="onboard-auth-policy-title">
    <h1 id="onboard-auth-policy-title">APP 用户协议及隐私政策提示</h1>
    <p>请您在使用 Kid Buddy 前点击${termsLink('agreement', '用户协议')}和${termsLink('privacy', '隐私政策')}并仔细阅读。如您同意《用户协议》和《隐私政策》的全部内容。请点击“同意并继续”，开始使用我们的服务。</p>
    <button class="onboard-primary" type="button" data-auth-action="accept-policy">同意</button>
  </section>`;
}

function permissionDialog(permission) {
  const notification = permission === 'notifications';
  return `<section class="onboard-auth-permission ${notification ? 'onboard-auth-notifications' : 'onboard-auth-network'}" aria-labelledby="onboard-auth-permission-title">
    <h2 id="onboard-auth-permission-title">${notification ? '“Kid Buddy”想给你发送通知' : '允许“Kid Buddy”使用无线数据？'}</h2>
    <p>${notification ? '通知可能包括提醒、声音和图标标记。可在“设置”中配置相关功能。' : '关闭无线数据时，部分功能可能无法使用。'}</p>
    <div class="onboard-auth-permission-actions">
      ${notification
        ? '<button type="button" data-auth-action="notification-choice">不允许</button><button type="button" data-auth-action="notification-choice">允许</button>'
        : '<button type="button" data-auth-action="network-choice">无线局域网与蜂窝网络</button><button type="button" data-auth-action="network-choice">仅限无线局域网</button><button type="button" data-auth-action="network-choice">不允许</button>'}
    </div>
  </section>`;
}

function quickLogin(checked) {
  return `<div class="onboard-auth-quick">
    <h1>欢迎使用 Kid Buddy</h1>
    <p class="onboard-auth-account">${carrierAccount}</p>
    <button class="onboard-primary" type="button" data-auth-action="quick-login">本机号码一键登录</button>
    ${acknowledgment(true, checked)}
    <p class="onboard-auth-feedback" data-auth-feedback role="alert"></p>
    <button class="onboard-auth-link onboard-auth-sms-entry" type="button" data-auth-action="sms-entry">验证码登录</button>
  </div>`;
}

function authArtwork() {
  return `<div class="onboard-auth-art">
    <strong aria-label="Kid Buddy">Kid<br>Buddy</strong>
    <img src="./assets/bobo-modes/stories.webp" alt="" width="640" height="640">
  </div>`;
}

function smsLogin(checked, directSms) {
  const label = directSms ? '<label class="onboard-auth-field-label" for="onboard-auth-phone">手机号</label>' : '';
  const hint = directSms ? '<p class="onboard-auth-phone-hint" id="onboard-auth-phone-hint">演示号码 13800000000</p>' : '';
  return `${directSms ? authArtwork() : backButton}<div class="onboard-auth-sms">
    <h1>${directSms ? '手机号登录' : '欢迎使用 Kid Buddy'}</h1>
    ${directSms ? '' : '<p class="onboard-auth-subtitle">若该手机号未注册，我们将自动为您注册</p>'}
    <form class="onboard-auth-number" novalidate>
      ${label}
      <div class="onboard-auth-phone-field">
        ${directSms ? '<span class="onboard-auth-phone-prefix">+86</span>' : ''}
        <input type="tel" id="onboard-auth-phone" name="phone" ${directSms ? '' : 'placeholder="请输入手机号"'} aria-label="手机号" aria-describedby="${directSms ? 'onboard-auth-phone-hint ' : ''}onboard-auth-number-error" inputmode="numeric" maxlength="11" autocomplete="off">
      </div>
      ${hint}
      <button class="onboard-primary" type="submit" disabled>获取验证码</button>
      ${acknowledgment(false, checked)}
      <p class="onboard-auth-feedback" data-auth-feedback id="onboard-auth-number-error" role="alert"></p>
    </form>
  </div>`;
}

function verificationScreen(account, directSms) {
  const accountInfo = directSms
    ? `<div class="onboard-auth-verify-account"><p class="onboard-auth-subtitle">${account}</p><button class="onboard-auth-link" type="button" data-auth-action="back">更换手机号</button></div>`
    : `<p class="onboard-auth-subtitle">验证码已经发送至您的手机<br>${account}</p>`;
  const demoHint = directSms
    ? `<div class="onboard-auth-demo-code" id="onboard-auth-demo-code"><span>演示验证码</span><b>${demoCode}</b></div>`
    : `<p class="onboard-auth-demo-code" id="onboard-auth-demo-code">演示验证码 ${demoCode}</p>`;
  return `${directSms ? authArtwork() : backButton}<div class="onboard-auth-verify">
    <h1>输入验证码</h1>
    ${accountInfo}
    <div class="onboard-auth-code">
      <div class="onboard-auth-code-slots" aria-hidden="true">${'<span></span>'.repeat(4)}</div>
      <input type="text" name="code" aria-label="四位验证码" aria-describedby="onboard-auth-demo-code onboard-auth-code-error" maxlength="4" inputmode="numeric" autocomplete="one-time-code">
    </div>
    <button class="onboard-auth-link onboard-auth-resend" type="button" data-auth-action="resend" disabled>60s后重新发送</button>
    ${demoHint}
    <p class="onboard-auth-feedback" id="onboard-auth-code-error" data-auth-feedback role="alert"></p>
  </div>`;
}

export function mountAuth(root, { onLogin, consent = false, onConsent = () => {}, startAt }) {
  const listeners = new AbortController();
  const directSms = startAt === 'sms';
  let stage = directSms ? 'sms' : consent ? 'quick' : 'policy';
  let permission = directSms || consent ? '' : 'notifications';
  let acknowledged = { quick: false, sms: false };
  let account = carrierAccount;
  let enteredPhone = '';
  let splashTimer;
  let resendTimer;
  let resendAt = 0;
  let documentOpener;

  const $ = (selector) => root.querySelector(selector);
  const feedback = (message) => { $('[data-auth-feedback]').textContent = message; };

  function launchOverlay(content, kind, title) {
    return `<div class="onboard-auth-overlay ${kind}" role="dialog" aria-modal="true" aria-labelledby="${title}">${content}</div>`;
  }

  function updateResend() {
    const button = $('[data-auth-action="resend"]');
    const seconds = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
    button.disabled = seconds > 0;
    button.textContent = seconds ? `${seconds} 秒后重新获取` : '重新获取';
    if (!seconds) clearInterval(resendTimer);
  }

  function startResendCountdown() {
    clearInterval(resendTimer);
    resendAt = Date.now() + 60_000;
    resendTimer = setInterval(updateResend, 1000);
    updateResend();
  }

  function render() {
    const content = {
      policy: launchScreen,
      splash: launchScreen,
      quick: () => quickLogin(acknowledged.quick),
      sms: () => smsLogin(acknowledged.sms, directSms),
      verify: () => verificationScreen(account, directSms),
    }[stage]();

    root.innerHTML = `<section class="onboard-screen onboard-auth-screen onboard-auth-${stage}-screen${directSms ? ' onboard-auth-sms-first' : ''}">${content}</section>`;
    if (stage === 'sms' && directSms && enteredPhone) {
      const phone = $('input[name="phone"]');
      phone.value = enteredPhone;
      updatePhone(phone);
    }
    if (stage === 'policy') {
      const overlay = permission
        ? `<div class="onboard-auth-overlay onboard-auth-policy-overlay" aria-hidden="true" inert>${policyDialog()}</div>${launchOverlay(permissionDialog(permission), 'onboard-auth-permission-overlay', 'onboard-auth-permission-title')}`
        : launchOverlay(policyDialog(), 'onboard-auth-policy-overlay', 'onboard-auth-policy-title');
      root.insertAdjacentHTML('beforeend', overlay);
      focusDialog();
    }
  }

  function focusDialog() {
    const dialog = $('[aria-modal="true"]');
    dialog.tabIndex = -1;
    dialog.focus();
  }

  function openDocument(button) {
    const [title, description] = authDocuments[button.dataset.authDocument];
    documentOpener = button;
    const policy = $('.onboard-auth-policy-overlay');
    if (policy) {
      policy.inert = true;
      policy.setAttribute('aria-hidden', 'true');
      policy.removeAttribute('aria-modal');
    }
    $('.onboard-auth-screen').inert = true;
    root.insertAdjacentHTML('beforeend', launchOverlay(`<section class="onboard-auth-document"><h2 id="onboard-auth-document-title">${title}</h2><p>${description}</p><button class="onboard-primary" type="button" data-auth-action="close-document">返回</button></section>`, 'onboard-auth-document-overlay', 'onboard-auth-document-title'));
    focusDialog();
  }

  function closeDocument() {
    $('.onboard-auth-document-overlay').remove();
    $('.onboard-auth-screen').inert = false;
    const policy = $('.onboard-auth-policy-overlay');
    if (policy) {
      policy.inert = false;
      policy.removeAttribute('aria-hidden');
      policy.setAttribute('aria-modal', 'true');
    }
    documentOpener.focus();
    documentOpener = null;
  }

  function setStage(next) {
    clearInterval(resendTimer);
    stage = next;
    render();
  }

  function completeLogin() {
    clearInterval(resendTimer);
    listeners.abort();
    if (directSms && !consent) onConsent();
    onLogin(account);
  }

  function updatePhone(input) {
    input.value = input.value.replace(/\D/g, '').slice(0, 11);
    const valid = validPhone(input.value);
    $('button[type="submit"]').disabled = !valid;
    feedback(!valid && input.value.length === 11 ? '请输入有效的手机号' : '');
  }

  function updateCode(input) {
    input.value = input.value.replace(/\D/g, '').slice(0, 4);
    const slots = root.querySelectorAll('.onboard-auth-code-slots span');
    slots.forEach((slot, index) => {
      slot.textContent = input.value[index] || '';
      slot.classList.toggle('is-current', index === Math.min(input.value.length, slots.length - 1));
    });
    if (input.value.length < 4) return feedback('');
    if (input.value === demoCode) return completeLogin();
    feedback('验证码不正确，请重新输入');
    input.select();
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-auth-document')) return openDocument(button);

    const actions = {
      'notification-choice': () => { permission = 'network'; render(); },
      'network-choice': () => { permission = ''; render(); },
      'accept-policy': () => {
        setStage('splash');
        onConsent();
        splashTimer = setTimeout(() => setStage('quick'), 500);
      },
      'close-document': closeDocument,
      'sms-entry': () => setStage('sms'),
      back: () => {
        setStage(stage === 'verify' || directSms ? 'sms' : 'quick');
        if (directSms) $('input[name="phone"]').focus();
      },
      'quick-login': () => {
        if (!acknowledged.quick) return feedback('请先阅读并同意相关条款');
        account = carrierAccount;
        completeLogin();
      },
      resend: () => {
        const input = $('input[name="code"]');
        input.value = '';
        updateCode(input);
        startResendCountdown();
        input.focus();
      },
    };
    actions[button.dataset.authAction]?.();
  }, { signal: listeners.signal });

  root.addEventListener('change', (event) => {
    if (event.target.name !== 'auth-acknowledgment') return;
    acknowledged[stage] = event.target.checked;
    feedback('');
  }, { signal: listeners.signal });

  root.addEventListener('input', (event) => {
    if (event.target.name === 'phone') updatePhone(event.target);
    if (event.target.name === 'code') updateCode(event.target);
  }, { signal: listeners.signal });

  root.addEventListener('submit', (event) => {
    if (stage !== 'sms') return;
    event.preventDefault();
    const phone = $('input[name="phone"]');
    if (!validPhone(phone.value)) return feedback('请输入有效的手机号');
    if (!acknowledged.sms) {
      feedback('请先阅读并同意相关条款');
      $('input[name="auth-acknowledgment"]').focus();
      return;
    }
    account = maskPhone(phone.value);
    if (directSms) enteredPhone = phone.value;
    phone.value = '';
    setStage('verify');
    const input = $('input[name="code"]');
    updateCode(input);
    startResendCountdown();
    input.focus();
  }, { signal: listeners.signal });

  root.addEventListener('keydown', (event) => {
    const dialog = $('[aria-modal="true"]');
    if (!dialog) return;
    if (event.key === 'Escape' && documentOpener) {
      event.preventDefault();
      closeDocument();
    }
    if (event.key !== 'Tab') return;
    const buttons = [...dialog.querySelectorAll('button:not(:disabled)')];
    const first = buttons[0];
    const last = buttons.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }, { signal: listeners.signal });

  render();
  return () => {
    listeners.abort();
    clearTimeout(splashTimer);
    clearInterval(resendTimer);
  };
}
