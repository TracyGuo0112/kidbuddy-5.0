# M18 · 家庭通话、双向语音与统一消息中心

> **所属板块**：板块 F · 通信守护（第 1 模块）  
> **文档状态**：🟢 已对齐并完成 Demo + PRD + SVG  
> **关联模块**：[M02 · 物理双键铁律与频道体系](./M02-device-system-and-controls.md) · [M03 · 家长端消息页置顶帮学卡](./M03-visual-system-and-parent-shell.md) · [M12 · VIP 商业化提醒](./M12-vip-commercialization-and-conversion.md) · [M19 · 定时秘密信号](./README.md)

---

## 1. 模块目标与核心原则

M18 定义 KidBuddy 5.0 的**亲子与家庭通信中枢**——由设备端一级频道「波波的朋友们」（通讯录 + 语音信箱）与家长端「统一消息中心」（置顶横滑 VIP 帮学卡 + 家人/朋友共享微聊流 + 一键通话与全局来电浮层）共同构成。

### 0–1 已锁定五大产品原则
1. **家庭通讯录 8 人白名单 & 管控永久放行**：家庭成员上限 `8` 人（`familyMemberLimit = 8`），由家长在「我的 → 家庭通讯录」维护并同步至设备；设备端仅允许拨打白名单内成员，且**上课禁用与每日时长用完期间永久放行「波波的朋友们」**，保障亲子通信刚需不中断。
2. **通话纯触屏操作（移除通话中 A 键接听/挂断）**：延续 M13–M15 的物理键纯净化原则，**右上橙色 A 键在来电与通话中均不响应**，接听与挂断全部通过 1.4 寸圆屏触屏大按钮完成（避免与 AI 语音键心智混淆与误挂断）；支持家长在「我的 → 设备播放偏好」开启「家人来电自动接听（`autoAnswer`）」。
3. **双端统一「按住说话」真实计时录音（1–60s）**：家长端支持按住说话（`<400ms` 轻提示、上滑 `>50px` 取消、最长 `60s`）；设备端微聊信箱同步升级为 **`🎤 按住说话`** 真实按住计时录音（取消原单击假发 4 秒），松开发送并即时同步至家长端。
4. **共享微聊流 + 置顶横滑 VIP 帮学卡**：家长端「消息」页顶部固定置顶可横滑「孩子想听」VIP 帮学卡（必开不可关闭，展示「对孩子帮助」），下方为**家庭与朋友共享微聊流**（当前家长居右、孩子 / 其他家人 `家人` / 好朋友 `朋友` 居左，按时间线穿插多方通话记录）。
5. **异常提示精准拆分「未开机」vs「4G 流量年卡已过期」**：彻底淘汰「设备离线 / 没有网络」旧文案——家长端呼出/发语音精准提示 `波波当前未开机` 或 `波波流量年卡已过期，请先续费流量年卡`；设备端拨号/发语音统一校验 4G 状态并提示 `流量年卡已过期，请让爸爸妈妈在 App 充值续费哦`。

---

## 2. 双端家庭通话与双向语音闭环

![M18 双端家庭通话与双向语音闭环](./assets/m18/m18-call-and-voice-flow.svg)

### 2.1 家庭通话状态机（`device/system-controller.js` & `phone/global-call.js`）
- **发起与现场挂起**：任意一端发起通话前先校验绑定、开机与 4G 流量年卡状态；接通/振铃期间设备调用 `suspend()` 暂停音频并保存原页面上下文，结束后自动 `resume()` 无损恢复。
- **振铃与 30 秒超时**：
  - 设备端来电默认振铃 `30 秒`（若开启 `autoAnswer` 则直接进入 `active` 通话中）；家长端无论当前停留在「守护 / 故事 / 我的 / 消息」哪个页面，均弹出全局来电浮层（`phone/global-call.js`）；
  - 超时未接自动挂断，设备端弹「未接来电」Toast，双方记录写入 `kidbuddy.call-log.v1`（保留 `30 天`、最多 `200 条`）。
- **SOS 抢占优先级**：孩子触发紧急 SOS 时，若当前存在普通家庭通话，系统立即结束普通通话以最高优先级进入 SOS 呼叫。

### 2.2 设备端「波波的朋友们」与语音信箱（`device/device.js` & `device/system-view.js`）
- **一级主频道新语音气泡**：仅在一级主频道左上角弹出家长头像新语音气泡（绝不遮挡波波人脸），点击立即播报；
- **微聊信箱抽屉（`voice-inbox`）**：按最新时间倒序展示语音消息，清晰区分家长真实头像、朋友薄荷绿头像（`· 朋友`）与孩子自己发出的语音（`我 → 爸爸`），带未读红点与播放高亮态；
- **底部 `🎤 按住说话`**：按住进入橙色录音高亮态并实时显示 `松开发送 · X″`（最长 `60s` 自动发送），`<400ms` 误触弹 Toast「按住说话，松开发送」，无 4G 流量时直接提示续费流量年卡。

---

## 3. 家长端统一消息中心架构与红点规则

![M18 家长端统一消息中心四层结构与异常矩阵](./assets/m18/m18-unified-messages-layout.svg)

### 3.1 四层结构规范（`phone/views/messages.inc` & `phone/messages.js`）
1. **L1 顶栏**：左返回「守护」、中显示宝贝名、右一键语音通话图标；SOS 进行中/刚结束时在顶栏下插入醒目 SOS 状态横幅；
2. **L2 置顶横滑 VIP 帮学卡**：单条 `100%` 满宽、多条 `87%` 右露下张边 + 分页圆点，支持触摸/鼠标拖拽/滚轮横滑，绝不打断下方对话衔接，进入消息页自动消红点（卡片保留至 24h 过期或开通 VIP 清空）；
3. **L3 家庭与朋友共享微聊流**：混排 `voice-thread`（最多 40 条）与 `call-log`（30 天），支持点按播放普通语音与 M19 秘密回信真实音频；
4. **L4 底部交互栏**：正上方为 M19「埋一个秘密信号」入口，底部为【按住说话】全宽主按钮（上滑 `>50px` 显示「松开取消」）。

### 3.2 未读红点聚合公式（`phone/unread-badge.js`）
$$\text{UnreadCount} = \text{未读想听卡数} + \text{未播孩子语音数} + \mathbb{I}(\text{SOS 进行中})$$
- 未绑定状态下红点强制隐藏归零；
- 家长点开孩子语音播放即刻调用 `markVoicePlayed()` 消掉对应未读数。

---

## 4. 代码映射与验收自检

| 领域 | 核心文件 | 关键符号 |
| :--- | :--- | :--- |
| 家庭通讯录（8 人上限） | [shared/family-members.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/family-members.js) | `familyMemberLimit(8)` / `familyRoster` |
| 共享语音流与通话流水 | [shared/voice-thread.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/voice-thread.js) · [shared/call-log.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/call-log.js) | `appendVoiceMessage` / `markVoicePlayed` / `appendCall` / `callLogRetentionMs(30d)` |
| 设备端通话、去 A 键与按住说话 | [device/system-controller.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/system-controller.js) · [device/system-view.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/system-view.js) · [device/device.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/device.js) · [device/voice-inbox.css](file:///Users/xmly/Desktop/kidbuddy-5.0/device/voice-inbox.css) | `startCall` / `answerCall` / `endCall` / `renderVoiceInbox` / `finishVoiceInboxRecording` |
| 家长端消息中心、全局通话与红点 | [phone/messages.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/messages.js) · [phone/global-call.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/global-call.js) · [phone/unread-badge.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/unread-badge.js) | `renderReminders` / `renderTimeline` / `mountGlobalCall` / `mountUnreadBadge` |
