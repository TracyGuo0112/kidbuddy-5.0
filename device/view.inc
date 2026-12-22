<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#fcfaf3">
  <meta name="description" content="Kid Buddy 圆屏设备：听故事、AI 对话、拍照识物与家庭通话，支持双按键操作及家长管控。">
  <title>Kid Buddy 5.0 · 设备端</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='15' fill='%23ffdc25'/%3E%3Ccircle cx='16' cy='16' r='9' fill='%230c2049'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="./device/device.css">
  <link rel="stylesheet" href="./device/children-library.css">
  <link rel="stylesheet" href="./device/home-carousel.css">
  <link rel="stylesheet" href="./device/utility.css">
  <link rel="stylesheet" href="./device/companion.css">
  <link rel="stylesheet" href="./device/voice-player.css">
  <link rel="stylesheet" href="./device/voice-chat.css">
  <link rel="stylesheet" href="./device/content-access.css">
  <link rel="stylesheet" href="./device/play-room.css">
  <link rel="stylesheet" href="./device/sound-bean.css">
  <link rel="stylesheet" href="./device/weather.css">
  <link rel="stylesheet" href="./device/play-family.css">
  <link rel="stylesheet" href="./device/play-magic.css">
  <link rel="stylesheet" href="./device/paywall.css">
  <link rel="stylesheet" href="./device/status-bar.css">
  <link rel="stylesheet" href="./device/system.css">
  <link rel="stylesheet" href="./device/voice-inbox.css">
  <link rel="stylesheet" href="./device/camera.css">
  <link rel="stylesheet" href="./device/call.css">
  <link rel="stylesheet" href="./device/quick-settings.css">
  <script type="module" src="./device/device.js"></script>
</head>
<body>
  <main class="prototype">
    <section class="prototype-board" aria-label="圆屏设备与界面状态">
      <article class="device-column">
        <div class="device-stage">
          <div class="device-shell" id="device-shell">
            <div class="shell-art" id="shell-art" aria-hidden="true"></div>
            <button class="hardware-key" type="button" data-action="push-to-talk" aria-label="AI 键：短按倾听，长按说话，松手发送" aria-pressed="false" title="短按倾听 · 按住说话，松手发送 · 空格 / Enter"></button>
            <button class="hardware-key power-key" type="button" data-action="power" aria-label="侧键 B：短按返回，双击锁屏，长按三秒开关机" title="侧键 B · 短按返回 · 双击锁屏 · 长按三秒开关机"></button>
            <div class="device-display">
              <div class="round-screen" id="device-screen" role="region" aria-label="设备圆屏"></div>
            </div>
          </div>
          <p class="hardware-key-legend">
            <span><b>橙键 A</b> AI 对话<span class="kbd-hint"><kbd>空格</kbd> / <kbd>Enter</kbd></span></span>
            <span><b>侧键 B</b> 短按返回 / 双击锁屏 / 长按开关机<span class="kbd-hint"><kbd>Esc</kbd> / <kbd>P</kbd></span></span>
            <span><b>A+B</b> 紧急 SOS</span>
          </p>
          <nav class="mode-switcher" aria-labelledby="device-shortcuts-title">
            <div class="mode-switcher-head">
              <div>
                <h3 id="device-shortcuts-title">设备频道</h3>
                <p id="device-state-label" role="status">正在开机…</p>
              </div>
              <button class="mode-switcher-back" type="button" data-action="device-back" aria-label="返回上一级" disabled><span aria-hidden="true">‹</span> 返回</button>
            </div>
            <div class="mode-switcher-grid"></div>
            <section class="quick-ask" aria-labelledby="quick-ask-title">
              <h3 id="quick-ask-title"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3c1 5 2 6 7 7-5 1-6 2-7 7-1-5-2-6-7-7 5-1 6-2 7-7ZM16 1v5m-2.5-2.5h5"/></svg>快捷试问波波</h3>
              <div id="quick-questions"></div>
            </section>
          </nav>
        </div>
        <p class="play-key-hint" id="play-key-hint" hidden>当前页面触屏操作 · 侧键 B 返回</p>
        <button type="button" class="parent-purchase-preview" id="parent-purchase-preview" hidden>打开家长会员页 ↗</button>
        <details class="demo-panel">
          <summary><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h3m4 0h7M3 14h7m4 0h3"/><circle cx="8" cy="6" r="2"/><circle cx="12" cy="14" r="2"/></svg>演示控制台</summary>
          <div class="demo-actions">
            <button type="button" data-action="demo-games">陪你玩合集</button>
            <button type="button" data-action="demo-power" aria-label="模拟开机或关机">开机 / 关机</button>
            <button type="button" data-action="demo-lock" aria-label="模拟锁屏或亮屏">锁屏 / 亮屏</button>
            <button type="button" data-action="demo-incoming-call" aria-label="模拟家长来电">家长来电</button>
            <button type="button" data-action="demo-outgoing-call" aria-label="模拟设备给家长打电话">设备打给家长</button>
            <button type="button" data-action="demo-ota" aria-label="模拟可用系统更新">有可用更新</button>
            <button type="button" data-action="demo-voice-message" aria-label="模拟家长发来语音消息">收到语音</button>
            <button type="button" data-action="demo-schedule" aria-label="模拟定时熏听到点">模拟到点</button>
            <button type="button" data-action="demo-end-listening" aria-label="演示：结束当前熏听">结束熏听</button>
            <button type="button" data-action="bind-complete">完成绑定（演示）</button>
            <button type="button" data-action="demo-sos">触发紧急呼叫 (A+B)</button>
            <button type="button" data-action="demo-grant-energy">+30 能量</button>
            <button type="button" data-action="demo-idle-3">模拟闲置 3 天</button>
            <button type="button" data-action="demo-idle-6">模拟闲置 6 天</button>
          </div>
          <div class="demo-grid">
            <label>信号<select id="demo-signal"><option value="4">4 格</option><option value="3">3 格</option><option value="2">2 格</option><option value="1">1 格</option></select></label>
            <label>电量<select id="demo-battery"><option value="68">68%</option><option value="100">100%</option><option value="20">20%</option><option value="10">10%</option><option value="3">3%</option></select></label>
            <label>激活状态<select id="demo-activated"><option value="true">已激活</option><option value="false">未激活</option></select></label>
            <label>流量年卡<select id="demo-network"><option value="true">有效（4G 在线）</option><option value="false">年卡已过期</option></select></label>
            <label>拍照对象<select id="demo-camera-item"><option value="dino">恐龙</option><option value="apple">苹果</option><option value="dog">小狗</option><option value="book">绘本</option><option value="unclear">看不清</option></select></label>
            <label>分龄<select id="demo-age"><option value="0-3">0–3 岁</option><option value="3-6">3–6 岁</option><option value="6-9">6–9 岁</option><option value="9-12">9–12 岁</option></select></label>
            <label>主屏换装场景<select id="demo-scene"><option value="auto">自动（生日/天气）</option><option value="normal">常态</option><option value="birthday">个人生日</option><option value="sunny">晴天</option><option value="cloudy">阴天</option><option value="rain">雨天</option><option value="snow">雪天</option></select></label>
          </div>
          <div class="demo-toggles">
            <label><input type="checkbox" id="demo-disabled">上课禁用</label>
            <label><input type="checkbox" id="demo-proactive" checked>主动陪伴</label>
            <label><input type="checkbox" id="demo-camera-enabled" checked>允许拍照</label>
            <label><input type="checkbox" id="demo-auto-lock">30 秒自动锁屏</label>
            <label><input type="checkbox" id="demo-charging">正在充电</label>
          </div>
        <div class="library-demo-controls">
          <label for="media-scenario">模拟音频加载状态（仅演示）</label>
          <select id="media-scenario"><option value="normal">正常加载</option><option value="slow">加载较慢</option><option value="failure">本次加载失败（重试可恢复）</option><option value="offline">4G 流量年卡已过期 / 无网络</option></select>
        </div>
        <details class="voice-rules membership-demo"><summary>会员购买与同步演示</summary><p id="membership-demo-status"></p><p>VIP 内容需有效会员；免费与有效限免内容可以直接听。开通、续费及家长提醒均为原型演示。</p><button class="membership-demo-reset" data-action="reset-membership-demo" type="button">重置会员与提醒</button></details>
        <div class="voice-demo-controls">
          <label for="voice-demo">语音输入</label>
          <p>可用麦克风或选择下方语句演示。播放中按 A，问「刚才讲了什么」或说「再听一遍」。</p>
          <details class="voice-rules"><summary id="voice-story-count">可回放的本地示范分集</summary><p id="voice-story-guide"></p></details>
          <div class="voice-demo-row">
            <select id="voice-demo">
              <option value="live">使用麦克风</option>
              <option value="english-start">跟我练英语</option>
              <option value="english-reply">I like blue</option>
              <option value="thunder">为什么会打雷</option>
              <option value="accept">好呀，听推荐的故事</option>
              <option value="contextual">刚才讲了什么</option>
              <option value="replay">再听一遍刚才那段</option>
              <option value="undersea">听海底两万里</option>
              <option value="bedtime">我要睡觉了</option>
              <option value="talk">闲聊 · 1＋1</option>
              <option value="audio">找内容 · 科普故事（多个候选）</option>
              <option value="exact-audio">找内容 · 西游记（单个候选）</option>
              <option value="seek-forward">控制播放 · 快进15秒</option>
              <option value="seek-backward">控制播放 · 快退15秒</option>
              <option value="play-seed">陪你玩 · 吹蒲公英去种子旅行</option>
              <option value="long-answer">长回答 · 白天的月亮</option>
              <option value="story-qa">故事内问答 · 孙悟空</option>
              <option value="not-found">未找到资源</option>
              <option value="no-speech">没有收音</option>
              <option value="timeout">语音等待超时</option>
              <option value="offline">4G 流量年卡已过期 / 无网络</option>
              <option value="follow-up">连续对话 · 孙悟空与师父</option>
              <option value="safety">内容安全 · 敏感话题</option>
              <option value="call">给家长打电话</option>
              <option value="camera">帮我看看这是什么</option>
              <option value="blocked-contact">给张三打电话 · 白名单</option>
            </select>
            <button class="preview-talk-key" type="button" data-action="push-to-talk" aria-label="预览 AI 键：短按倾听，长按说话，松手发送" aria-pressed="false">按一下倾听<br>长按说话</button>
          </div>
        </div>
        </details>
        <p class="membership-tts" id="membership-tts" role="status" hidden></p>
      </article>
    </section>
    <p class="sr-only" id="interaction-status" role="status" aria-live="polite"></p>
  </main>
</body>
</html>
