<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>消息 · Kid Buddy</title>
  <link rel="stylesheet" href="./phone/family-play.css">
  <style>
    :root { color-scheme: light; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; color: #292d29; --nav-height: 0px; --yellow: #ffe128; }
    * { box-sizing: border-box; }
    html, body { width: 100%; height: 100%; margin: 0; overflow: hidden; }
    button { border: 0; padding: 0; color: inherit; font: inherit; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
    button:focus-visible { outline: 3px solid #9b7d00; outline-offset: 3px; }
    [hidden] { display: none !important; }
    svg { width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
    .messages-page { display: flex; height: 100%; flex-direction: column; padding-bottom: env(safe-area-inset-bottom); container-type: inline-size; background: radial-gradient(ellipse at 15% 9%, #f3ffe3 0, transparent 45%), radial-gradient(ellipse at 98% 3%, #ffffda 0, transparent 43%), radial-gradient(ellipse at 86% 43%, #fcf5ec 0, transparent 49%), #f3f8ff; }
    .status-bar { display: flex; height: 9cqw; flex: none; justify-content: space-between; align-items: center; padding: 0 5.6cqw; color: #51574c; font-size: 3.4cqw; font-weight: 600; }
    .status-icons { display: flex; gap: 1.5cqw; align-items: center; }
    .status-icons svg { width: 4.6cqw; height: 4.6cqw; }
    .battery { position: relative; width: 5.8cqw; height: 2.8cqw; border: .3cqw solid currentColor; border-radius: .7cqw; font-size: 2.2cqw; line-height: 2.2cqw; text-align: center; }
    .battery::after { position: absolute; top: .55cqw; right: -.9cqw; width: .45cqw; height: 1cqw; border-radius: .2cqw; background: currentColor; content: ""; }
    .conversation-header { display: grid; min-height: 11.8cqw; flex: none; grid-template-columns: 11cqw minmax(0, 1fr) 11cqw; align-items: center; padding: .8cqw 3cqw 1cqw; }
    .header-title { min-width: 0; text-align: center; }
    .conversation-header h1 { margin: 0; color: #10150e; font-size: 4.3cqw; font-weight: 750; line-height: 1.25; }
    .header-sub { margin: .4cqw 0 0; color: #757c6f; font-size: 2.75cqw; line-height: 1.2; }
    .icon-button { display: grid; width: 10cqw; height: 10cqw; place-items: center; background: transparent; border-radius: 50%; }
    .icon-button svg { width: 5.9cqw; height: 5.9cqw; }
    .conversation { min-height: 0; flex: 1; overflow-y: auto; padding: 2.6cqw 6cqw 5cqw; scrollbar-width: none; overscroll-behavior: contain; }
    .conversation::-webkit-scrollbar { display: none; }
    .timestamp { display: flex; align-items: center; gap: 1.2cqw; margin: 0 0 1.6cqw; color: #7d8475; font-size: 3cqw; line-height: 1.3; }
    .from-self .timestamp { justify-content: flex-end; }
    .from-child .timestamp, .from-other .timestamp { justify-content: flex-start; }
    .sender-name { color: #43493e; font-weight: 650; }
    .sender-badge { display: inline-flex; align-items: center; padding: .35cqw 1.6cqw; border-radius: 99px; font-size: 2.55cqw; font-weight: 650; line-height: 1.2; }
    .badge-family { background: #f2ece0; color: #7a5c2e; }
    .badge-friend { background: #dff4e8; color: #1b6b4c; }
    .reply-target { color: #677160; font-size: 2.75cqw; }
    .message-row { display: flex; align-items: flex-start; gap: 2.2cqw; margin-bottom: 4cqw; }
    .from-self .message-row { justify-content: flex-end; }
    .from-child .message-row, .from-other .message-row { justify-content: flex-start; }
    .avatar { display: grid; place-items: center; position: relative; flex: 0 0 9.6cqw; width: 9.6cqw; height: 9.6cqw; overflow: hidden; border-radius: 50%; background: #e8efe4; color: #41493c; font-size: 3.7cqw; font-weight: 700; border: .3cqw solid #ffffffc8; }
    .avatar img { position: static; width: 100%; height: 100%; object-fit: cover; object-position: 50% 24%; }
    .avatar-family { background: #faebd4; color: #8c5318; }
    .avatar-friend { background: #d6f3e3; color: #156245; }
    .voice-message { display: flex; min-width: 21cqw; min-height: 11.4cqw; justify-content: center; align-items: center; gap: 2cqw; padding: 2.2cqw 3.4cqw; border-radius: 4.4cqw; background: #fff; border: 1px solid #e9ece4; font-size: 3.7cqw; box-shadow: 0 .6cqw 2cqw #28302408; }
    .from-self .voice-message { background: #fff8d2; border-color: #efde8a; }
    .from-other.role-family .voice-message { background: #ffffffeb; border-color: #e4e6dc; }
    .from-other.role-friend .voice-message { background: #effaf3; border-color: #c8e7d5; }
    .voice-play { display: grid; width: 6cqw; height: 6cqw; flex: none; place-items: center; border-radius: 50%; background: #ffe000; font-size: 2.8cqw; }
    .from-other.role-friend .voice-play { background: #bfead2; color: #16563d; }
    .voice-play svg { width: 3.1cqw; height: 3.1cqw; stroke-width: 0; fill: #292d29; }
    .pause-symbol { display: none; }
    .voice-message[aria-pressed="true"] .play-symbol { display: none; }
    .voice-message[aria-pressed="true"] .pause-symbol { display: block; }
    .composer { display: flex; flex: none; gap: 2cqw; padding: 3cqw 6cqw 4.2cqw; }
    .hold-button, .call-button { display: flex; min-height: 12.2cqw; align-items: center; justify-content: center; border-radius: 999px; font-size: 4cqw; font-weight: 650; }
    .hold-button { flex: 1; background: #fff; touch-action: none; user-select: none; -webkit-user-select: none; }
    .hold-button[aria-pressed="true"] { background: #e2ebdd; }
    .call-button { width: 24.4cqw; flex: none; gap: 1.6cqw; background: var(--yellow); }
    .call-button svg { width: 4.5cqw; height: 4.5cqw; fill: currentColor; stroke-width: 0; }
    .recording-card { position: absolute; z-index: 2; left: 50%; bottom: 22cqw; display: grid; gap: 2cqw; width: 59cqw; padding: 6cqw 4cqw; border-radius: 5cqw; background: #293429ed; color: #fff; text-align: center; transform: translateX(-50%); }
    .recording-card svg { width: 10cqw; height: 10cqw; margin: auto; color: #ffe128; }
    .recording-card strong { font-size: 4cqw; }
    .recording-card span { font-size: 3.1cqw; color: #e0e6dc; }
    .toast { position: absolute; z-index: 3; left: 50%; bottom: 21cqw; width: max-content; max-width: 85%; padding: 2.6cqw 4cqw; border-radius: 99px; color: #fff; background: #293429ed; font-size: 3.1cqw; text-align: center; transform: translateX(-50%); }
    .message-notices { flex: none; z-index: 2; padding: .4cqw 0 0; }
    .message-notices:empty { display: none; }
    .sos-notice { margin: 0 6cqw 2.4cqw; padding: 3.2cqw 3.6cqw; border: 1px solid #e9c392; border-radius: 4.2cqw; background: #fff0de; }
    .sos-notice h2 { margin: 0 0 1.4cqw; color: #8c4d20; font-size: 3.6cqw; }
    .sos-notice p { margin: 0; font-size: 3.1cqw; line-height: 1.6; color: #805d3e; }
    .sos-notice-actions { display: flex; flex-wrap: wrap; gap: 2cqw; margin-top: 2.4cqw; }
    .reminder-carousel { display: flex; gap: 2.6cqw; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 6cqw; padding: .4cqw 6cqw 1.6cqw; scrollbar-width: none; -webkit-overflow-scrolling: touch; cursor: grab; }
    .reminder-carousel::-webkit-scrollbar { display: none; }
    .reminder-carousel:active { cursor: grabbing; }
    .content-reminder { flex: 0 0 100%; scroll-snap-align: start; margin: 0; padding: 2.8cqw 3.2cqw; border: 1px solid #eae9d8; border-radius: 4.2cqw; background: #fffffff5; box-shadow: 0 1.4cqw 3.8cqw #28302410; }
    .reminder-carousel.is-multi .content-reminder { flex: 0 0 87%; }
    .reminder-head { display: flex; align-items: center; justify-content: space-between; gap: 2cqw; margin-bottom: 2cqw; }
    .reminder-badge { display: inline-flex; align-items: center; gap: .8cqw; padding: .55cqw 2cqw; border-radius: 99px; background: #fff3bf; color: #7a5b00; font-size: 2.7cqw; font-weight: 700; line-height: 1.2; }
    .reminder-index { color: #8a9183; font-size: 2.75cqw; font-weight: 600; font-variant-numeric: tabular-nums; }
    .reminder-summary { display: flex; align-items: flex-start; gap: 2.8cqw; }
    .reminder-summary img { width: 13.5cqw; height: 13.5cqw; flex: none; border-radius: 2.4cqw; object-fit: cover; }
    .reminder-cover { position: relative; display: block; width: 13.5cqw; height: 13.5cqw; flex: none; overflow: hidden; border-radius: 2.4cqw; }
    .reminder-cover img { position: absolute; max-width: none; height: auto; border-radius: 0; }
    .reminder-copy { min-width: 0; flex: 1; display: grid; gap: 1.1cqw; }
    .reminder-copy h2 { min-width: 0; margin: 0; color: #1b2019; font-size: 3.6cqw; font-weight: 700; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .reminder-benefit { margin: 0; color: #4c5b4f; font-size: 3cqw; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .benefit-pill { display: inline-block; margin-right: 1.2cqw; padding: .2cqw 1.3cqw; border-radius: 1.2cqw; background: #eef6ec; color: #2d6a42; font-size: 2.55cqw; font-weight: 700; vertical-align: .15cqw; }
    .reminder-action { width: 100%; min-height: 8.6cqw; margin-top: 2.4cqw; border-radius: 999px; background: var(--yellow); color: #24261c; font-size: 3.3cqw; font-weight: 700; }
    .reminder-dots { display: flex; justify-content: center; align-items: center; gap: 1.4cqw; padding: .2cqw 0 1.4cqw; }
    .reminder-dot { width: 1.6cqw; height: 1.6cqw; border-radius: 99px; background: #d4d8cc; transition: width 160ms ease, background-color 160ms ease; }
    .reminder-dot[aria-current="true"] { width: 4.4cqw; background: #d6a800; }
    .message-empty { margin: 16cqw 0; color: #9aa094; font-size: 3.4cqw; line-height: 1.8; text-align: center; }
    .from-child .voice-message[data-unread="true"]::after { content: "●"; font-size: 2cqw; color: #c4574a; }
    .sos-notice-actions .reminder-action { width: auto; flex: 1 1 auto; min-width: 24cqw; margin-top: 0; padding: 0 3.2cqw; }
    .sos-notice-actions .sos-action-primary { background: #37a976; color: #fff; }
    .sos-notice-actions .sos-action-danger { background: #d9534b; color: #fff; }
    .call-row { width: fit-content; max-width: 100%; margin: 3cqw auto; padding: 1.5cqw 3cqw; border-radius: 999px; color: #62695e; background: #eef0ec; text-align: center; font-size: 3cqw; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 1.8cqw; }
    .call-row-action { padding: .6cqw 2.4cqw; border-radius: 999px; background: var(--yellow); color: #24261c; font-size: 2.75cqw; font-weight: 700; }
  </style>
</head>
<body>
  <main class="messages-page" aria-label="语音消息会话">
    <div class="status-bar" aria-hidden="true">
      <time id="messages-clock"></time>
      <span class="status-icons"><svg viewBox="0 0 24 24"><path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a4 4 0 0 1 6 0"/><circle cx="12" cy="21" r="1" fill="currentColor" stroke="none"/></svg><span class="battery">77</span></span>
    </div>
    <header class="conversation-header">
      <button class="icon-button" id="back-home" type="button" aria-label="返回"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 4-8 8 8 8"/></svg></button>
      <div class="header-title">
        <h1><span id="messages-baby-name">宝贝</span>的 Kid Buddy</h1>
        <p class="header-sub">家人与朋友的对话同步可见</p>
      </div>
    </header>
    <aside class="message-notices" id="message-notices" aria-label="系统通知">
      <article class="sos-notice" id="sos-notice" aria-live="polite" hidden></article>
      <div id="content-reminders" class="reminder-carousel" role="region" aria-label="孩子想听 VIP 提醒"></div>
      <div id="reminder-dots" class="reminder-dots" hidden></div>
    </aside>
    <section class="conversation" id="conversation" aria-label="消息和通话记录">
      <div id="conversation-stream"></div>
      <p class="message-empty" id="messages-empty">还没有消息，按住下方按钮给孩子发第一条语音</p>
    </section>
    <div class="family-signal-bar" id="family-card" hidden>
      <button type="button" class="family-signal-entry" id="family-open"><span aria-hidden="true">✉</span><b>埋一个秘密信号</b><i aria-hidden="true">›</i></button>
      <p class="family-update" id="family-update" role="status"></p>
    </div>
    <div class="composer" aria-label="发送语音或发起通话">
      <button class="hold-button" id="hold-to-talk" type="button" aria-pressed="false">按住说话</button>
      <button class="call-button" id="start-call" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 2.5 3 4.1C1 5 3 11.4 7.1 15.7s10.2 6.6 11.3 4.8l2-3.5c.4-.8.2-1.7-.6-2.1l-3.4-1.8c-.7-.4-1.5-.2-1.9.4l-1.2 1.6a16.3 16.3 0 0 1-5.2-5.5l1.7-1.1c.6-.4.9-1.2.5-1.9L8.6 3.4c-.4-.9-1.2-1.2-2-.9Z"/></svg>通话</button>
    </div>
    <dialog class="family-dialog" id="family-dialog" aria-labelledby="family-compose-title">
      <form id="family-form">
        <header><h2 id="family-compose-title">秘密信号</h2><button type="button" id="family-close" aria-label="关闭">×</button></header>
        <p>录一段你的声音，让孩子在圆屏上拆开听。</p>
        <button type="button" class="family-record" id="family-record">录一段话 · 5–60 秒</button>
        <button type="button" id="family-sample" aria-pressed="false">使用演示语音</button>
        <audio controls id="family-preview" aria-label="试听录音" hidden></audio>
        <label class="family-trigger">送达时机<select id="family-trigger"><option value="soon">5 秒后送达（演示）</option><option value="time">指定时间</option><option value="boot">下次开机</option></select></label>
        <label class="family-trigger" id="family-time-field">送达时间<input type="datetime-local" id="family-time"></label>
        <p class="family-status" id="family-status" role="status">请录制 5–60 秒真声语音。</p>
        <button class="family-submit" id="family-submit" type="submit" disabled>埋好信号</button>
      </form>
    </dialog>
    <div class="recording-card" id="recording-card" role="status" hidden>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>
      <strong id="recording-label">正在说话…</strong><span>松开发送，上滑取消</span>
    </div>
    <p class="toast" id="message-toast" role="status" hidden></p>
  </main>
  <script type="module" src="./phone/messages.js"></script>
  <script type="module" src="./phone/family-play.js"></script>
</body>
</html>
