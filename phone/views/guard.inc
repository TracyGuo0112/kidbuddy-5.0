<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>守护 · Kid Buddy</title>
  <link rel="stylesheet" href="./shared/kidbuddy.css">
  <link rel="stylesheet" href="./phone/guard.css">
  <link rel="stylesheet" href="./phone/chat-record.css">
  <link rel="stylesheet" href="./phone/sound-bean.css">
</head>
<body>
<main class="guard-page" data-state="unbound" aria-label="宝贝守护">
  <section class="guard-sun">
    <div class="guard-status" aria-hidden="true"><time id="guard-clock"></time><span><i data-icon="signal"></i><i data-icon="wifi"></i><i data-icon="battery"></i></span></div>
    <div class="host-back-row"><button class="host-back-btn" type="button" data-guard-action="host-back" aria-label="返回喜马拉雅儿童 App"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>喜马拉雅儿童</span></button></div>
    <header class="guard-head">
      <button class="guard-child" type="button" data-guard-action="profile" aria-label="查看宝贝信息"><span class="guard-avatar" id="child-initial" hidden><img src="./assets/onboarding/child.webp" alt=""></span><span><strong data-baby-name>宝贝</strong></span></button>
      <button class="messages-entry" type="button" data-guard-action="messages" aria-label="消息"><i data-icon="message-circle"></i><span class="badge" hidden></span></button>
    </header>
    <div class="guard-story"><div class="guard-story-inner">
      <div class="guard-intro"><h1>每一个发现，<br>都有你陪伴。</h1></div>
      <img class="guard-bobo" src="./assets/bobo-modes/stories.webp" alt="波波戴着耳机读故事">
    </div></div>
    <p class="guard-unbound-label">尚未绑定设备</p>
  </section>
  <div class="guard-sheet">
    <section class="guard-bind" id="guard-bind" aria-label="绑定设备">
      <button class="guard-primary" type="button" data-guard-action="bind">连接我的波波<i data-icon="arrow-right"></i></button>
      <p class="guard-bind-hint">扫描设备屏幕上的二维码完成绑定</p>
    </section>
    <section class="guard-device-card" id="guard-device-card" aria-label="设备守护" hidden>
    <div class="guard-connection"><span id="connection-label">尚未绑定设备</span><span id="connection-meta"></span></div>
  <details class="guard-map-expand" open><summary>设备位置<i data-icon="chevron-down"></i></summary><div class="guard-map-clip"><div class="guard-map">
    <img class="guard-basemap" src="./assets/guard/neighborhood.webp" alt="示意街区地图">
    <button type="button" class="guard-map-refresh" data-guard-action="refresh-location" aria-disabled="false"><i data-icon="refresh-cw"></i><span id="map-refresh-copy">刷新位置</span></button>
    <div class="guard-pin" id="map-pin"><b><span data-baby-name>宝贝</span>在这里</b><span><img src="./assets/children-mascot-transparent.webp" alt="宝贝的位置"></span><i></i></div>
    <div class="guard-map-empty" id="map-empty" hidden><i data-icon="map-pin"></i><b>等待位置同步</b></div>
    <span class="guard-map-demo">4G + 北斗定位</span>
    <button type="button" class="guard-recenter" data-guard-action="location" aria-label="查看定位详情"><i data-icon="locate"></i></button>
    <div class="guard-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a></div>
  </div></div></details>
    <section class="guard-location" id="guard-location">
      <div class="guard-section-top"><span id="location-caption">最近位置</span><span id="location-time"></span></div>
      <button type="button" class="guard-place" data-guard-action="location"><h2 id="location-name">等待设备上报位置</h2><i data-icon="arrow-up-right"></i></button>
      <div class="guard-contact"><button type="button" data-parent-action="call"><i data-icon="phone"></i>打给<span data-baby-name>宝贝</span></button><button type="button" data-guard-action="voice"><i data-icon="message-circle"></i>消息</button></div>
    </section>
    </section>
    <section class="guard-day" id="guard-day" aria-label="今天的守护与陪伴" hidden>
      <header class="guard-day-head"><h2>今天</h2><time id="guard-day-date"></time></header>
      <div class="guard-metrics">
        <div><span>今日共听</span><strong id="guard-listening-time">0 分钟</strong><span class="guard-limit-note" id="guard-limit-note" hidden></span></div>
        <button type="button" class="guard-growth-btn" data-guard-action="growth-ledger" aria-label="查看与波波的关系进度和能量明细"><span>与波波的关系 ›</span><strong id="guard-stage">Lv.1 新朋友</strong><i class="guard-bond-bar" aria-hidden="true"><b id="guard-bond-fill"></b></i><span id="guard-growth"></span></button>
      </div>
      <ol class="guard-timeline" id="guard-timeline"></ol>
      <p class="guard-timeline-empty" id="guard-timeline-empty">今天还没有设备动态。</p>
    </section>
    <div id="guard-sound-beans" hidden></div>
  </div>
</main>
<dialog class="guard-dialog" id="guard-dialog" aria-labelledby="guard-dialog-title"><div id="guard-dialog-body"></div></dialog>

<div class="kb-toast" id="toast" role="status" aria-live="polite"></div>

<script type="module" src="./phone/guard.js"></script>

</body>
</html>
