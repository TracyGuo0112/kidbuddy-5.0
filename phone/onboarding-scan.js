import { flowerShell, icon } from '../device/illustrations.js';
import qrcode from '../shared/vendor/qrcode-generator.mjs';

const scanMark = `<svg viewBox="0 0 120 106" aria-hidden="true">
  <defs><linearGradient id="onboard-scan-glow" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
  <path fill="url(#onboard-scan-glow)" d="M14 53h92v45H14z"/>
  <path d="M14 26v-4A17 17 0 0 1 31 5h4m50 0h4a17 17 0 0 1 17 17v4m0 54v4a17 17 0 0 1-17 17h-4m-50 0h-4a17 17 0 0 1-17-17v-4M5 53h110" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
</svg>`;
const svg = (content) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
const albumIcon = svg('<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><circle cx="8" cy="9.5" r="1.4" fill="currentColor" stroke="none"/><path d="m4 18 8-7 3-1 5 5v3z" fill="currentColor" stroke="none"/>');
const torchIcon = svg('<path d="M8 2.5h8c1.8 0 3 1.1 3 2.8v2.3c0 1-1.8 2.5-2.4 3.5-.4.7-.6 1.4-.6 2.5v6.2c0 1.2-.8 1.7-1.7 1.7h-4.6c-1 0-1.7-.7-1.7-1.7v-6.2c0-1.1-.2-1.8-.6-2.5C6.8 10.1 5 8.6 5 7.6V5.3c0-1.7 1.2-2.8 3-2.8ZM12 12v5"/>');
const cameraIcon = svg('<rect x="3.2" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none"/><path d="m16 9.6 4-2.6v10l-4-2.6z" fill="currentColor" stroke="none"/>');

const demoBindingCode = '268913';
const demoQr = qrcode(0, 'M');
demoQr.addData(`Kid Buddy onboarding demo ${demoBindingCode}`);
demoQr.make();
const qrMarkup = demoQr.createSvgTag({ cellSize: 2, margin: 6, scalable: true, alt: 'Kid Buddy 演示二维码' });

const landing = `<section class="onboard-screen onboard-bind" aria-label="设备绑定">
  <div class="onboard-bind-card">
    <h1>请点击扫码授权<br>绑定 Kid Buddy 产品</h1>
    ${scanMark}
    <button class="onboard-primary" type="button" data-scan="request">扫码授权</button>
  </div>
  <p class="onboard-bind-feedback" role="status"></p>
</section>`;

const scanner = `<section class="onboard-scan-camera" aria-label="扫描设备二维码">
  <div class="onboard-scan-scene" aria-hidden="true">
    <div class="onboard-scan-desk"></div>
    <div class="onboard-scan-case">
      ${flowerShell()}<i></i><span>${qrMarkup}<small>扫码绑定设备</small></span>
    </div>
  </div>
  <div class="onboard-scan-tools">
    <button class="onboard-icon-button onboard-back" type="button" data-scan="back" aria-label="返回设备绑定">${icon('back')}</button>
    <button class="onboard-icon-button" type="button" data-scan="album" aria-label="相册">${albumIcon}</button>
  </div>
  <div class="onboard-scan-window">
    <button type="button" data-scan="recognize" aria-label="识别演示二维码">
      <i></i><i></i><i></i><i></i>
    </button>
  </div>
  <button class="onboard-scan-torch" type="button" data-scan="torch" aria-pressed="false">
    ${torchIcon}<span>轻触照亮</span>
  </button>
  <div class="onboard-scan-guide">
    <p>请将二维码放入框内。</p>
    <img src="./assets/onboarding-device.webp" alt="黄色 Kid Buddy 设备">
  </div>
</section>`;

const linkedScanner = `<section class="onboard-screen onboard-linked-scan" aria-labelledby="linked-scan-title">
  <button type="button" class="onboard-icon-button linked-scan-back" data-scan="back" aria-label="返回守护">${icon('back')}</button>
  <header>
    <h1 id="linked-scan-title" tabindex="-1">扫码绑定</h1>
    <p>扫描设备屏幕上的二维码。</p>
  </header>
  <div class="linked-scan-stage" aria-hidden="true">
    <div class="onboard-scan-case">${flowerShell()}<i></i><span>${qrMarkup}</span></div>
    <div class="linked-scan-focus"><i></i><i></i><i></i><i></i></div>
  </div>
  <p class="linked-scan-feedback" role="status"></p>
  <button type="button" class="onboard-primary" data-scan="recognize">识别演示二维码</button>
</section>`;

function mountLinkedScan(root, { onScan, onBound, onBack, onSubpageChange }) {
  root.innerHTML = linkedScanner;
  const feedback = root.querySelector('.linked-scan-feedback');
  const recognize = root.querySelector('[data-scan="recognize"]');
  const back = root.querySelector('[data-scan="back"]');
  back.hidden = !onBack;
  let mounted = true;

  const goBack = () => onBack?.();
  const keydown = (event) => {
    if (event.key === 'Escape' && onBack) {
      event.stopPropagation();
      goBack();
    }
  };
  const scan = async () => {
    if (recognize.disabled) return;
    recognize.disabled = true;
    recognize.textContent = '正在识别…';
    delete feedback.dataset.status;
    feedback.textContent = '';
    try {
      await onScan(demoBindingCode);
    } catch (error) {
      if (!mounted) return;
      feedback.dataset.status = 'error';
      feedback.textContent = error.message || '未能识别二维码，请重试。';
      recognize.textContent = '重新识别二维码';
      recognize.disabled = false;
      recognize.focus();
      return;
    }
    if (mounted) onBound();
  };

  onSubpageChange(true);
  root.querySelector('h1').focus();
  back.addEventListener('click', goBack);
  recognize.addEventListener('click', scan);
  root.addEventListener('keydown', keydown);
  return () => {
    mounted = false;
    back.removeEventListener('click', goBack);
    recognize.removeEventListener('click', scan);
    root.removeEventListener('keydown', keydown);
  };
}

const modalContent = {
  notice: `<h2 id="onboard-scan-title">温馨提示</h2>
    <p>用于扫码登录、拍照等学习场景</p>
    <div class="onboard-scan-modal-actions">
      <button class="onboard-scan-secondary" type="button" data-scan="dismiss">取消</button>
      <button class="onboard-primary" type="button" data-scan="permission">确定</button>
    </div>`,
  permission: `<span class="onboard-scan-permission-icon" aria-hidden="true">${cameraIcon}</span>
    <h2 id="onboard-scan-title">允许“Kid Buddy”访问相机？</h2>
    <p>用于拍摄图片设置头像、扫描二维码等功能</p>
    <div class="onboard-scan-modal-actions">
      <button class="onboard-scan-secondary" type="button" data-scan="deny">不允许</button>
      <button class="onboard-scan-secondary" type="button" data-scan="allow">允许</button>
    </div>`,
  album: `<header>
      <h2 id="onboard-scan-title">相册</h2>
      <button type="button" data-scan="dismiss">取消</button>
    </header>
    <button class="onboard-scan-album-sample" type="button" data-scan="recognize" aria-label="演示设备二维码">
      ${qrMarkup}<span>演示设备二维码</span>
    </button>`,
};

export function mountScan(root, { onScan, onBound, onBack, onSubpageChange }) {
  if (onScan) return mountLinkedScan(root, { onScan, onBound, onBack, onSubpageChange });
  let view = 'landing';
  let granted = false;
  let timer;
  let modal;
  let modalTrigger;

  function finish() {
    if (view !== 'scanner') return;
    clearTimeout(timer);
    view = 'bound';
    onBound();
  }

  function scheduleScan() {
    clearTimeout(timer);
    timer = setTimeout(finish, 5600);
  }

  function show(nextView, focusSelector) {
    clearTimeout(timer);
    modal = null;
    modalTrigger = null;
    view = nextView;
    root.innerHTML = view === 'scanner' ? scanner : landing;
    onSubpageChange(view === 'scanner');
    if (focusSelector) root.querySelector(focusSelector).focus();
    if (view === 'scanner') scheduleScan();
  }

  function openModal(name, trigger) {
    if (!modal) modalTrigger = trigger;
    modal?.remove();
    clearTimeout(timer);
    root.firstElementChild.inert = true;
    root.insertAdjacentHTML('beforeend', `<div class="onboard-scan-veil" data-scan-modal="${name}">
      <div class="onboard-scan-modal" role="dialog" aria-modal="true" aria-labelledby="onboard-scan-title">
        ${modalContent[name]}
      </div>
    </div>`);
    modal = root.querySelector('[data-scan-modal]');
    modal.querySelector('button').focus();
  }

  function closeModal() {
    modal?.remove();
    modal = null;
    root.firstElementChild.inert = false;
    modalTrigger?.focus();
    modalTrigger = null;
    if (view === 'scanner') scheduleScan();
  }

  function click(event) {
    const button = event.target.closest('[data-scan]');
    switch (button?.dataset.scan) {
      case 'request':
        if (granted) show('scanner', '[data-scan="back"]');
        else openModal('notice', button);
        break;
      case 'permission': openModal('permission'); break;
      case 'deny':
        closeModal();
        root.querySelector('.onboard-bind-feedback').textContent = '请允许相机访问后重试';
        break;
      case 'dismiss': closeModal(); break;
      case 'allow':
        granted = true;
        show('scanner', '[data-scan="back"]');
        break;
      case 'back': show('landing', '[data-scan="request"]'); break;
      case 'album': openModal('album', button); break;
      case 'recognize': finish(); break;
      case 'torch': {
        const on = button.getAttribute('aria-pressed') === 'false';
        button.setAttribute('aria-pressed', String(on));
        button.querySelector('span').textContent = on ? '轻触关闭' : '轻触照亮';
        root.querySelector('.onboard-scan-camera').classList.toggle('torch-on', on);
        break;
      }
    }
  }

  function keydown(event) {
    if (event.key === 'Escape' && (modal || view === 'scanner')) {
      event.stopPropagation();
      if (modal) closeModal();
      else show('landing', '[data-scan="request"]');
    }
    if (event.key === 'Tab' && modal) {
      const buttons = [...modal.querySelectorAll('button')];
      if (document.activeElement === (event.shiftKey ? buttons[0] : buttons.at(-1))) {
        event.preventDefault();
        (event.shiftKey ? buttons.at(-1) : buttons[0]).focus();
      }
    }
  }

  root.addEventListener('click', click);
  root.addEventListener('keydown', keydown);
  show('landing');

  return () => {
    clearTimeout(timer);
    root.removeEventListener('click', click);
    root.removeEventListener('keydown', keydown);
  };
}
