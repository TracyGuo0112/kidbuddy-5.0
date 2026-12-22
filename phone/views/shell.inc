<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#20211f" />
    <meta name="description" content="Kid Buddy 家长端，查看孩子动态、联系设备、投播故事和设置晚安陪伴。" />
    <title>守护 · Kid Buddy</title>
    <link rel="stylesheet" href="./phone/onboarding.css" />
    <link rel="stylesheet" href="./shared/kidbuddy.css" />
    <link rel="stylesheet" href="./phone/onboarding-scan.css" />
    <style>
      :root {
        color-scheme: light;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC",
          "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
        --primary-nav-height: 88px;
      }

      * {
        box-sizing: border-box;
      }

      html,
      body {
        min-height: 100%;
        margin: 0;
      }

      body {
        color: #171917;
        background: transparent;
      }

      button {
        color: inherit;
        font: inherit;
      }

      button:focus-visible {
        outline: 3px solid var(--onboard-accent);
        outline-offset: 2px;
      }

      [hidden] {
        display: none !important;
      }

      .prototype-stage {
        position: relative;
        display: grid;
        place-items: start center;
      }

      .device-frame {
        display: flex;
        flex-direction: column;
        width: min(390px, 100vw);
        height: 100dvh;
        overflow: hidden;
        background: #fffefa;
      }

      .device-content {
        position: relative;
        container-type: inline-size;
        width: 100%;
        flex: 1;
        min-height: 0;
        overflow: hidden;
        background: #fff;
      }

      .screen-panel,
      .device-content iframe {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
      }

      .screen-panel {
        overflow: hidden;
      }

      /* The child viewport must end above the navigation so its last controls receive taps. */
      .device-content:has(> .bottom-nav:not([hidden])) > .screen-panel {
        height: calc(100% - var(--primary-nav-height));
      }

      .device-content iframe {
        border: 0;
        background: #fff;
      }

      .bottom-nav {
        position: absolute;
        z-index: 10;
        inset: auto 0 0;
        display: grid;
        height: clamp(75px, 20.56cqw, 88px);
        grid-template-columns: repeat(3, minmax(0, 1fr));
        padding: 9px 10px 5px;
        border-radius: clamp(14px, 3.9cqw, 17px) clamp(14px, 3.9cqw, 17px) 0 0;
        background: #fff;
        box-shadow: 0 -10px 28px rgba(23, 25, 21, 0.07);
      }

      .nav-item {
        display: flex;
        min-width: 0;
        min-height: 51px;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        padding: 0;
        border: 0;
        border-radius: 8px;
        color: #62645f;
        background: transparent;
        font-size: 14px;
        line-height: 1.2;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }

      .nav-icon {
        position: relative;
        display: grid;
        width: 27px;
        height: 27px;
        flex: none;
        place-items: center;
        border-radius: 50%;
        color: #1e2420;
        transition: color 150ms ease, background-color 150ms ease;
      }

      .nav-icon svg {
        width: 24px;
        height: 24px;
        fill: none;
        stroke: currentColor;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-width: 2.2;
      }

      .nav-item[aria-pressed="true"] {
        color: #262821;
      }

      .nav-item[aria-pressed="true"] .nav-icon {
        color: #fff;
        background: #ffdc19;
      }

      .nav-item[aria-pressed="true"] .nav-icon svg {
        width: 22px;
        height: 22px;
      }

      .nav-item[data-nav="home"][aria-pressed="true"] .nav-icon {
        color: #ffdc19;
        background: transparent;
      }

      .nav-item[data-nav="home"][aria-pressed="true"] svg path:first-child {
        fill: currentColor;
      }

      .nav-item[data-nav="home"][aria-pressed="true"] svg path:last-child {
        stroke: #fff;
      }

      .nav-item:focus-visible {
        outline-color: #8b7100;
        outline-offset: -2px;
      }

      .bottom-nav::after {
        position: absolute;
        bottom: 4px;
        left: 50%;
        width: min(37%, 133px);
        height: 4px;
        border-radius: 999px;
        background: #464646;
        content: "";
        transform: translateX(-50%);
        pointer-events: none;
      }

      .screen-status {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        clip-path: inset(50%);
        white-space: nowrap;
      }

      @media (prefers-reduced-motion: reduce) {
        *,
        *::before,
        *::after {
          scroll-behavior: auto !important;
          transition-duration: 0.01ms !important;
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
        }
      }
      .bottom-nav { border-radius:0; height:var(--primary-nav-height); padding:12px 18px 20px; background:#fffefa; border-top:1px solid #efefe8; box-shadow:none; }
      .bottom-nav[data-tabs="2"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .nav-item { position:relative; font-size:10px; gap:5px; color:#969b8d; }
      .nav-icon { width:40px; height:28px; border-radius:10px; color:#8c9383; }
      .nav-icon svg { width:19px; height:19px; stroke-width:1.6; }
      .nav-item[aria-pressed="true"] .nav-icon, .nav-item[data-nav="home"][aria-pressed="true"] .nav-icon { color:#32382b; background:#ffe14d; }
      .nav-item[aria-pressed="true"] .nav-icon svg { width:19px; height:19px; }
      .nav-item[data-nav="home"][aria-pressed="true"] svg path:first-child { fill:none; }
      .nav-item[data-nav="home"][aria-pressed="true"] svg path:last-child { stroke:currentColor; }
      .bottom-nav::after { width:112px; bottom:8px; background:#2f352b; }
      dialog.kb-call { width: min(390px, 100vw); height: 100dvh; max-width: none; max-height: none; margin: 0 auto; border: 0; }
      dialog.kb-call:not([open]) { display: none; }
    </style>
  </head>
  <body>
    <main class="prototype-stage" aria-label="儿童内容原型">
      <section class="onboard" aria-label="扫码绑定" hidden>
        <div class="onboard-status" aria-hidden="true">
          <time id="onboard-clock"></time><i></i>
          <span class="onboard-status-icons">
            <svg viewBox="0 0 24 18" fill="currentColor"><rect x="1" y="10" width="4" height="7" rx="1.2"/><rect x="7" y="7" width="4" height="10" rx="1.2"/><rect x="13" y="4" width="4" height="13" rx="1.2"/><rect x="19" y="1" width="4" height="16" rx="1.2"/></svg>
            <span>5G</span><span class="onboard-status-battery">80</span>
          </span>
        </div>
        <div class="onboard-view"></div>
      </section>
      <section class="device-frame" data-screen="home" aria-label="儿童内容移动端原型" hidden>
        <div class="device-content">
          <section class="screen-panel" id="screen-home" aria-label="守护">
            <iframe allow="microphone; autoplay" title="守护" data-src="./interaction.html?frame=guard"></iframe>
          </section>
          <section class="screen-panel" id="screen-stories" aria-label="故事" hidden>
            <iframe title="故事" data-src="./interaction.html?frame=stories"></iframe>
          </section>
          <section class="screen-panel" id="screen-mine" aria-label="我的" hidden>
            <iframe title="我的" data-src="./interaction.html?frame=mine"></iframe>
          </section>
          <section class="screen-panel" id="screen-messages" aria-label="消息" hidden>
            <iframe allow="microphone; autoplay" title="消息" data-src="./interaction.html?frame=messages"></iframe>
          </section>
          <section class="screen-panel" id="screen-membership" aria-label="会员中心" hidden>
            <iframe title="会员中心" data-src="./interaction.html?frame=membership"></iframe>
          </section>
          <nav class="bottom-nav" aria-label="主导航">
            <button class="nav-item" type="button" data-nav="home" aria-pressed="true" aria-controls="screen-home">
              <span class="nav-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32"><path d="M16 3 5 7v8c0 7 11 13 11 13s11-6 11-13V7Z"/><path d="m11 16 3 3 7-7"/></svg>
              </span>
              <span class="nav-label">守护</span>
            </button>
            <button class="nav-item" type="button" data-nav="stories" aria-pressed="false" aria-controls="screen-stories">
              <span class="nav-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32"><path d="M16 8Q10 4 3 7v18q7-3 13 1 6-4 13-1V7q-7-3-13 1ZM16 8v18"/></svg>
              </span>
              <span class="nav-label">故事</span>
            </button>
            <button class="nav-item" type="button" data-nav="mine" aria-pressed="false" aria-controls="screen-mine">
              <span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 32 32"><circle cx="16" cy="10" r="5"/><path d="M5 27v-2a11 11 0 0 1 22 0v2"/></svg></span>
              <span class="nav-label">我的</span>
            </button>
          </nav>
        </div>
          <p class="screen-status" aria-live="polite">当前页面：守护</p>
      </section>
      <div class="kb-sos-bar" id="global-sos-bar" role="region" aria-label="进行中的紧急求助" hidden>
        <button class="kb-sos-bar-main" id="sos-bar-reopen" type="button">
          <span class="kb-sos-bar-dot" aria-hidden="true"></span>
          <span class="kb-sos-bar-copy">
            <strong id="sos-bar-title">紧急 SOS 呼叫中</strong>
            <small id="sos-bar-meta">点此返回来电</small>
          </span>
        </button>
        <button class="kb-sos-bar-answer" id="sos-bar-answer" type="button">接听</button>
        <button class="kb-sos-bar-hang" id="sos-bar-hang" type="button">挂断</button>
      </div>
      <dialog class="kb-call" id="global-call-dialog" aria-labelledby="call-name" aria-describedby="call-status">
        <span class="kb-sos-badge" id="call-sos-badge" hidden>紧急 SOS</span>
        <div class="kb-call-avatar"><img src="./assets/children-mascot-transparent.webp" alt=""></div>
        <h3 id="call-name"></h3><p id="call-status" role="status"></p>
        <div class="kb-sos-location" id="call-sos-location" hidden></div>
        <div class="kb-call-actions">
          <button class="hang" type="button"><span aria-hidden="true">☎</span>挂断</button>
          <button class="locate" type="button" hidden><span aria-hidden="true">📍</span>查看位置</button>
          <button class="answer" type="button"><span aria-hidden="true">☎</span>接听</button>
        </div>
      </dialog>
      <div class="kb-toast" id="call-toast" role="status"></div>
    </main>

    <script type="module">
      import { createOnboarding } from "./phone/onboarding.js";
      import { mountGlobalCall } from "./phone/global-call.js";
      import { scheduleClock } from "./shared/listening-schedule.js";
      import { bindParentDevice, getParentDeviceState, scanParentDevice, setParentProfile } from "./phone/parent-bridge.js";

      const screens = Object.fromEntries([...document.querySelectorAll(".screen-panel")].map((panel) => [panel.id.slice("screen-".length), panel]));
      const screenLabels = { home: "守护", stories: "故事", mine: "我的", messages: "消息", membership: "会员中心" };
      const aliases = new Map([
        ...["content-settings", "listen", "resources", "children", "featured", "manage"].map(name => [name, "stories"]),
        ["account", "mine"], ["profile", "mine"], ["play", "home"],
      ]);
      const frameFor = (name) => screens[name].querySelector("iframe");
      const ensureFrame = (screen) => {
        const frame = frameFor(screen);
        if (!frame.hasAttribute("src") && frame.dataset.src) frame.src = frame.dataset.src;
        return frame;
      };
      const entry = new URL(location.href);
      const targetOrigin = location.origin;
      const device = document.querySelector(".device-frame");
      const status = document.querySelector(".screen-status");
      const navigationItems = [...document.querySelectorAll(".nav-item")];
      let lastPurchaseRoute = "";
      let membershipReturn = "mine";
      const immersive = new Set();
      const navigation = document.querySelector(".bottom-nav");
      const storiesNav = navigation.querySelector('[data-nav="stories"]');
      const callDialog = document.querySelector("#global-call-dialog");
      const syncNavigation = () => {
        const bound = onboarding.binding === "bound";
        storiesNav.hidden = !bound;
        navigation.dataset.tabs = bound ? "3" : "2";
        const active = device.dataset.screen;
        navigation.hidden = device.hidden || callDialog.open || !["home", "stories", "mine"].includes(active) || immersive.has(active);
      };
      let pendingDetail = null;
      const loadedFrames = new Set();
      let pendingScenarioRequest = null;
      const sendDemo = (type, detail = {}) => {
        window.parent.postMessage({ type, ...detail }, targetOrigin);
      };
      const CLOCK_INTERVAL_MS = 30_000;
      const onboardClock = document.querySelector("#onboard-clock");
      const updateClock = () => { onboardClock.textContent = scheduleClock(); };
      updateClock();
      setInterval(updateClock, CLOCK_INTERVAL_MS);
      const onboardingShell = document.querySelector(".onboard");
      const onboarding = createOnboarding(onboardingShell, {
        onProfileChange: setParentProfile,
        onScan: scanParentDevice,
        onBind: bindParentDevice,
        onOpenGuard: () => switchScreen("home", "replace"),
        onForgetBinding: () => sendDemo("phone-forget-binding"),
        onStepChange: (step) => sendDemo("phone-demo-stage", { step, binding: onboarding.binding, screen: "setup" }),
        onFinish: () => {
          openDetail("home", { type: "guard-enter" }, "replace");
          navigationItems[0].focus({ preventScroll: true });
        },
      });
      setParentProfile(onboarding.binding === "bound" ? onboarding.profile : null);
      const setupComplete = () => onboarding.binding === "bound";
      const openOnboarding = ({ historyMode = "push" } = {}) => {
        device.hidden = true;
        pendingDetail = null;
        syncNavigation();
        syncActivePanels();
        const hash = "#setup";
        if (location.hash !== hash && historyMode !== "none") {
          history[historyMode === "replace" ? "replaceState" : "pushState"](null, "", hash);
        }
        onboarding.open();
      };
      const syncActivePanels = () => {
        for (const screen of Object.keys(screens)) {
          const frame = frameFor(screen);
          if (frame.hasAttribute("src")) frame.contentWindow.postMessage({
            type: "phone-screen-active", active: !device.hidden && device.dataset.screen === screen,
          }, targetOrigin);
        }
        if (pendingDetail && !device.hidden && pendingDetail.screen === device.dataset.screen && loadedFrames.has(pendingDetail.screen)) {
          frameFor(pendingDetail.screen).contentWindow.postMessage(pendingDetail.message, targetOrigin);
          pendingDetail = null;
        }
        const albumId = new URLSearchParams(location.hash.split("?")[1] || "").get("purchase");
        if (!device.hidden && device.dataset.screen === "membership" && loadedFrames.has("membership") && albumId && lastPurchaseRoute !== location.hash) {
          frameFor("membership").contentWindow.postMessage({ type: "open-purchase", albumId }, targetOrigin);
          lastPurchaseRoute = location.hash;
        }
      };

      const switchScreen = (screen, historyMode = "push") => {
        screen = aliases.get(screen) ?? screen;
        if (!setupComplete() && screen === "stories") screen = "home";
        if (!Object.hasOwn(screens, screen)) return;
        const frame = ensureFrame(screen);
        if (pendingDetail?.screen !== screen) pendingDetail = null;
        onboarding.close();
        device.hidden = false;
        device.dataset.screen = screen;
        syncNavigation();
        Object.entries(screens).forEach(([name, frame]) => {
          frame.hidden = name !== screen;
        });
        if (!callDialog.open) frame.focus({ preventScroll: true });
        navigationItems.forEach((item) => {
          item.setAttribute("aria-pressed", String(item.dataset.nav === screen));
        });
        status.textContent = `当前页面：${screenLabels[screen]}`;
        document.title = `${screenLabels[screen]} · Kid Buddy`;
        const targetHash = screen === "membership" && historyMode !== "push" && location.hash.startsWith("#membership?") ? location.hash : `#${screen}`;
        if (historyMode !== "none" && location.hash !== targetHash) {
          const method = historyMode === "replace" ? "replaceState" : "pushState";
          history[method]({ from: location.hash.slice(1).split("?")[0] }, "", targetHash);
        }
        if (screen !== "membership") lastPurchaseRoute = "";
        syncActivePanels();
        sendDemo("phone-demo-stage", { step: "app", binding: onboarding.binding, screen });
      };

      function returnTo(screen) {
        if (history.state?.from === screen || history.state?.membershipReturn === screen) history.back();
        else switchScreen(screen, "replace");
      }

      const openMembership = (requested) => {
        const albumId = typeof requested === "string" && /^[a-z0-9-]{1,80}$/.test(requested) ? requested : "membership";
        if (device.dataset.screen !== "membership") membershipReturn = device.dataset.screen;
        history[device.dataset.screen === "membership" ? "replaceState" : "pushState"]({ membershipReturn }, "", `#membership?purchase=${encodeURIComponent(albumId)}`);
        lastPurchaseRoute = "";
        switchScreen("membership", "none");
      };

      const openDetail = (screen, message, historyMode) => {
        pendingDetail = { screen, message };
        switchScreen(screen, historyMode);
      };
      const openGuardLocation = () => openDetail("home", { type: "open-guard-location" });
      const sosBar = document.querySelector("#global-sos-bar");
      const calls = mountGlobalCall(callDialog, {
        sosBar,
        getState: getParentDeviceState,
        send: sendDemo,
        onChange: syncNavigation,
        openSetup: openOnboarding,
        openLocation: openGuardLocation,
      });
      let hostToastTimer;
      const showShellToast = (text) => {
        const el = document.querySelector("#call-toast");
        if (!el) return;
        el.textContent = text;
        el.classList.add("is-visible");
        clearTimeout(hostToastTimer);
        hostToastTimer = setTimeout(() => el.classList.remove("is-visible"), 2200);
      };

      navigationItems.forEach((button) => {
        button.addEventListener("click", () => switchScreen(button.dataset.nav));
      });

      window.addEventListener("message", (event) => {
        if (event.origin !== targetOrigin) return;
        if (event.source === window.parent) {
          if (event.data?.type === "open-purchase") openMembership(event.data.albumId);
          if (event.data?.type === "phone-navigate") {
            switchScreen(event.data.screen);
          }
          if (event.data?.type === "phone-open-secret-dialog" && setupComplete()) openDetail("messages", event.data);
          if (event.data?.type === "phone-setup") {
            onboarding.restartSetup();
            openOnboarding({ historyMode: "replace" });
          }
          if (event.data?.type === "device-call-state") calls.update(event.data);
          if (event.data?.type === "device-sos") calls.updateSos(event.data);
          if (event.data?.type === "device-bind-state" && event.data.activated === false && onboarding.binding !== "unbound") {
            onboarding.forgetBinding();
            switchScreen("home", "replace");
          }
          if (event.data?.type === "review-scenario-change") {
            const membership = frameFor("membership");
            if (membership.hasAttribute("src")) {
              pendingScenarioRequest = event.data.requestId;
              if (loadedFrames.has("membership")) membership.contentWindow.postMessage(event.data, targetOrigin);
            } else {
              sendDemo("review-scenario-ready", { requestId: event.data.requestId });
            }
            if (event.data.scene && device.dataset.screen === "messages") switchScreen("home", "replace");
            else if (device.dataset.screen === "membership") switchScreen(membershipReturn);
          }
          return;
        }
        const active = device.dataset.screen;
        const sender = Object.keys(screens).find(name => frameFor(name).contentWindow === event.source);
        const message = event.data;
        if (["home", "stories", "mine"].includes(sender) && message?.type === "kidbuddy-immersive") {
          if (message.on) immersive.add(sender);
          else immersive.delete(sender);
          syncNavigation();
        }
        if (!device.hidden && sender === active) {
          if (message?.type === "return-host-app") showShellToast("已返回「喜马拉雅儿童」App 首页（原型演示）");
          if (["open-stories", "open-resources"].includes(message?.type)) openDetail("stories", { type: "stories-open", panel: message.panel || "search", albumId: message.albumId });
          if (["open-mine", "open-manage"].includes(message?.type)) openDetail("mine", { type: "mine-open", panel: message.panel || "profile" });
          if (message?.type === "open-setup") openOnboarding();
          if (message?.type === "open-messages") openDetail("messages", { type: "contact-open", action: message.action });
          if (message?.type === "phone-start-call") calls.start();
          if (message?.type === "phone-reopen-sos") calls.reopenSos();
          if (message?.type === "phone-sos-answer") calls.answerSos();
          if (message?.type === "phone-sos-decline") calls.declineSos();
          if (message?.type === "open-guard-location") openGuardLocation();
          if (active === "messages" && message?.type === "open-home") {
            const from = history.state?.from;
            returnTo(["home", "mine", "stories"].includes(from) ? from : "home");
          }
          if (active === "mine" && message?.type === "update-child-profile") onboarding.updateChildProfile(message.profile || message);
          if (message?.type === "update-child-name") onboarding.updateChildProfile({ name: message.name });
          if (message?.type === "open-account") switchScreen("mine");
          if (active === "mine" && message?.type === "account-delete") onboarding.resetFamily();
          if (message?.type === "open-purchase") openMembership(message.albumId);
          if (active === "stories" && message?.type === "cast-album" && setupComplete() && typeof message.albumId === "string") {
            sendDemo("cast-album", { albumId: message.albumId, episodeId: message.episodeId });
          }
          if (active === "membership" && message?.type === "membership-back") returnTo(membershipReturn);
          if (active === "membership" && message?.type === "purchase-completed") sendDemo("purchase-completed");
        }
        if (sender === "membership" && event.data?.type === "review-scenario-ready" && event.data.requestId === pendingScenarioRequest) {
          pendingScenarioRequest = null;
          window.parent.postMessage(event.data, targetOrigin);
        }
      });

      const screenFromHash = () => {
        const screen = location.hash.slice(1).split("?")[0];
        return aliases.get(screen) ?? (Object.hasOwn(screens, screen) ? screen : "home");
      };
      const followLocation = (historyMode = "none") => {
        const route = location.hash.slice(1);
        if (route === "setup" || !route && onboarding.needsResume) return openOnboarding({ historyMode });
        const screen = screenFromHash();
        if (screen === "membership" && Object.hasOwn(screens, history.state?.membershipReturn)) membershipReturn = history.state.membershipReturn;
        switchScreen(screen, historyMode);
      };
      window.addEventListener("popstate", () => followLocation());
      window.addEventListener("hashchange", () => followLocation());
      Object.keys(screens).forEach((screen) => {
        const frame = frameFor(screen);
        frame.addEventListener("load", () => {
          if (frame.contentDocument?.URL === "about:blank") return;
          loadedFrames.add(screen);
          if (screen === "membership") lastPurchaseRoute = "";
          syncActivePanels();
          if (screen === "membership" && pendingScenarioRequest) frameFor(screen).contentWindow.postMessage({ type: "review-scenario-change", requestId: pendingScenarioRequest }, targetOrigin);
        });
      });
      if (entry.searchParams.get("setup") === "1") {
        entry.searchParams.delete("setup");
        history.replaceState(null, "", entry);
        onboarding.restartSetup();
        openOnboarding({ historyMode: "replace" });
      } else {
        followLocation("replace");
      }
      sendDemo("phone-demo-ready", { binding: onboarding.binding });
    </script>
  </body>
</html>
