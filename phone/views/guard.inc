<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>守护 · Kid Buddy</title>
  <link rel="stylesheet" href="./shared/kidbuddy.css">
  <link rel="stylesheet" href="./phone/guard.css">
  <link rel="stylesheet" href="./phone/chat-record.css">
  <link rel="stylesheet" href="./phone/family-play.css">
  <link rel="stylesheet" href="./phone/sound-bean.css">
</head>
<body>
<main class="guard-page" data-state="unbound" aria-label="宝贝守护">
  <section class="guard-sun">
    <div class="guard-status" aria-hidden="true"><time id="guard-clock"></time><span><i data-icon="signal"></i><i data-icon="wifi"></i><i data-icon="battery"></i></span></div>
    <header class="guard-head">
      <button class="guard-child" type="button" data-guard-action="profile" aria-label="查看宝贝信息"><span class="guard-avatar" id="child-initial" hidden><img src="./assets/onboarding/child.webp" alt=""></span><span><strong data-baby-name>宝贝</strong></span><i data-icon="chevron-down"></i></button>
    </header>
    <div class="guard-story"><div class="guard-story-inner">
      <div class="guard-intro"><h1>每一个发现，<br>都有你陪伴。</h1></div>
      <img class="guard-bobo" src="./assets/bobo-modes/stories.webp" alt="啵啵戴着耳机读故事">
    </div></div>
    <p class="guard-unbound-label">尚未绑定设备</p>
  </section>
  <div class="guard-sheet">
    <section class="guard-bind" id="guard-bind" aria-label="绑定设备">
      <button class="guard-primary" type="button" data-guard-action="bind">连接我的啵啵<i data-icon="arrow-right"></i></button>
      <p class="guard-bind-hint">扫描设备屏幕上的二维码完成绑定</p>
    </section>
    <section class="guard-device-card" id="guard-device-card" aria-label="设备守护" hidden>
    <div class="guard-connection"><span id="connection-label">尚未绑定设备</span><span id="connection-meta"></span></div>
  <details class="guard-map-expand" open><summary>设备位置<i data-icon="chevron-down"></i></summary><div class="guard-map-clip"><div class="guard-map">
    <img class="guard-basemap" src="./assets/guard/neighborhood.png" alt="示意街区地图">
    <button type="button" class="guard-map-refresh" data-guard-action="refresh-location" aria-disabled="false"><i data-icon="refresh-cw"></i><span id="map-refresh-copy">刷新位置</span></button>
    <div class="guard-pin" id="map-pin"><b><span data-baby-name>宝贝</span>在这里</b><span><img src="./assets/children-mascot-transparent.png" alt="宝贝的位置"></span><i></i></div>
    <div class="guard-map-empty" id="map-empty" hidden><i data-icon="map-pin"></i><b>等待位置同步</b></div>
    <span class="guard-map-demo">演示位置</span>
    <button type="button" class="guard-recenter" data-guard-action="location" aria-label="查看定位详情"><i data-icon="locate"></i></button>
    <div class="guard-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a></div>
  </div></div></details>
    <section class="guard-location" id="guard-location">
      <div class="guard-section-top"><span id="location-caption">最近位置</span><span id="location-time"></span></div>
      <button type="button" class="guard-place" data-guard-action="location"><h2 id="location-name">等待设备上报位置</h2><i data-icon="arrow-up-right"></i></button>
      <div class="guard-contact"><button type="button" data-parent-action="call"><i data-icon="phone"></i>打给<span data-baby-name>宝贝</span></button><button type="button" data-guard-action="voice"><i data-icon="mic"></i>发语音</button></div>
    </section>
    </section>
    <section class="guard-day" id="guard-day" aria-label="今天的守护与陪伴" hidden>
      <header class="guard-day-head"><h2>今天</h2><time id="guard-day-date"></time></header>
      <div class="guard-metrics">
        <div><span>今日共听</span><strong id="guard-listening-time">0 分钟</strong></div>
        <div><span>与啵啵的关系</span><strong id="guard-stage">新朋友</strong></div>
      </div>
      <ol class="guard-timeline" id="guard-timeline"></ol>
      <p class="guard-timeline-empty" id="guard-timeline-empty">今天还没有设备动态。</p>
    </section>
    <div id="guard-sound-beans" hidden></div>
    <section class="family-card" id="family-card" aria-labelledby="family-title" hidden>
      <h2 id="family-title">陪伴时刻</h2>
      <div class="family-habits"><button type="button" data-send-habit="brush"><b>🪥 刷牙</b><small>2 分钟</small></button><button type="button" data-send-habit="tidy"><b>🧸 收玩具</b><small>3 分钟</small></button></div>
      <label class="family-speed"><input type="checkbox" id="family-fast">快速演示 ×10</label>
      <button type="button" class="family-signal-entry" id="family-open"><span aria-hidden="true">✉</span><b>埋一个秘密信号</b><i aria-hidden="true">›</i></button>
      <p class="family-update" id="family-update" role="status"></p>
    </section>
  </div>
</main>
<dialog class="family-dialog" id="family-dialog" aria-labelledby="family-compose-title">
  <form id="family-form">
    <header><h2 id="family-compose-title">秘密信号</h2><button type="button" id="family-close" aria-label="关闭">×</button></header>
    <p>录一段你的声音，让孩子在圆屏上拆开听。</p>
    <button type="button" class="family-record" id="family-record">录一段话 · 5–60 秒</button>
    <audio controls id="family-preview" aria-label="试听录音" hidden></audio>
    <button type="button" id="family-sample">使用示例语音</button>
    <label class="family-trigger">送达时机<select id="family-trigger"><option value="soon">5 秒后 · 演示</option><option value="time">指定时间</option><option value="boot">下次开机</option></select></label>
    <label class="family-trigger" id="family-time-field" hidden>送达时间<input type="datetime-local" id="family-time"></label>
    <p class="family-status" id="family-status" role="status">请录音或选择示例。</p>
    <button class="family-submit" id="family-submit" type="submit" disabled>埋好信号</button>
  </form>
</dialog>
<dialog class="guard-dialog" id="guard-dialog" aria-labelledby="guard-dialog-title"><div id="guard-dialog-body"></div></dialog>

<div class="kb-call" id="call-overlay" role="dialog" aria-modal="true" aria-label="呼叫设备" hidden>
  <div class="kb-call-avatar"><img src="./assets/children-mascot-transparent.png" alt=""></div>
  <h3 data-baby-name>宝贝</h3>
  <p id="call-status">正在呼叫 Kid Buddy…</p>
  <div class="kb-call-actions">
    <button type="button" class="hang" id="hangup"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M6.4 3.4l3.1 3.1-1.9 2.3a12.2 12.2 0 0 0 5.6 5.6l2.3-1.9 3.1 3.1-1.8 1.8a2.2 2.2 0 0 1-2.3.5A16.4 16.4 0 0 1 4.1 6.5a2.2 2.2 0 0 1 .5-2.3l1.8-1.8Z"/><path d="M3 3l18 18" stroke-linecap="round"/></svg></span>挂断</button>
    <button type="button" class="answer" id="answer"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M6.4 3.4l3.1 3.1-1.9 2.3a12.2 12.2 0 0 0 5.6 5.6l2.3-1.9 3.1 3.1-1.8 1.8a2.2 2.2 0 0 1-2.3.5A16.4 16.4 0 0 1 4.1 6.5a2.2 2.2 0 0 1 .5-2.3l1.8-1.8Z"/></svg></span>接听</button>
  </div>
</div>

<div class="kb-toast" id="toast" role="status" aria-live="polite"></div>

<script type="module" src="./phone/parent-device.js"></script>
<script type="module" src="./phone/guard.js"></script>

</body>
</html>
