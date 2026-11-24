<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>我的 · Kid Buddy</title>
  <link rel="stylesheet" href="./shared/kidbuddy.css">
  <link rel="stylesheet" href="./phone/onboarding.css">
  <link rel="stylesheet" href="./phone/onboarding-account.css">
  <link rel="stylesheet" href="./phone/my-account.css">
</head>
<body class="my-account-body">
<main class="onboard my-account" aria-label="我的">
  <div class="onboard-status" aria-hidden="true">
    <span>9:41</span><i></i>
    <span class="onboard-status-icons">
      <svg viewBox="0 0 24 18" fill="currentColor"><rect x="1" y="10" width="4" height="7" rx="1.2"/><rect x="7" y="7" width="4" height="10" rx="1.2"/><rect x="13" y="4" width="4" height="13" rx="1.2"/><rect x="19" y="1" width="4" height="16" rx="1.2"/></svg>
      <span>5G</span><span class="onboard-status-battery">80</span>
    </span>
  </div>
  <div class="my-account-root" id="account-root"></div>
</main>

<script type="module">
  import { mountAccount } from './phone/onboarding-account.js';
  import { readFamilySetup } from './shared/demo-reset.js';

  const root = document.querySelector('#account-root');
  const mount = () => {
    const setup = readFamilySetup();
    const gender = setup.profile?.gender;
    return mountAccount(root, {
      babyName: setup.profile?.name,
      avatar: gender === 'boy' ? './assets/onboarding/account-avatar.webp' : gender === 'girl' ? './assets/onboarding/child.webp' : '',
      onSubpageChange: () => {},
      onDelete: () => window.parent.postMessage({ type: 'account-delete' }, location.origin),
    });
  };

  let cleanup = mount();

  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.origin !== location.origin) return;
    // The parent can preload this iframe before a family profile exists.
    if (event.data?.type === 'account-refresh') {
      cleanup?.();
      cleanup = mount();
      return;
    }
    if (event.data?.type === 'parent-device-state' && typeof event.data.state?.babyName === 'string') {
      const label = root.querySelector('[data-account-baby]');
      if (label) label.textContent = event.data.state.babyName;
    }
  });
</script>
</body>
</html>
