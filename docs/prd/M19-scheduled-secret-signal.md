# M19 · 定时秘密信号

> **所属板块**：板块 F · 通信守护（第 2 模块；注：原「陪伴时刻」刷牙/收玩具习惯倒计时已双端删除并清理全部死代码）  
> **文档状态**：🟢 已对齐并完成 Demo（零 Mock 纯真声）+ PRD + SVG  
> **关联模块**：[M03 · 家长端消息页壳层](./M03-visual-system-and-parent-shell.md) · [M04 · 波波主屏安全区](./M04-bobo-home-and-proactive.md) · [M18 · 统一消息中心与双向微聊](./M18-family-call-and-unified-messages.md)

---

## 1. 模块目标与核心原则

M19 定义 KidBuddy 5.0 的轻量亲子惊喜机制——**「定时秘密信号」**：家长在「消息」页底部提前录制一段 `5–60 秒` 真声语音并设定送达时机（**指定时间**或**下次开机**），孩子在 1.4 寸圆屏拆开紫金信封聆听后，可即时录一段真声回信自动回流至家长消息中心。

### 0–1 已锁定四大产品原则
1. **彻底去 Mock（纯真声 + 双真实时机）**：移除家长端「使用示例语音」与「5 秒后 · 演示」，移除设备端「听示例信号」与「寄示例」；家长端仅支持真实麦克风录制 **`5–60 秒`** 音频并选择 **`指定时间（time）`** 或 **`下次开机（boot）`**。
2. **防打扰送达仲裁**：
   - 孩子位于一级主频道且未播放音频/晚安时，到点自动弹出紫金信封并伴随电台音效播报；`15 秒` 无操作自动退回，并在主屏右中保留带暖黄提示点的 `✉️` 徽章待拆；
   - 孩子正在听故事、拍照、玩调音瓶或种子旅行时，**绝不弹窗打断**，仅将状态置 `waiting` 并轻提示「收到来自家人的秘密信号，回首页拆开吧」。
3. **纯圆屏触控（全机 A 键纯净化收官）**：移除秘密信号页内的物理 A 键绑定，语音提示统一为「点一下屏幕就能说哦」；至此全机物理 A 键白名单收口为唯一一行 `allowAKeyHere = aiShortcutModes.has(state.mode)`（仅主屏 / 故事播放 / AI 对话页）。
4. **双端清理「陪伴时刻」残留**：同步彻底删除 `shared/family-play.js` 与 `device/play-family.css` 中残留的刷牙/收玩具习惯倒计时代码与样式，保持代码库干净单一职责。

---

## 2. 全生命周期与防打扰仲裁

![M19 定时秘密信号全生命周期](./assets/m19/m19-secret-signal-lifecycle.svg)

![M19 防打扰送达仲裁矩阵与双端状态回执](./assets/m19/m19-anti-interrupt-and-states.svg)

### 2.1 孩子端真声回信机制（`device/play-family.js` & `shared/family-play.js`）
- **拆信同步留档**：孩子听完家长秘密信号后，系统自动将该段家长真声写入 `voice-thread`（标已读）并将信号状态更新为 `opened`；
- **静默自动寄出**：孩子点击 `🎤 录回信` 启动 `recordPlayClip(..., { stopOnSilence: true })`，页面实时展示声波能量条与 `MM:SS` 计时；检测到孩子开口发声（`≥3` 帧 `rms > 0.018`）后，停顿 **`1.5 秒`** 自动结束并寄出，也可手动点击「寄出」（最短有效时长 `0.45s`，最长 `60s`）；
- **回流消息中心**：回信以 `from: 'child', to: signal.sender, clipId` 写入共享 `voice-thread`，家长端消息流自动展示 **`· 秘密回信`** 标记并支持直接回放孩子真声，底部秘密信号状态条同步更新为「宝宝给你回信啦，点击上方语音收听」。

---

## 3. 代码映射与验收自检

| 领域 | 核心文件 | 关键符号 |
| :--- | :--- | :--- |
| 信号存储与真实录音 | [shared/family-play.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/family-play.js) | `createSignal` / `listSignals` / `saveSignal` / `recordPlayClip` / `clipSource` |
| 家长端消息页埋信抽屉 | [phone/views/messages.inc](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/views/messages.inc) · [phone/family-play.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/family-play.js) | `#family-dialog` / `#family-trigger(time\|boot)` |
| 设备端防打扰送达与回信 | [device/play-family.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/play-family.js) · [device/play-family.css](file:///Users/xmly/Desktop/kidbuddy-5.0/device/play-family.css) | `createFamilyPlay` / `playSignal` / `reply` / `homeHint` |
| 全机 A 键终极收口 | [device/device.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/device.js) | `allowAKeyHere = aiShortcutModes.has(state.mode)` |
