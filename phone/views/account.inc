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
  <script type="module" src="./phone/mine.js"></script>
</head>
<body class="my-account-body">
<main class="onboard my-account" aria-label="我的">
  <div class="onboard-status" aria-hidden="true">
    <time id="mine-clock"></time><i></i>
    <span class="onboard-status-icons">
      <svg viewBox="0 0 24 18" fill="currentColor"><rect x="1" y="10" width="4" height="7" rx="1.2"/><rect x="7" y="7" width="4" height="10" rx="1.2"/><rect x="13" y="4" width="4" height="13" rx="1.2"/><rect x="19" y="1" width="4" height="16" rx="1.2"/></svg>
      <span>5G</span><span class="onboard-status-battery">80</span>
    </span>
  </div>
  <section class="onboard-screen mine-main" id="mine-main" aria-label="我的主页">
    <div class="host-back-row"><button class="host-back-btn" type="button" data-mine-host-back aria-label="返回喜马拉雅儿童 App"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>喜马拉雅儿童</span></button></div>
    <h1>我的</h1>
    <section class="setup-account-list mine-card" aria-label="儿童档案">
      <div class="mine-profile">
        <img id="mine-avatar" src="./assets/onboarding/child.webp" alt="">
        <div><h2 id="mine-name">尚未绑定波波</h2><p id="mine-profile-meta" hidden><span id="mine-gender"></span> <span id="mine-age"></span></p></div>
        <button type="button" class="mine-link" data-mine-panel="profile" hidden>编辑 ›</button>
      </div>
      <button type="button" class="onboard-primary" data-mine-connect>连接我的波波</button>
      <div class="mine-receipt" id="ageGroup-receipt" role="status" hidden></div>
    </section>
    <section class="setup-account-list mine-card mine-vip" aria-label="VIP 会员权益">
      <div><h2>VIP 会员权益</h2><p id="mine-member-state"></p></div>
      <button class="mine-link" data-mine-purchase type="button">立即开通</button>
    </section>
    <section class="setup-account-list mine-group" aria-labelledby="settings-label">
      <h2 id="settings-label">设备与陪伴设置</h2><p id="mine-bound-hint">连接设备后可设置</p>
      <div id="mine-controls"></div>
    </section>
    <section class="setup-account-list mine-group" aria-labelledby="help-label">
      <h2 id="help-label">帮助与家庭设置</h2><div id="mine-help"></div>
    </section>
  </section>
  <div class="my-account-root" id="account-root" hidden></div>
</main>
<dialog id="mine-sheet" aria-labelledby="mine-sheet-title">
  <header><h2 id="mine-sheet-title"></h2><button type="button" class="sheet-close" aria-label="关闭">×</button></header>
  <div id="mine-sheet-body"></div>
</dialog>
</body>
</html>
