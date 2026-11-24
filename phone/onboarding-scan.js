import { flowerShell, icon } from '../device/illustrations.js';
import qrcode from '../shared/vendor/qrcode-generator.mjs';

const demoBindingCode = '268913';
const demoQr = qrcode(0, 'M');
demoQr.addData(`Kid Buddy onboarding demo ${demoBindingCode}`);
demoQr.make();
const qrMarkup = demoQr.createSvgTag({ cellSize: 2, margin: 6, scalable: true, alt: 'Kid Buddy 演示二维码' });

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

export function mountScan(root, { onScan, onBound, onBack, onSubpageChange }) {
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
