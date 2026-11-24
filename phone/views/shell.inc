<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#20211f" />
    <meta name="description" content="Kid Buddy 家长端，查看孩子动态、联系设备、投播故事和设置晚安陪伴。" />
    <title>守护 · Kid Buddy</title>
    <link rel="stylesheet" href="./phone/onboarding.css" />
    <link rel="stylesheet" href="./phone/onboarding-account.css" />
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
        grid-template-columns: repeat(2, minmax(0, 1fr));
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
      .nav-item { position:relative; font-size:10px; gap:5px; color:#969b8d; }
      .nav-icon { width:40px; height:28px; border-radius:10px; color:#8c9383; }
      .nav-icon svg { width:19px; height:19px; stroke-width:1.6; }
      .nav-item[aria-pressed="true"] .nav-icon, .nav-item[data-nav="home"][aria-pressed="true"] .nav-icon { color:#32382b; background:#ffe14d; }
      .nav-item[aria-pressed="true"] .nav-icon svg { width:19px; height:19px; }
      .nav-item[data-nav="home"][aria-pressed="true"] svg path:first-child { fill:none; }
      .nav-item[data-nav="home"][aria-pressed="true"] svg path:last-child { stroke:currentColor; }
      .bottom-nav::after { width:112px; bottom:8px; background:#2f352b; }
    </style>
  </head>
  <body>
    <main class="prototype-stage" aria-label="儿童内容原型">
      <section class="onboard" aria-label="新用户设置和家庭设置" hidden>
        <div class="onboard-status" aria-hidden="true">
          <span>9:41</span><i></i>
          <span class="onboard-status-icons">
            <svg viewBox="0 0 24 18" fill="currentColor"><rect x="1" y="10" width="4" height="7" rx="1.2"/><rect x="7" y="7" width="4" height="10" rx="1.2"/><rect x="13" y="4" width="4" height="13" rx="1.2"/><rect x="19" y="1" width="4" height="16" rx="1.2"/></svg>
            <span>5G</span><span class="onboard-status-battery">80</span>
          </span>
        </div>
        <div class="onboard-view"></div>
        <nav class="onboard-tabs" aria-label="新用户设置导航" hidden>
          <button type="button" data-onboard-tab="scan" aria-pressed="true">
            <svg viewBox="0 0 28 28" aria-hidden="true"><path d="m3 13 9-8a3 3 0 0 1 4 0l9 8-3 1v6a5 5 0 0 1-5 5h-6a5 5 0 0 1-5-5v-6Z"/><path d="M10 16a4.5 4.5 0 0 0 8 0"/></svg>
            <span>设备绑定</span>
          </button>
          <button type="button" data-onboard-tab="account" aria-pressed="false">
            <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M9 4h10l6 10-6 10H9L3 14Z"/><circle cx="14" cy="14" r="3.2"/></svg>
            <span>家庭设置</span>
          </button>
        </nav>
      </section>
      <section class="device-frame" data-screen="home" aria-label="儿童内容移动端原型" hidden>
        <div class="device-content">
          <section class="screen-panel" id="screen-home" aria-label="守护">
            <iframe allow="microphone; autoplay" title="守护" src="./interaction.html?frame=guard"></iframe>
          </section>
          <section class="screen-panel" id="screen-content-settings" aria-label="内容与设置" hidden>
            <iframe title="内容与设置" src="./interaction.html?frame=content-settings"></iframe>
          </section>
          <section class="screen-panel" id="screen-profile" aria-label="家庭设置" hidden>
            <iframe title="家庭设置" src="./interaction.html?frame=account"></iframe>
          </section>
          <section class="screen-panel" id="screen-messages" aria-label="消息" hidden>
            <iframe allow="microphone; autoplay" title="消息" src="./interaction.html?frame=messages"></iframe>
          </section>
          <section class="screen-panel" id="screen-membership" aria-label="会员中心" hidden>
            <iframe title="会员中心" src="./interaction.html?frame=membership"></iframe>
          </section>
          <nav class="bottom-nav" aria-label="主导航">
            <button class="nav-item" type="button" data-nav="home" aria-pressed="true" aria-controls="screen-home">
              <span class="nav-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32"><path d="M16 3 5 7v8c0 7 11 13 11 13s11-6 11-13V7Z"/><path d="m11 16 3 3 7-7"/></svg>
              </span>
              <span class="nav-label">守护</span>
            </button>
            <button class="nav-item" type="button" data-nav="content-settings" aria-pressed="false" aria-controls="screen-content-settings">
              <span class="nav-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32"><path d="M6 10h5m7 0h8M6 22h12m6 0h2"/><circle cx="14" cy="10" r="3"/><circle cx="21" cy="22" r="3"/></svg>
              </span>
              <span class="nav-label">内容与设置</span>
            </button>
          </nav>
        </div>
          <p class="screen-status" aria-live="polite">当前页面：守护</p>
      </section>
    </main>

    <script type="module">
      import { createOnboarding } from "./phone/onboarding.js";
      import { bindParentDevice, scanParentDevice, setParentProfile } from "./phone/parent-bridge.js";

      const screens = Object.fromEntries([...document.querySelectorAll(".screen-panel")].map((panel) => [panel.id.slice("screen-".length), panel]));
      const screenLabels = { home: "守护", "content-settings": "内容与设置", messages: "消息", membership: "会员中心", profile: "家庭设置" };
      const aliases = new Map([
        ["listen", "content-settings"], ["resources", "content-settings"], ["children", "content-settings"], ["featured", "content-settings"],
        ["manage", "content-settings"], ["play", "home"], ["account", "profile"],
      ]);
      const frameFor = (name) => screens[name].querySelector("iframe");
      const entry = new URL(location.href);
      const targetOrigin = location.origin;
      const device = document.querySelector(".device-frame");
      const status = document.querySelector(".screen-status");
      const navigationItems = [...document.querySelectorAll(".nav-item")];
      let lastPurchaseRoute = "";
      let membershipReturn = "home";
      let pendingDetail = null;
      const loadedFrames = new Set();
      let pendingScenarioRequest = null;
      const sendDemo = (type, detail = {}) => {
        window.parent.postMessage({ type, ...detail }, targetOrigin);
      };
      const onboardingShell = document.querySelector(".onboard");
      const onboarding = createOnboarding(onboardingShell, {
        onProfileChange: setParentProfile,
        onScan: scanParentDevice,
        onBind: bindParentDevice,
        onOpenGuard: () => switchScreen("home", "replace"),
        onForgetBinding: () => sendDemo("phone-forget-binding"),
        onStepChange: (step) => sendDemo("phone-demo-stage", { step, binding: onboarding.binding }),
        onFinish: () => {
          switchScreen("home", "replace");
          screens.home.querySelector("iframe").contentWindow.postMessage({ type: "guard-enter" }, targetOrigin);
          navigationItems[0].focus({ preventScroll: true });
        },
      });
      setParentProfile(onboarding.profile);
      const setupComplete = () => onboarding.binding === "bound";
      const openOnboarding = (mode, { historyMode = "push" } = {}) => {
        device.hidden = true;
        pendingDetail = null;
        syncActivePanels();
        const hash = `#${mode}`;
        if (location.hash !== hash && historyMode !== "none") {
          history[historyMode === "replace" ? "replaceState" : "pushState"](null, "", hash);
        }
        onboarding.open(mode);
      };
      const syncActivePanels = () => {
        ["content-settings", "messages", "membership"].forEach((screen) => frameFor(screen).contentWindow.postMessage({
          type: "phone-screen-active", active: !device.hidden && device.dataset.screen === screen,
        }, targetOrigin));
        if (pendingDetail && !device.hidden && pendingDetail.screen === device.dataset.screen && loadedFrames.has(pendingDetail.screen)) {
          frameFor(pendingDetail.screen).contentWindow.postMessage(pendingDetail.message, targetOrigin);
          pendingDetail = null;
        }
        const frame = screens.membership.querySelector("iframe").contentWindow;
        const albumId = new URLSearchParams(location.hash.split("?")[1] || "").get("purchase");
        if (device.dataset.screen === "membership" && albumId && lastPurchaseRoute !== location.hash) {
          frame.postMessage({ type: "open-purchase", albumId }, targetOrigin);
          lastPurchaseRoute = location.hash;
        }
      };

      const switchScreen = (screen, historyMode = "push") => {
        screen = aliases.get(screen) ?? screen;
        if (!Object.hasOwn(screens, screen)) return;
        if (!setupComplete() && ["messages", "membership"].includes(screen)) screen = "home";
        if (pendingDetail?.screen !== screen) pendingDetail = null;
        onboarding.close();
        device.hidden = false;
        device.dataset.screen = screen;
        document.querySelector(".bottom-nav").hidden = screen === "membership";
        Object.entries(screens).forEach(([name, frame]) => {
          frame.hidden = name !== screen;
        });
        // 切页后把焦点交给新页面，键盘用户不会掉回 body。
        screens[screen].querySelector("iframe")?.focus({ preventScroll: true });
        if (screen === "profile") screens.profile.querySelector("iframe").contentWindow.postMessage({ type: "account-refresh" }, targetOrigin);
        navigationItems.forEach((item) => {
          const destination = ["profile", "content-settings"].includes(screen) ? "content-settings" : "home";
          item.setAttribute("aria-pressed", String(item.dataset.nav === destination));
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
        sendDemo("phone-demo-stage", { step: "app", binding: onboarding.binding });
      };

      function returnTo(screen) {
        if (history.state?.from === screen || history.state?.membershipReturn === screen) history.back();
        else switchScreen(screen, "replace");
      }

      const openMembership = (requested) => {
        if (!setupComplete()) return switchScreen("home", "replace");
        const albumId = typeof requested === "string" && /^[a-z0-9-]{1,80}$/.test(requested) ? requested : "membership";
        if (device.dataset.screen !== "membership") membershipReturn = device.dataset.screen;
        history.pushState({ membershipReturn }, "", `#membership?purchase=${encodeURIComponent(albumId)}`);
        lastPurchaseRoute = "";
        switchScreen("membership", "none");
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
          if (event.data?.type === "phone-setup") onboarding.resetFamily();
          if (event.data?.type === "device-call-state" && event.data.state === "outgoing") switchScreen("home");
          if (event.data?.type === "device-bind-state" && event.data.activated === false && onboarding.binding !== "unbound") {
            onboarding.forgetBinding();
            if (onboardingShell.hidden || onboardingShell.dataset.step !== "account") {
              switchScreen("home", "replace");
            }
          }
          if (event.data?.type === "review-scenario-change") {
            pendingScenarioRequest = event.data.requestId;
            screens.membership.querySelector("iframe").contentWindow.postMessage(event.data, targetOrigin);
            if (device.dataset.screen === "membership") switchScreen(membershipReturn);
          }
          return;
        }
        const active = device.dataset.screen;
        if (!device.hidden && event.source === frameFor(active).contentWindow) {
          const message = event.data;
          if (active === "home" && ["open-manage", "open-resources"].includes(message?.type)) {
            pendingDetail = { screen: "content-settings", message: { type: "content-open", panel: message.type === "open-manage" ? "profile" : "cast" } };
            switchScreen("content-settings");
          }
          if (["home", "content-settings"].includes(active) && message?.type === "open-setup") openOnboarding("setup");
          if (active === "home" && message?.type === "open-messages") {
            pendingDetail = { screen: "messages", message: { type: "contact-open", action: message.action } };
            switchScreen("messages");
          }
          if (active === "messages" && message?.type === "open-home") returnTo("home");
          if (active === "content-settings" && message?.type === "update-child-name") onboarding.renameChild(message.name);
          if (active === "content-settings" && message?.type === "open-account") {
            switchScreen("profile");
          }
          if (active === "profile" && message?.type === "account-delete") onboarding.resetFamily();
          if (["home", "content-settings"].includes(active) && message?.type === "kidbuddy-immersive") {
            document.querySelector(".bottom-nav").hidden = Boolean(message.on);
          }
          if (["content-settings", "messages"].includes(active) && message?.type === "open-purchase") {
            openMembership(message.albumId);
          }
          if (active === "content-settings" && message?.type === "cast-album" && setupComplete() && typeof message.albumId === "string") {
            sendDemo("cast-album", { albumId: message.albumId, episodeId: message.episodeId });
          }
          if (active === "membership" && message?.type === "membership-back") returnTo(membershipReturn);
          if (active === "membership" && message?.type === "purchase-completed") sendDemo("purchase-completed");
        }
        if (event.source === screens.membership.querySelector("iframe").contentWindow && event.data?.type === "review-scenario-ready" && event.data.requestId === pendingScenarioRequest) {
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
        if (route === "account") return switchScreen("profile", "replace");
        if (route === "setup" || onboarding.needsResume) return openOnboarding("setup", { historyMode });
        const screen = screenFromHash();
        if (screen === "membership" && Object.hasOwn(screens, history.state?.membershipReturn)) membershipReturn = history.state.membershipReturn;
        switchScreen(screen, historyMode);
      };
      window.addEventListener("popstate", () => followLocation());
      window.addEventListener("hashchange", () => followLocation());
      ["content-settings", "messages"].forEach((screen) => {
        frameFor(screen).addEventListener("load", () => {
          loadedFrames.add(screen);
          syncActivePanels();
        });
        if (frameFor(screen).contentDocument?.readyState === "complete" && frameFor(screen).contentDocument.URL !== "about:blank") loadedFrames.add(screen);
      });
      frameFor("membership").addEventListener("load", () => {
        lastPurchaseRoute = ""; syncActivePanels();
        if (pendingScenarioRequest) frameFor("membership").contentWindow.postMessage({ type: "review-scenario-change", requestId: pendingScenarioRequest }, targetOrigin);
      });
      if (entry.searchParams.get("setup") === "1") {
        entry.searchParams.delete("setup");
        history.replaceState(null, "", entry);
        onboarding.resetFamily();
      } else {
        followLocation("replace");
      }
      sendDemo("phone-demo-ready", { binding: onboarding.binding });
    </script>
  </body>
</html>
