<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#ffe14d">
  <title>内容与设置 · Kid Buddy</title>
  <link rel="stylesheet" href="./shared/kidbuddy.css">
  <link rel="stylesheet" href="./phone/content-settings.css">
  <script type="module" src="./phone/content-settings.js"></script>
</head>
<body>
  <main class="settings-page">
    <header class="settings-head">
      <div class="settings-status"><time id="settings-clock"></time><span aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M4 18v2m5-7v7m5-12v12m5-18v18"/></svg>
        <svg viewBox="0 0 24 24"><path d="M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-8 4a3 3 0 0 1 4 0"/><circle cx="12" cy="20" r=".7" fill="currentColor"/></svg>
        <svg viewBox="0 0 24 24"><rect x="2" y="6" width="18" height="12" rx="3"/><path d="M23 10v4M6 10v4m4-4v4m4-4v4"/></svg>
      </span></div>
      <button type="button" class="child-switch" data-action="profile"><img id="child-avatar" alt="" hidden><strong id="household-name">我的家庭</strong><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></svg></button>
    </header>
    <section class="connect-panel" id="connect-panel" hidden>
      <strong>连接孩子的啵啵</strong><p>绑定后可以投播故事、设置晚安时间和管理 AI 对话。</p>
      <button type="button" data-action="connect">连接设备</button><button type="button" data-action="account">家庭设置</button>
    </section>
    <div class="set-b">
      <header class="sb-title"><h1>给<span id="child-name">孩子</span>选故事</h1></header>
      <button type="button" data-action="search" class="sb-search"><i aria-hidden="true"></i>搜索专辑或故事</button>
      <section class="sb-pick">
        <div class="sb-source"><i aria-hidden="true"></i><span id="feature-source"></span></div>
        <h2 id="feature-heading"></h2>
        <div class="sb-feature">
          <div class="sb-mainart"><img id="feature-cover" alt=""></div>
          <div class="sb-featurecopy"><small id="feature-label"></small><strong id="feature-title"></strong><button id="feature-cast" type="button" class="sb-cast"></button></div>
        </div>
      </section>
      <section class="sb-library"><div class="sb-subhead"><h2>更多故事</h2><button type="button" class="sb-all" data-action="search">查看全部 <i>›</i></button></div><div class="sb-grid" id="more-stories"></div></section>
      <section class="sb-prefs"><h2>陪伴设置</h2>
        <button class="sb-pref" type="button" data-action="bedtime"><span class="sb-preficon sb-night"><i></i></span><span class="sb-preftxt"><strong>晚安仪式</strong><small id="bedtime-value"></small></span><i class="sb-arrow">›</i></button><div id="schedule-receipt"></div>
        <button class="sb-pref" type="button" data-action="profile"><span class="sb-preficon sb-child"><img src="./assets/children-mascot-transparent.png" alt=""></span><span class="sb-preftxt"><strong>儿童档案</strong><small id="profile-value"></small></span><i class="sb-arrow">›</i></button><div id="ageGroup-receipt"></div>
        <button class="sb-pref" type="button" data-action="ai" role="switch" aria-checked="false"><span class="sb-preficon sb-chat"><i>•••</i></span><span class="sb-preftxt"><strong>AI 对话</strong><small id="ai-value"></small></span><i class="review-toggle"></i></button><div id="ai-receipt"></div>
      </section>
    </div>
  </main>
  <dialog id="settings-sheet" aria-labelledby="sheet-title">
    <header><h2 id="sheet-title"></h2><button class="sheet-close" type="button" aria-label="关闭">×</button></header>
    <div id="sheet-body"></div>
  </dialog>
  <p id="settings-notice" role="status" hidden></p>
</body>
</html>
