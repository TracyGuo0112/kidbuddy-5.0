<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#ffe14d">
  <title>故事 · Kid Buddy</title>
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
      <div class="host-back-row"><button class="host-back-btn" type="button" data-action="host-back" aria-label="返回喜马拉雅儿童 App"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>喜马拉雅儿童</span></button></div>
      <div class="stories-head-actions">
        <button type="button" class="child-switch" data-action="profile" aria-label="查看宝贝信息"><img id="child-avatar" alt=""><strong id="household-name">我的家庭</strong></button>
        <button type="button" class="messages-entry" data-action="messages" aria-label="消息"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a9 9 0 0 1-9 9c-1.4 0-2.7-.3-3.9-.9L3 21l1.4-5.1A9 9 0 1 1 21 11.5Z"/></svg><span class="badge" hidden></span></button>
      </div>
    </header>
    <section class="connect-panel" id="connect-panel" hidden>
      <strong>连接孩子的波波</strong><p>绑定后可以把选好的故事投播到设备。</p>
      <button type="button" data-action="connect">连接设备</button>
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
      <section class="sb-library">
        <div class="sb-subhead"><h2>故事库</h2><button type="button" class="sb-all" data-action="search">查看全部 <i>›</i></button></div>
        <div class="story-filters" aria-label="故事分类" role="group"></div>
        <div class="sb-grid" id="more-stories"></div>
      </section>
      <section aria-label="晚安仪式快捷入口">
        <button type="button" class="sb-bedtime-btn" data-action="bedtime"><span aria-hidden="true">🌙</span>
          <span><strong>晚安仪式 · 睡前听单</strong><small id="stories-bedtime-summary"></small></span><i aria-hidden="true">›</i>
        </button>
      </section>
    </div>
  </main>
  <dialog id="settings-sheet" aria-labelledby="sheet-title">
    <header><button class="sheet-back" type="button" aria-label="返回搜索" hidden>‹</button><h2 id="sheet-title"></h2><button class="sheet-close" type="button" aria-label="关闭">×</button></header>
    <div id="sheet-body"></div>
  </dialog>
  <p id="settings-notice" role="status" hidden></p>
</body>
</html>
