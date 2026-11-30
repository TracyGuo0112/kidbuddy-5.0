# M12 · VIP 商业化与付费转化闭环

> **所属板块**：板块 D · 内容商业（第 3 模块 / 板块 D 收官）  
> **文档状态**：🟢 已对齐并完成 Demo + PRD + SVG  
> **关联模块**：[M03 · 家长端壳层与消息帮学卡](./M03-visual-system-and-parent-shell.md) · [M10 · 设备端波波的书房与播放器](./M10-device-study-and-player.md) · [M11 · 家长端故事 Tab 与选集投播](./M11-parent-stories-cast-and-bedtime.md)

---

## 1. 模块目标与核心原则

M12 定义 KidBuddy 5.0 双端统一的 **喜马拉雅儿童 VIP 商业化闭环**——涵盖内容分级与试听额度、设备端温和锁集触达、家长端三大转化入口、宿主统一收银台复用以及支付后双端秒同步机制。

### 0–1 已锁定四大产品原则
1. **宿主统一收银台零侵入复用**：家长端从任意入口（消息页帮学卡、故事页锁集、我的页 VIP 卡或扫码）拉起付费时，纯复用喜马拉雅儿童 App 统一儿童 VIP 收银台（年卡 ¥188 / 月卡 ¥25 / 季卡 ¥78），**不叠加额外专辑上下文横幅**，支付完成同步权益后**直接静默返回来源页**。
2. **设备端温和付费墙 + 后台常开推想听**：VIP 专辑固定 **前 2 集免费试听**；孩子触达第 3 集起，1.4 寸圆屏弹出温和付费墙（标题「免费听完啦」+ 居中收银台二维码 + 固定提示「喊爸妈扫码就能继续听」+ 底部「听其他免费故事」返回「波波的书房」），同时后台静默向家长端「消息」页推送置顶横滑「孩子想听」帮学卡（**系统常开、不可关闭**，内置 `22:00–07:00` 夜间静默与 `24h` 同专辑去重）。
3. **端职责清晰拆分（移除设备端独立会员页）**：1.4 寸圆屏面向儿童，彻底移除独立的「会员权益」到期查询页与设备侧主动续费入口；会员状态展示、有效期查询与续费全权归家长端「我的 → VIP 会员权益」管理。
4. **收听体验优先于强制锁断**：播放中途会员到期**绝不打断正在听的这一集**（写入 `pendingLock`，等本集自然播完才弹续费墙）；4G 流量年卡过期期间，本地已缓存 VIP 专辑保留 **2 小时权益缓存宽限期**。

---

## 2. 双端商业化转化闭环全景

![M12 双端 VIP 转化与秒同步闭环](./assets/m12/m12-conversion-closed-loop.svg)

### 2.1 三大核心触点与转化路径

| 转化路径 | 触发端 | 触发动作 | 承接界面 | 支付完成回流动作 |
| :--- | :--- | :--- | :--- | :--- |
| **路径 A · 当面扫码直达** | 设备端 → 家长端 | 孩子点第 3 集起触发圆屏 QR 码，家长扫码 | 宿主统一儿童 VIP 收银台 | 收银台静默返回；设备端监测权益生效，翻为「可以听啦 ✓」并 **900ms 自动续播**该锁集 |
| **路径 B · 消息页置顶横滑帮学卡** | 设备端后台推送 → 家长端「消息」 | 孩子触锁集时自动上报（`origin: 'device'`），消息页顶部展示含**「对孩子帮助」**的可横滑卡片 | 点「查看价格与权益」进入宿主统一收银台 | 支付后清空所有待办提醒卡，静默返回「消息」页 |
| **路径 C · 家长主动开通/解锁** | 家长端「故事」/「我的」 | ① 故事页选集抽屉选第 3 集起点击「解锁本集」；②「我的 → VIP 会员权益」点击「立即开通 / 续费 VIP」 | 宿主统一儿童 VIP 收银台 | 支付后静默返回原页；「故事」页全集立即可投播，「我的」页更新至 `VIP 在期 · 有效期至 YYYY-MM-DD` |

---

## 3. 内容权益分级与四大商业化护栏

![M12 内容权益矩阵与四大商业化护栏](./assets/m12/m12-entitlement-and-edge-guards.svg)

### 3.1 全库 57 张专辑权益分级规则（`shared/commerce.js`）
- **免费专辑（`access: 'free'`，共 35 张）**：全集永久免费，双端无付费角标，不受会员状态影响。
- **限时免费专辑（`access: 'limited'`，共 1 张）**：在 `freeUntil` 截止时间前展示绿底 **`限免`** 角标且全集免费；超过 `freeUntil` 自动回落为 `VIP` 权益校验。
- **VIP 专属专辑（`access: 'vip'`，共 21 张）**：封面右上角展示黄底 **`VIP`** 角标；非会员模式下 **前 2 集（`index 0, 1`）永久免费试听**（选集列表标绿底「免费试听」/「试听」），第 3 集起（`index >= 2`）标「会员」/「VIP」并触发付费拦截。

### 3.2 四大核心边界护栏
1. **在播中途到期保护（`pendingLock`）**：
   - 当设备正在播放 VIP 专辑的第 3 集及以上时，若恰好发生会员到期（`wasActive && !next.vipActive`），**严禁中断当前音频或切出付费墙**；
   - 设备仅写入 `state.pendingLock = { mode, albumId, episodeId }` 并轻声播报「会员已到期，这一集听完后需要家长续费」，直至当前集自然播放结束才弹出续费付费墙。
2. **「孩子想听 VIP 提醒」常开与防打扰护栏（`shared/membership-rules.js` & `shared/notify-settings.js`）**：
   - **不可关闭**：家长端「我的 → 设备与陪伴设置」不提供关闭开关，`readNotifySettings().remindersEnabled` 恒为 `true`；
   - **仅设备端可创建**：`commerce.request()` 严格校验 `origin === 'device'` 且排除家长/手机/App 来源，避免家长自己在 App 里点锁集时反向给自己发推送；
   - **夜间静默（`22:00–07:00` 上海时区）**：静默期内 `reminderDecision()` 返回 `{ ok: false, reason: 'quiet' }`，不新增家长提醒卡；
   - **24 小时同专辑去重与自动过期**：`REMINDER_TTL_MS = 24h`，同一专辑 24 小时内重复触发返回 `duplicate` 不刷屏；已读只消除消息 Tab 红点，卡片保留至 24 小时过期或家长开通 VIP 自动清空；
   - **成长帮助文案强制齐备**：全库 57 张专辑均配置专属 `benefit` 文案，保证每张置顶横滑卡均清晰传达「对孩子帮助」。
3. **设备端移除独立「会员权益」页**：
   - 删除原设备端 `world-membership` 入口、`member-benefits` 到期日期卡片与设备端主动 `renew-membership` 流程；
   - 设备端仅在孩子触达 VIP 锁集时展示 `asking`（二维码付费墙）与支付同步后的 `unlocked`（`可以听啦 ✓`）两种状态，保持 1.4 寸圆屏儿童向纯粹性。
4. **4G 流量年卡过期 2 小时权益宽限期（`MEMBERSHIP_CACHE_MS`）**：
   - 联网时设备每 5 分钟刷新并持久化 `membershipCache = { verifiedAt, active, expiresAt }`；
   - 4G 流量年卡过期期间：已缓存的免费/限免专辑可直接续听；已缓存的 VIP 专辑在最近校验 `2 小时` 内仍放行续听，超 2 小时未联网校验则提示「流量年卡已过期，续费恢复后即可继续畅听」。

---

## 4. 关键交互规格与状态机

### 4.1 设备端 1.4 寸圆屏付费墙（`device/device.js` + `device/paywall.css`）

| 状态 | 顶部标题 | 中央主体 | 说明文案 | 底部按钮 | 物理 B 键行为 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`asking`（集数试听完）** | `免费听完啦` | 居中收银台二维码（`36% × 36%` 白底圆角） | `喊爸妈扫码就能继续听` | `听其他免费故事`（关墙跳转 `波波的书房`） | 单按关闭付费墙返回原页 |
| **`asking`（过期续费）** | `喊爸妈扫一扫` | 居中收银台二维码 | `请爸妈扫码续费`（或静默/上报提示） | `听其他免费故事`（关墙跳转 `波波的书房`） | 单按关闭付费墙返回原页 |
| **`unlocked`（秒同步解锁）** | `可以听啦！` | 波波黄圆形大对勾 `✓`（`28cqw`） | 语音播报「爸爸妈妈已经开通啦！马上接着播」 | `▶ 开始听` / `打开播放器`（**900ms 自动续播**） | 单按关闭并返回 |

### 4.2 家长端宿主统一收银台（`phone/views/membership.inc` + `phone/membership.js`）
- **套餐矩阵**（与喜马拉雅儿童统一 VIP 对齐）：
  - `annual`：**年度会员 ¥188 / 年**（默认选中，365 天，参考原价 ¥358，显示 `累计已省170.0元`）；
  - `monthly`：**月度会员 ¥25 / 月**（30 天，参考原价 ¥30，显示 `累计已省5.0元`）；
  - `quarterly`：**季度会员 ¥78 / 季**（90 天，参考原价 ¥88，显示 `累计已省10.0元`）。
- **支付状态机**：
  - `idle`（`确认协议并支付`）→ 点击支付进入 `paying`（`处理中…`，按钮禁用防重复提交）→ 写入订单并更新 `vipExpiresAt`（在期续费从现有 `vipExpiresAt` 顺延，不吞剩余天数）→ 进入 `syncing`（`同步中…`，广播 `purchase-completed` 至设备与家长全壳层）→ 进入 `done`（`完成，返回`）→ 自动调用 `goBack()` 静默返回来源页。
- **幂等与切后台保护**：
  - 页面隐藏（`document.hidden`）或切换 Tab 时取消未提交的支付计时器；已提交的订单在恢复可见后安全完成返回，不重复扣款。

### 4.3 家长端「我的 → VIP 会员权益」卡片（`phone/views/account.inc` + `phone/mine.js`）
- **从未开通（`status: 'none'`）**：副标展示 `VIP未开通`，右侧按钮 **`立即开通`**；
- **VIP 在期（`status: 'active'`）**：副标展示 `VIP 在期 · 有效期至 YYYY-MM-DD`，右侧按钮 **`续费 VIP`**；
- **VIP 已到期（`status: 'expired'`）**：副标展示 `VIP已到期`，右侧按钮 **`续费 VIP`**。

---

## 5. 代码映射与验收自检

| 领域 | 核心文件 | 关键符号 |
| :--- | :--- | :--- |
| 会员规则与常量 | [shared/membership-rules.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/membership-rules.js) | `FREE_EPISODE_COUNT(2)` / `MEMBERSHIP_CACHE_MS(2h)` / `REMINDER_TTL_MS(24h)` / `QUIET_START_HOUR(22)` / `reminderDecision` |
| 提醒常开策略 | [shared/notify-settings.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/notify-settings.js) | `readNotifySettings().remindersEnabled === true` |
| 商业化状态仓 | [shared/commerce.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/commerce.js) | `membershipPlans` / `membershipStatus` / `contentAccess` / `visibleReminders` / `request` / `purchase` |
| 二维码生成 | [shared/purchase-link.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/purchase-link.js) | `purchaseLink` / `purchaseQR` |
| 设备端付费墙与同步 | [device/device.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/device.js) · [device/paywall.css](file:///Users/xmly/Desktop/kidbuddy-5.0/device/paywall.css) | `playbackBlock` / `openPaywall` / `renderPaywall` / `handleCommerceChange` / `scheduleUnlockedContinuation` / `pendingLock` |
| 家长端统一收银台 | [phone/views/membership.inc](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/views/membership.inc) · [phone/membership.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/membership.js) | `openPurchase` / `purchase` / `returnAfterPayment` |
| 消息页置顶横滑帮学卡 | [phone/views/messages.inc](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/views/messages.inc) · [phone/messages.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/messages.js) | `renderReminders` / `.reminder-carousel` / `benefit` |
| 故事页锁集 & 我的页卡 | [phone/content-settings.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/content-settings.js) · [phone/mine.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/mine.js) | `解锁本集` / `data-mine-purchase` |
