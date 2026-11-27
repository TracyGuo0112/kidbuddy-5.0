# KidBuddy 5.0 交互层级重构规范 & Codex 详细修改操作清单

> **文档用途**：作为 KidBuddy 5.0 双端联动原型（孩子圆屏设备 + 家长手机 App）的**目标交互架构权威规范**与 **Codex 直接可执行的分阶段改造清单**。  
> **适用仓库**：`kidbuddy-5.0/`（原生 ES Module + HTML/CSS + Python `dev-server.py`，无构建步骤）  
> **核心原则**：按既定 6 项架构决策（1A / 2A / 3A / 4A / 5A / 6A）落地，不破坏 `interaction.html` 双端联调通信、`?stage=1` 一键布景、`?play=1` 玩法演示及无障碍键盘支持。

---

## 目录

1. [目标信息架构（IA）总览](#1-目标信息架构ia总览)
2. [设备端（圆屏）交互与层级规范](#2-设备端圆屏交互与层级规范)
3. [家长端（手机 App）交互与层级规范](#3-家长端手机-app交互与层级规范)
4. [跨端状态映射与通信契约](#4-跨端状态映射与通信契约)
5. [Codex 分阶段修改操作清单（逐文件级指令）](#5-codex-分阶段修改操作清单逐文件级指令)
6. [视觉美化升级方案（待选定后执行 Phase 6）](#6-视觉美化升级方案待选定后执行-phase-6)
7. [全量走查与回归验收清单](#7-全量走查与回归验收清单)

---

## 1. 目标信息架构（IA）总览

### 1.1 设备端目标站点地图（圆屏）

```mermaid
flowchart TD
  BOOT["开机动画 boot"] --> BIND_CHECK{"已激活绑定?"}
  BIND_CHECK -- "否" --> BIND["绑定二维码 bind"]
  BIND_CHECK -- "是" --> HOME["L1-1 波波主屏 home"]
  BIND -- "绑定成功" --> HOME

  HOME <--> STORIES["L1-2 找故事 bobo-stories"]
  STORIES <--> EXPLORE["L1-3 爱探索 bobo-explore"]
  EXPLORE <--> FAMILY["L1-4 家庭与好友 bobo-family"]
  FAMILY <--> SETTINGS["L1-5 设置 bobo-settings"]

  HOME --> CHAT["L2 AI 问问 chat"]
  HOME --> GROWTH["L2 和波波的关系 bobo-growth"]
  GROWTH --> CSTORY["L3 彩蛋故事 companion-story (3阶段)"]
  GROWTH --> SC["L3 声音收集 sound-collection"]

  HOME -. "情境/语音/家长触发" .-> PLAY["情境玩法 play-blow / play-weather / play-habit / play-secret / play-theatre / play-props"]
  PLAY -. "返回来源栈 playOrigin" .-> HOME

  STORIES --> CAT["L2 找故事清单 catalog (含顶部: 最近收听 / 我的收藏)"]
  CAT --> RECENT["L3 最近收听 recent"]
  CAT --> SUBS["L3 我的收藏 subscriptions"]
  CAT --> ALBUMS["L3 分类专辑列表 albums"]
  RECENT --> PLAYER["L4 播放器 album"]
  SUBS --> PLAYER
  ALBUMS --> PLAYER
  PLAYER --> QUEUE["L5 分集列表 queue"]

  EXPLORE --> ETOOLS["L2 爱探索工具页 explore-tools"]
  ETOOLS --> CAM["L3 拍照识图 camera"]
  ETOOLS --> BEAN["L3 彩虹调音瓶子 sound-bean"]
  ETOOLS --> SC
  BEAN --> BEAN_BOOK["L4 声音豆图鉴 sound-bean-book"]
  SC --> SC_CARD["L4 声音卡详情 sound-card"]
  SC --> BEAN_BOOK

  FAMILY --> CONTACTS["L2 联系人与家长语音 family-contacts"]
  CONTACTS --> CALL["浮层: 通话 call-active"]
  CONTACTS --> INBOX["浮层: 语音收件箱 voice-inbox"]

  SETTINGS --> SLIST["L2 设置清单 settings-list"]
  SLIST --> QS["浮层: 声音与亮度 quick-settings"]
  SLIST --> PAYWALL["浮层: 会员权益 paywall"]
  SLIST --> BEDTIME_INFO["行内状态: 晚安计划"]
  SLIST --> RESET["二次确认: 恢复出厂设置"]
```

### 1.2 家长端目标站点地图（手机 App · 3 Tab）

```mermaid
flowchart TD
  SHELL["家长 App 壳层 shell.inc<br/>含全局通话弹窗 global-call-dialog"] --> TAB1["Tab 1 · 守护 home (guard.inc)"]
  SHELL --> TAB2["Tab 2 · 故事 stories (content-settings.inc)"]
  SHELL --> TAB3["Tab 3 · 我的 mine (account.inc)"]

  SHELL --> MSG["L2 全屏页 · 消息 messages (隐藏底栏)"]
  SHELL --> VIP["L2 全屏页 · 会员中心 membership (隐藏底栏)"]
  SHELL --> ONBOARD["独立流 · 扫码绑定引导 onboarding (隐藏底栏)"]

  TAB1 -- "右上角消息 / 设备卡消息 / 陪伴时刻回信" --> MSG
  TAB1 -- "未绑定: 连接我的波波" --> ONBOARD
  TAB1 -- "左上角宝贝头衔" --> TAB3
  TAB1 -- "点位置" --> DLG_LOC["底部抽屉: 位置详情"]
  TAB1 -- "点动态记录" --> DLG_REC["底部抽屉: 收听/聊天详情"]
  TAB1 -- "点声音豆卡片" --> DLG_BEAN["弹窗: 声音豆试听与视角照片"]
  TAB1 -- "埋秘密信号" --> DLG_SIG["弹窗: 录制与定时秘密信号"]

  TAB2 -- "搜索/查看全部" --> SHEET_SEARCH["底部抽屉栈: 搜索 → 选集投播 (可回退)"]
  TAB2 -- "锁定VIP集" --> VIP
  TAB2 -- "晚安听单入口" --> TAB3

  TAB3 -- "儿童档案卡" --> SHEET_PROFILE["底部抽屉: 编辑昵称/性别/生日/4档分龄"]
  TAB3 -- "VIP 权益卡" --> VIP
  TAB3 -- "晚安仪式" --> SHEET_BEDTIME["底部抽屉: 晚安仪式设置"]
  TAB3 -- "AI 对话" --> INLINE_AI["行内开关 + 命令回执"]
  TAB3 -- "上课禁用" --> SHEET_FOCUS["底部抽屉: 立即禁用 + 多时段作息"]
  TAB3 -- "每日使用时长" --> SHEET_LIMIT["底部抽屉: 每日时长上限"]
  TAB3 -- "允许拍照" --> INLINE_CAM["行内开关 + 命令回执"]
  TAB3 -- "家庭通讯录" --> SHEET_FAMILY["底部抽屉: 家庭成员增删"]
  TAB3 -- "指南/日志/客服/关于/清除数据" --> MINE_SUB["L2 全屏子页 (隐藏底栏)"]
```

---

## 2. 设备端（圆屏）交互与层级规范

### 2.1 一级轮播与深度收敛规则
- **一级频道维持 5 页**：`home`（波波主屏）、`bobo-stories`（找故事）、`bobo-explore`（爱探索）、`bobo-family`（家庭与好友）、`bobo-settings`（设置）。
- **主屏分页可发现性**：`home` 页**显示**底部 5 点分页指示器（低饱和柔和圆点，位于爱心按钮下方安全弧区内，不遮挡波波与爱心），消除左右滑动无提示的问题。
- **「我的」层级移除与功能归位**：
  - 删除独立页面 `mine`（不再出现在「设置」下）。
  - **最近收听 (`recent`)** 与 **我的收藏 (`subscriptions`)** 统一收归到 `catalog`（找故事清单）顶部的双胶囊快捷入口（始终显示，无数据时展示空态引导）。
  - **会员权益**直接上浮为 `settings-list`（设置清单）的第二行（附有效期副文案，点击打开 `paywall`）。
  - **晚安计划状态**作为 `settings-list` 第三行只读展示（如 `20:30 · 睡美人` / `未设置`，点击 Toast 提示“可在家长 App「我的 → 晚安仪式」调整”）。
- **「爱探索」与「声音收集」理顺**：
  - `explore-tools` 保持 3 项：`拍照识图`、`彩虹调音瓶子`、`声音收集`。
  - `sound-bean`（彩虹调音瓶子）的取景页与开奖页右上角增加小图标入口 `📖 图鉴`，点击直接进入 `sound-bean-book`（`soundOrigin = 'sound-bean'`），返回时回到调音瓶。
  - `sound-collection`（声音收集）顶部增加两段式切换胶囊：`声音卡` | `声音豆`（移除原来塞在网格底部的一颗孤立入口瓦片），两端概念与家长端对齐。
  - 统一命名：AI 问问空闲页（`voice-view.js`）里的「看一看」改名为 **「拍照识图」**；识别结果页 `camera-result` 的第二个按钮从「回到首页」改为 **「返回」**（退回 `camera.origin`）。
- **清理遗留死页**：
  - 移除主流程不可达的 `world`（旧听故事首页 `renderWorldHome`）、`english`、`study`。
  - `games`（陪你玩 6 宫格）**退出产品主导航**：仅在 `?play=1` 演示模式或设备外侧「演示控制台」新增的快捷入口中可用，任何正常玩法退出都**不再**落入 `games`。

### 2.2 统一返回与来源栈规范
1. **玩法来源栈 `state.playOrigin`**：
   - 凡进入 `play-*` 或 `sound-bean`，在 `selectMode()` 中记录 `state.playOrigin`（从 `home` 触发记 `'home'`；从 `explore-tools` 进入 `sound-bean` 记 `'explore-tools'`；从 `chat` 语音命令触发记 `state.chatOrigin || 'home'`；仅当从 `games` 点进时记 `'games'`）。
   - `backDestination()` 中：
     - `mode.startsWith('play-')` → 返回 `state.playOrigin || 'home'`；
     - `mode === 'sound-bean'` → 返回 `state.playOrigin || 'explore-tools'`；
     - `sound-bean.js` 内部的 `goBack()`：
       - 若 `mode === 'sound-bean'` 且 `round.model?.phase === 'story'`：停止音频，回退到 `phase = 'reward'`（保留开奖结果），不直接退出玩法；
       - 否则调用全局 `goBack()`（按 `state.playOrigin` 返回），严禁硬编码 `navigate('home')`。
2. **统一屏内返回按钮（圆屏安全区 Header）**：
   - 抽离公共渲染函数 `renderRoundHeader(title, { backLabel = '返回', rightAction = '' })`，采用圆屏顶部安全区布局（左上圆形返回按钮 `data-action="device-back"` + 居中截断标题）。
   - **所有 L2 及以下页面必须展示屏内返回按钮**：`catalog`、`albums`、`recent`、`subscriptions`、`album`、`story`、`queue`、`explore-tools`、`sound-collection`、`sound-card`、`sound-bean`、`sound-bean-book`、`bobo-growth`、`companion-story`、`family-contacts`、`settings-list`、`chat`、`camera`、`play-blow`、`play-weather`、`play-habit`、`play-secret`、`play-theatre`、`play-props`。
3. **修复左缘右滑返回手势**：
   - 在 `device.js` 中，将 `edgeSwipe` 与 `queueDrag` 整合为带**方向锁（axis-lock）**的手势识别：在非一级页且起点 `clientX <= rect.left + rect.width * 0.22` 时，**允许**从 `.queue-scroll` 或 `button` 上起手；若水平位移 `dx >= 35 && dx > Math.abs(dy) * 1.5` 则触发 `goBack()` 并抑制点击，若垂直滑动则交还给列表滚动。

### 2.3 圆屏 6 级浮层仲裁栈（严禁互盖）

从高到低共 6 个优先级，**低优先级浮层不得在高优先级存在时弹出或覆盖渲染**：

| 层级 | 名称 | 包含元素 | 抢占与退出规则 |
| :---: | :--- | :--- | :--- |
| **L6** | 系统致命/不可中断层 | `boot`、`power-off`、`ota`（downloading/done）、`sos` | 最高优先级；`sos` 可抢占除升级中以外的所有状态；升级中屏蔽全部输入 |
| **L5** | 实时通信层 | `incoming-call`、`call-active` | 挂起媒体与业务态（`suspend()`），通话结束后 `resume()` 恢复 |
| **L4** | 系统控制与拦截层 | `quick-settings`、`ai-disabled`、`disabled`、`bind` | 打开 `quick-settings` 前必须校验 `!state.paywall && !state.overlay && !state.device.locked && state.mode !== 'bind'` |
| **L3** | 业务弹窗层 | `paywall`、`voice-inbox`、`camera-result` | 物理 B 键与键盘 `Escape` 统一走同一关闭/回退路径（`paywall` 统一调用 `backFromPaywall()`） |
| **L2** | 庆祝动效层 | `companion.ceremony` | **不得盖住 L3~L6**；仅当 `!state.overlay && !state.paywall && !state.listeningSession && state.call.state === 'idle'` 时显示；渲染顺序置于 `overlay` 之下 |
| **L1** | 轻提示与被动挂件层 | `system-toast`、`screen-feedback`、`voice-message-notice`、首页彩蛋挂件 | 不阻断操作；`秘密信号` 到点时若设备不在 `home` / L1 轮播页，**不强行切页打断**，仅置为 `waiting` + Toast 提醒，并在 `home` 保留 `✉️` 小信封 |

### 2.4 双物理按键（A / B）铁律矩阵（落实 6A）

| 按键操作 | 全局标准行为 | 允许的特例（仅以下 2 处） | 严禁行为（本次必须清理） |
| :--- | :--- | :--- | :--- |
| **A 键短按** | 唤起/发送 AI 语音；息屏首次亮屏（5s内再按倾听） | ① 来电接听 / 通话挂断；② 拍照/调音瓶快门；③ 当前页面主按钮确认（如拆信/开始/播放） | 无 |
| **A 键长按（≥350ms）** | 按住说话，松手发送；播报中立即打断 | ① 吹气魔法：按住模拟吹气；② 职业道具（小医生）：按住听心跳 | 无 |
| **B 键短按** | **永远是系统返回 / 关闭最顶层浮层**；锁屏/息屏时解锁回首页 | **唯一业务特例**：习惯倒计时运行中（`play-habit` 且 `habit && !habit.done`）为「暂停/继续」；屏幕底部常驻「退出挑战」按钮（收玩具额外展示「收好啦」按钮） | ❌ 习惯选择页短按 B 启动「收玩具」<br>❌ 职业道具选角页短按 B 切换角色<br>❌ 职业道具页要求双击 B 回首页<br>❌ 分支剧场把短按 B 劫持为路线二（改由屏内双卡片点击选择，A 键可选高亮项，B 键始终退出） |
| **B 键长按（3秒）** | **永远是开机 / 关机**（升级中与 SOS 中屏蔽） | 无（彻底移除 `onPlayLongB` 劫持） | ❌ 收玩具长按 B 提前完成<br>❌ 刷牙长按 B 意外触发关机 |
| **A + B 同按（2秒）** | 触发 SOS 紧急呼叫 | 升级中屏蔽 | 无 |
| **键盘 Esc / P** | `Esc` = 立即执行 `goBack()`（与短按 B 完全一致）；`P` = 模拟 B 键 | `paywall` 内按 `Esc` 改为调 `backFromPaywall()` | ❌ `Esc` 与 B 键在 `paywall` 行为不一致 |

---

## 3. 家长端（手机 App）交互与层级规范

### 3.1 三 Tab 主导航与壳层规则（落实 3A / 4A）
- **底部主导航 `.bottom-nav` 改为 3 等分 Tab**：
  1. `home` — **守护**（首页，盾牌勾选图标）
  2. `stories` — **故事**（内容发现与投播，书本/耳机图标；保留 `content-settings`、`listen`、`resources` 等旧路由别名映射到 `stories`）
  3. `mine` — **我的**（儿童档案、VIP 会员、设备与陪伴管控、使用指南与家庭设置；保留 `profile`、`account` 别名映射到 `mine`）
- **底栏显示规则**：
  - 仅在 3 个一级 Tab 根页面显示底栏；
  - 进入 **`messages`（消息）**、**`membership`（会员中心）**、**`mine` 下的二级子页**（指南/日志/客服/关于/家庭设置）以及**任何底部抽屉/弹窗**时，**一律隐藏底栏**。
- **全局唯一通话弹窗上移至 `shell.inc`**：
  - 在 `phone/views/shell.inc` 内新增 `<dialog class="kb-call" id="global-call-dialog">`（使用 `.showModal()` 处于最高 top-layer），承接全 App 呼出与孩子来电。
  - **删除** `guard.inc` 的 `#call-overlay` 与 `messages.inc` 的 `#call-dialog`，统一改为向 `shell.inc` 发送 `{ type: 'phone-start-call' }`。
  - 孩子来电时（`device-call-state: outgoing`）直接弹出 `#global-call-dialog`，**不再强行切回 `home` 页**。
- **移除冗余双壳底栏**：
  - 删除 `shell.inc` 中 `.onboard-tabs`（死代码），`.onboard` 仅用于纯扫码绑定流程（`scan → child → role → profile → ready`）；未绑定态下 3 个主 Tab 均可正常进入。

### 3.2 各页面详细交互规范

#### Tab 1 · 守护（`phone/views/guard.inc` + `guard.js`）
1. **顶部栏统一**：
   - 左侧：`[头像] 宝贝昵称`（**去掉误导性向下箭头 `▾`**）；已绑定点击跳转 Tab 3「我的」并自动打开「儿童档案」编辑抽屉；未绑定点击直接进入扫码绑定流。
   - 右侧：新增常驻 **消息图标按钮**（带未读红点，统计：未读 VIP 提醒数 + 孩子未听语音数 + 活跃 SOS），点击进入全屏二级页 `messages`。
2. **设备守护卡（紧凑化）**：
   - 状态行（在线/离线/未开机 + 电量 + 上次同步时间）+ 位置与可折叠地图 + 双操作按钮：`打给{宝贝}`（触发全局通话）和 `发消息`（进入 `messages` 并聚焦语音输入）。
3. **今天（时间线）**：
   - 保留今日共听、与波波关系、收听/AI问答/习惯完成/位置/点亮声音卡/晚餐话题摘要；
   - 点击收听详情里的「去找故事」跳转 Tab 2 `stories` 并打开搜索抽屉。
4. **声音豆图鉴**：
   - 修复 `.sb-detail-dialog`：打开时通知 `shell.inc` `kidbuddy-immersive: true`，关闭时恢复 `false`，并支持点击遮罩背景关闭。
5. **陪伴时刻**：
   - 保留「刷牙」「收玩具」「埋一个秘密信号」；
   - 将「快速演示 ×10」降级为微弱的右下角演示小标记（或移入外侧演示控制台，默认保留弱化样式避免打断演示）；
   - 当存在孩子秘密信号回信时，状态行右侧展示可点击的 **`去听回信 ›`** 按钮，直达 `messages`。

#### Tab 2 · 故事（原 `content-settings.inc` 重构为纯内容页）
1. **顶部栏**：与 Tab 1 完全一致（左侧 `头像 + 昵称` 跳 Tab 3 档案，右侧 `消息` 图标带未读红点）。
2. **主体内容（剥离全部陪伴设置）**：
   - **搜索栏**：点击打开 `#story-sheet`（`search` 模式）。
   - **智能推荐大卡**：基于今日好奇问题或最近收听推荐专辑，点按钮打开选集投播。
   - **分类筛选胶囊 + 故事库网格**：提供 `全部 / 科普 / 故事 / 名著 / 诗词 / 成长` 切换，展示全量可播专辑（不再写死只显示 3 张）。
   - **晚安故事快捷入口卡**：展示当前晚安计划摘要（如 `每晚 20:30 · 睡美人`），点击跳转 Tab 3「我的」并打开「晚安仪式」抽屉。
3. **搜索 → 选集抽屉二级返回栈**：
   - `#story-sheet` 内部维护 `sheetStack`（例如 `['search']` → 点专辑 push `'episodes'`）；
   - 当 `sheetStack.length > 1` 时，抽屉标题左侧显示 `<` 返回按钮，点击退回搜索结果并**保留之前输入的关键词与滚动位置**；右上角 `×` 仍为直接关闭抽屉。

#### Tab 3 · 我的（升级 `phone/views/account.inc` 为正式中心页）
自上而下分为 **4 个清晰分区**：
1. **儿童档案卡**：
   - 已绑定：展示头像、昵称、性别、年龄段标签（如 `3–6 岁`）+ `编辑 ›` 按钮 → 打开底部抽屉，支持编辑 **昵称、性别、出生日期、4 档年龄段（`0-3 / 3-6 / 6-9 / 9-12`，改生日自动联动推荐分龄，也可手动覆写）**，保存后同步更新 `setupKey` 并下发 `ageGroup` 命令。
   - 未绑定：展示「尚未绑定波波」+ `连接我的波波` 主按钮。
2. **VIP 会员权益卡**：
   - 始终可见！展示当前会员状态（VIP 在期 + 到期日 / VIP 已到期 / VIP 未开通）+ `续费 VIP` / `立即开通` 按钮 → 进入 `membership`（返回时回 `mine`）。
3. **设备与陪伴设置分组**（未绑定时灰态禁用并提示「连接设备后可设置」；均接入现有 `parent-send-command` 与命令回执展示）：
   - **晚安仪式**（P0，从原 Tab 2 迁入）→ 底部抽屉（开关、开始时间、时长上限、有录音睡前专辑、重复星期）+ 下方回执条；
   - **AI 对话**（P0，从原 Tab 2 迁入）→ 行内 Switch + 回执条；
   - **上课禁用**（P1，补齐协议入口）→ 底部抽屉：包含「立即开启上课禁用」开关（发 `focus`）+ 「作息时段自动禁用」开关与工作日时段列表（最多 3 段，发 `focusPlan`，复用 `shared/focus-plan.js`）+ 回执条；
   - **每日使用时长**（P1，补齐协议入口）→ 底部抽屉：显示「今日已用 X 分钟」+ 单选档位（不限 / 30 / 45 / 60 / 90 分钟，发 `dailyLimit`）+ 回执条；
   - **允许设备拍照**（P1，补齐协议入口）→ 行内 Switch（发 `camera`）+ 回执条；
   - **家庭通讯录**（P1，补齐协议入口）→ 底部抽屉：展示当前家庭角色（主联系人不可删）+ 已有成员列表 + 添加/删除成员（上限 8 人，写入 `familyMembersKey`，触发 `parent-bridge.js` 自动同步 `device-family`）；
   - **设备播放偏好**（P1，可选增强）→ 行内或抽屉设置「来电自动接听 (`autoAnswer`)」「投播自动开始播放 (`autoPlay`)」（写入 `devicePreferencesKey`）。
4. **帮助与家庭设置分组**（复用 `onboarding-account.js` 能力）：
   - `使用指南`（同步更新设备端与家长端指南文案为 3 Tab 新结构）
   - `上传日志`
   - `联系客服`（含来电提醒指引）
   - `关于我们`（版本号、隐私政策、用户协议）
   - `清除本地家庭数据`（二次确认弹窗，执行 `account-delete`）
   - **规则**：进入上述任意子页时发送 `kidbuddy-immersive: true` 隐藏底栏；返回 `main` 时发送 `kidbuddy-immersive: false` 恢复底栏。

#### L2 全屏页 · 消息（`phone/views/messages.inc` + `messages.js`）
1. **隐藏底栏**：通过 `shell.inc` 强制隐藏 `.bottom-nav`，顶部 `<` 返回按钮回退来源页（默认 `home`）。
2. **精简降噪**：
   - **删除** `#message-membership`（VIP 状态条已移至 Tab 3「我的」）；
   - **删除** `<details class="chat-history">` 及 `#chat-record-dialog`（AI 聊天记录统一留在 Tab 1「守护 → 今天」）；
   - **删除** 局部 `#call-dialog`（通话改由 `shell.inc` 全局通话弹窗承接）。
3. **顶部置顶系统通知区**（仅存在数据时渲染）：
   - SOS 紧急呼叫通知卡（支持手动点「知道了」收起已结束状态）；
   - 孩子想听的 VIP 专辑提醒卡（点「查看价格与权益」跳 `membership`，返回回 `messages`）。
4. **统一时间轴对话流**：
   - 合并 `voiceThread`（家长普通语音、孩子语音、秘密信号及回信）与 `callLog`（来去电记录）为单一列表，按时间戳 `at` **从旧到新**排列（类似微信对话流，底部为最新消息并自动滚到底部）：
     - `from === 'parent'`：右对齐暖黄/纯白气泡，带发送者身份（如妈妈）与时长；
     - `from === 'child'`：左对齐纯白气泡，带孩子头像、播放态与标签（若为秘密信号回信标 `秘密回信`）；
     - `callLog` 条目：居中浅灰胶囊系统消息（如 `孩子打给你 · 01:24` / `未接来电`）。
5. **底部操作栏**：保留 `按住说话` + `通话`（点通话发 `{ type: 'phone-start-call' }`）。

---

## 4. 跨端状态映射与通信契约

1. **新增 / 调整的 `postMessage` 协议（均在同源 iframe 间流转，不破坏 `shared/protocol.js`）**：
   - `phone-start-call`（子页 `guard` / `messages` → `shell.inc`）：发起对设备呼叫，由 `shell.inc` 弹出 `#global-call-dialog` 并向父级联调页发送 `device-incoming-call`。
   - `open-mine`（子页 `guard` / `stories` → `shell.inc`）：参数 `{ panel?: 'profile' | 'bedtime' | 'focus' | 'limit' | 'family' }`，切至 Tab 3 `mine` 并在加载完成后转发 `mine-open` 打开对应抽屉。
   - `open-stories`（子页 `guard` → `shell.inc`）：参数 `{ panel?: 'search' }`，切至 Tab 2 `stories` 并打开搜索抽屉（保留 `open-resources` 兼容映射）。
   - `update-child-profile`（`mine` → `shell.inc`）：参数 `{ name, gender, birthday }`，替代仅改名的 `update-child-name`，同步写入 `setupKey` 并通知 `parent-bridge.js`。
   - `unread-messages-count`（`shell.inc` 监听 `commerce` + `voice-thread` + `sos` 汇总后广播给 `guard` / `stories`，或各页共享轻模块 `phone/unread-badge.js` 读取 `localStorage` 实时计算）：统一驱动右上角消息红点。
2. **联动外壳 `interaction.html` 与 `shared/interaction.js` 同步调整**：
   - 顶部手机快捷按钮更新为 3 个：`手机守护页 (home)`、`手机故事页 (stories)`、`手机我的页 (mine)`；
   - 切换顶部 `VIP 在期 / VIP 已到期` 场景时，`shared/interaction.js:140` 不再发送已废弃的 `mode: 'world'`，改为保持在 `bobo-stories` 或 `home`（推荐 `'bobo-stories'` 方便直接点播验证锁集）；
   - 在设备端外侧 `演示控制台`（`device/view.inc`）增加一个「打开陪你玩集合（演示）」按钮（发送 `selectMode('games')`），让评审依然能一键测试所有 6 项玩法，同时保持圆屏正常路径干净。

---

## 5. Codex 分阶段修改操作清单（逐文件级指令）

> **给 Codex 的执行说明**：请严格按 **Phase 1 → Phase 5** 的顺序逐步修改，每完成一个 Phase 在浏览器（`python3 dev-server.py`）跑通对应验收项再进入下一个 Phase。**Phase 6（视觉换肤）** 待产品确认视觉方案 A/B/C 后单独执行。

---

### Phase 1 · 设备端导航栈、来源返回与遗留死页清理（P0）

#### Task 1.1：重构导航路由与来源返回规则
- **修改文件**：`device/navigation.js`
- **具体操作**：
  1. 在 `legacyModes` 中保留历史兼容映射（`world -> bobo-stories`、`explore -> bobo-explore`、`family -> bobo-family`、`settings -> bobo-settings`），移除不再使用的 `bobo-english`、`bobo-study`、`mine` 路由目标（可将 `mine` 映射到 `settings-list` 防旧链接报错）。
  2. 修改 `backDestination(params)` 签名，新增 `playOrigin = 'home'`：
     - `if (mode === 'sound-bean') return playOrigin || 'explore-tools';`
     - `if (mode === 'sound-bean-book') return soundOrigin || 'sound-collection';`
     - `if (mode === 'sound-card') return 'sound-collection';`
     - `if (mode === 'sound-collection') return soundOrigin || 'explore-tools';`
     - `if (mode === 'recent' || mode === 'subscriptions') return 'catalog';`（不再回 `mine`）
     - `if (mode.startsWith('play-')) return playOrigin || 'home';`（**核心修复：禁止硬编码 `'games'`**）
     - `if (mode === 'games') return 'home';`
     - 删除 `mode === 'mine'` 分支。

#### Task 1.2：清理设备端死页并重构「找故事」「爱探索」「设置」页面层级
- **修改文件**：`device/device.js`、`device/companion-view.js`、`device/utility-view.js`、`device/voice-view.js`、`device/system-view.js`、`device/view.inc`
- **具体操作**：
  1. **新增状态字段（`device/device.js`）**：
     - 在 `state` 中新增 `playOrigin: 'home'`、`soundCollectionTab: 'cards'`（取值 `'cards' | 'beans'`），移除不再需要的 `recentOrigin`、`english`、`study`（如保留 `studyListKey` 无害可一并清理无用监听）。
     - 在 `selectMode(requestedMode, opts)` 中：
       - 当 `mode.startsWith('play-') || mode === 'sound-bean'` 时，仅在 `origin !== mode` 时更新 `state.playOrigin = origin === 'chat' ? (state.chatOrigin || 'home') : origin`；
       - 当 `mode === 'sound-bean-book'` 时，若 `origin === 'sound-bean'` 记 `state.soundOrigin = 'sound-bean'`，否则记 `'sound-collection'`；
       - 当 `mode === 'sound-collection'` 时，若 `origin === 'bobo-growth'` 记 `state.soundOrigin = 'bobo-growth'`，否则记 `'explore-tools'`。
  2. **移除死页（`device/device.js`）**：
     - 删除 `renderMine()`、`renderEnglish`、`renderStudy`、`renderWorldHome` 的导入与 `renderDisplay()` 分支（若 `renderCategoryIcon` 仍需使用，将其移入 `device/catalog-art.js` 或保留在 `world-home.js` 仅导出该函数）；
     - 将 `device/device.js:518`（`continueUnlocked` fallback）、`device/device.js:1879`（`cast-album` 前置切页）、`startAlbum` 默认 `origin` 从 `'world'` 全部改为 `'bobo-stories'`（投播场景 `origin: 'bobo-stories'`）；
     - 从 `modeLabels`、`updateDeviceShortcuts()` 中删除 `world`、`mine`、`english`、`study`，并把 `recent`、`subscriptions` 的高亮归属改到 `'bobo-stories'`。
  3. **重构 `catalog`（`device/device.js` `renderCatalog()`）**：
     - 保留顶部统一 Header（`<` 返回 `bobo-stories` + 标题「找故事」）；
     - 在列表最顶部固定渲染一行双列快捷胶囊：`<button data-mode="recent">最近收听</button>` 与 `<button data-mode="subscriptions">我的收藏</button>`（无记录时依然展示，点击进空态页）；下方接原有故事分类列表。
  4. **重构 `settings-list`（`device/utility-view.js` `renderDeviceSettings()`）**：
     - 接收 `{ membership, schedule }` 参数，直接渲染 4 项（去掉「我的」中转层）：
       1. `声音与亮度`（`data-action="quick-settings-open"`）
       2. `会员权益`（`data-action="world-membership"`，副文案显示 `有效期至 YYYY-MM-DD` / `VIP 已到期` / `未开通`）
       3. `晚安计划`（`data-action="settings-bedtime-info"`，副文案显示当前计划如 `20:30 · 睡美人` 或 `未开启`，点击 Toast 提示“可在家长 App「我的」中修改晚安仪式”）
       4. `恢复出厂设置`（`data-action="factory-reset"`，保留二次确认逻辑）
  5. **重构 `sound-collection`（`device/companion-view.js`）**：
     - 顶部添加统一返回 Header（标题「声音收集」）与双段式切换栏：`声音卡`（`data-action="sound-tab" data-tab="cards"`）| `声音豆`（`data-mode="sound-bean-book"` 或页内切换展示声音豆图鉴网格）；
     - 从声音卡网格中移除末尾的 `bean-book-link` 瓦片。
  6. **统一主屏分页指示器（`device/device.js:963`）**：
     - 将 `if (isChildPage(screen) && mode !== 'home')` 改为 `if (isChildPage(screen))`，并在 `device/home-carousel.css` 调整 `home` 下 `.child-page-pagination` 的位置（贴近底部安全区 `top: 89%`）与柔和透明度，不与 `.bond-entry` 重叠。
  7. **统一「拍照识图」命名与退出（`device/voice-view.js`、`device/system-view.js`、`device/system-controller.js`）**：
     - `device/voice-view.js:20` 将按钮文案「看一看」改为「拍照识图」；
     - `device/system-view.js:102` 将 `camera-result` 第二个按钮从 `button('camera-home', '回到首页', 'system-secondary')` 改为 `button('camera-exit', '返回', 'system-secondary')`，在 `system-controller.js` 绑定 `'camera-exit': () => exitCamera()`（回到 `state.camera.origin`）。
  8. **演示控制台补充玩法集合入口（`device/view.inc` + `device/system-controller.js`）**：
     - 在 `device/view.inc` 的 `.demo-actions` 中增加 `<button type="button" data-action="demo-games">陪你玩合集</button>`，在 `device/device.js` 或 `system-controller.js` 处理为 `selectMode('games')`。

#### Task 1.3：统一所有二级页屏内返回按钮 & 修复列表页右滑返回手势
- **修改文件**：`device/device.js`、`device/utility.css`、`device/companion-view.js`、`device/voice-view.js`、`device/system-view.js`、`device/children-library.css`、`device/voice-player.css`
- **具体操作**：
  1. 提取公共模板函数 `renderScreenHeader(title, { backAction = 'device-back', backLabel = '返回', rightHtml = '' })` 渲染标准 `.utility-header`。
  2. 为缺失返回按钮的所有二级及以下页面补齐左上角返回按钮：
     - `albums`、`recent`、`subscriptions`（`renderChildrenLibrary`）
     - `album`、`story`（`renderPlayer`）及 `queue`（`renderQueue`）
     - `chat`（`renderVoiceView`）
     - `sound-collection`、`sound-card`（`companion-view.js`）
     - `camera`（`renderCamera`）
     - `play-blow`、`play-weather`、`play-habit`、`play-secret`、`play-theatre`、`play-props`、`games`
  3. **调整 CSS 安全区**：确保 `.personal-scroll`、`.queue-content`、`.sound-grid`、`.player-surface .screen-title` 在顶部避让 `.utility-header`（`top >= 26cqw`），避免返回按钮与标题或列表第一行重叠。
  4. **修复右滑返回手势（`device/device.js:1506-1558`）**：
     - 合并非一级页的 `edgeSwipe` 与 `queueDrag`：当 `pointerdown` 在左缘 `clientX <= rect.left + rect.width * 0.22` 且非 `input` 时记录起点（允许起手在 `.queue-scroll` 或 `button` 上）；
     - `pointermove` 超过 8px 时锁定 `axis`（`|dx| > |dy| * 1.2` 锁 `'horizontal'`，否则锁 `'vertical'`）；
     - 若 `'horizontal'` 且 `pointerup` 时 `dx >= 35 && dx > Math.abs(dy) * 1.5`，执行 `goBack(mode)` 并置 `suppressCatalogClick = true`；若 `'vertical'` 且为鼠标拖拽则滚动 `.queue-scroll`。

---

### Phase 2 · 设备端物理按键铁律与 6 级浮层仲裁（P0/P1）

#### Task 2.1：严格落地 A/B 物理按键铁律（6A）
- **修改文件**：`device/device.js`、`device/system-controller.js`、`device/play-family.js`、`device/play-theatre.js`、`device/sound-bean.js`、`device/play-room.js`
- **具体操作**：
  1. **移除长按 B 键的玩法劫持**：
     - 删除 `device/device.js:1372` 的 `onPlayLongB` 参数及 `device/system-controller.js:428` 的 `onPlayLongB?.()` 分支；长按 B 键 3 秒全局统一为开关机。
     - 删除 `device/play-family.js:287-291` 的 `phaseName === 'long'` 分支。
  2. **修复 `play-habit`（`device/play-family.js`）**：
     - 选择项目页（`!habit`）：短按 B 键返回 `false`（交由系统 `goBack()` 退回 `playOrigin`），**删除** `key === 'A' ? 'brush' : 'tidy'` 中把 B 映射为收玩具的逻辑；短按 A 启动默认项（`brush`），两项均可点击触控启动。
     - 倒计时进行中（`habit && !habit.done`）：短按 B 维持「暂停/继续」；页面底部增加 `退出` 按钮（`data-action="familyplay-exit"`，确认退出并调用 `goBack()`，播报“没关系，我们下次再挑战”），收玩具保留 `收好啦` 按钮提前完成。
     - 完成页（`habit.done`）：按钮文案改为「完成返回」（`data-action="familyplay-back"`），调用全局 `goBack()` 而非 `navigate('games')`；短按 A/B 均调用 `goBack()`。
  3. **修复 `play-secret`（`device/play-family.js`）**：
     - 所有 `navigate('games')`（`id === 'back'`、`key === 'B'`、`phase === 'sent'`）全部改为调用外部传入的 `goBack()`（按 `playOrigin` 返回）；按钮文案「回到陪你玩」改为「返回」。
  4. **修复 `play-theatre` 与 `play-props`（`device/play-theatre.js`）**：
     - 依赖注入接收 `goBack`（来自 `device.js`），将 `back()` 中的 `navigate('games')` 改为 `goBack()`，按钮文案「返回玩法」改为「返回」。
     - `play-props` 选角页（`!role`）：删除按 B 切换角色的逻辑；提示文案改为「点选角色 · A 选中 · B 返回」；短按 B 直接 `goBack()`。
     - `play-props` 道具页（`role` 已选）：删除双击 B 回首页逻辑；提示文案改为「A 触发效果 · 点击右侧发调度 · B 换道具」；短按 B 固定返回选角页 `showProps()`；页面右侧按钮保留点击触发 `dispatch()`。
     - `play-theatre` 分支选择页（`stage === 'choose'`）：路线按钮去掉 `B` 键徽章（改用两张清晰触控大卡片，左卡支持 A 键快捷确认，两卡均支持直接点击）；短按 B 始终调用 `back()` 退出剧场。
  5. **修复 `sound-bean`（`device/sound-bean.js`）**：
     - 在 `capture` 与 `reward` 视图右上角增加图鉴按钮 `data-mode="sound-bean-book"`（标 `📖`）。
     - 修改 `goBack()`：
       - `sound-bean-book`：`bookStory` → 退回 `card` 详情；`card` → 退回图鉴网格；网格 → 调用外部 `onBack()`（按 `soundOrigin` 回 `sound-bean` 或 `sound-collection`）。
       - `sound-bean`：若 `round.model?.phase === 'story'`，停止音频并恢复 `round.model.phase = 'reward'` 后 `render()`；否则调用外部 `onBack()`（按 `playOrigin` 回 `explore-tools` 或 `home`）。

#### Task 2.2：建立 6 级浮层仲裁与防打断规则
- **修改文件**：`device/device.js`、`device/system-controller.js`、`device/companion-moments.js`、`device/play-family.js`
- **具体操作**：
  1. **禁止在 `paywall` 上下拉快捷设置**：
     - `device/system-controller.js:556`（`quick-settings-open`）与 `device/system-controller.js:682`（顶部下拉手势 `pointerdown`）都增加 `&& !state.paywall` 拦截。
  2. **统一 `paywall` 的 `Escape` 与物理 B 键行为**：
     - `device/device.js:1802-1808` 将 `dismissPaywall()` 改为 `backFromPaywall()`。
  3. **修正 `companion.ceremony` 渲染层级**：
     - `device/device.js:969-974` 将 `companion.active` 的渲染判定移至 `overlay` **之前**（且 `companion.active` 只有在 `!state.overlay && !state.paywall` 时才叠加），保证 L6/L5/L4/L3 系统浮层（如来电、SOS、快捷设置、付费二维码）永远高于庆祝动效。
  4. **秘密信号防打断保护（`device/play-family.js:343-347`）**：
     - 定义 `const canAutoOpenSecret = () => state.mode === 'home' || String(state.mode).startsWith('bobo-');`；
     - 当定时盲盒到达 `dueAt` 且当前不满足 `canAutoOpenSecret()` 时，**不要调用 `navigate('play-secret')`**，改为仅将该盲盒状态置为 `'waiting'`（写入 `saveSignal`），调用一次轻提示 Toast「收到来自家人的秘密信号，回首页拆开吧」，并在 `home` 显示 `✉️` 小信封。

---

### Phase 3 · 家长端 3 Tab 重构与全局通话上移（P0）

#### Task 3.1：重构家长端壳层、3 Tab 导航与全局通话浮层
- **修改文件**：`phone/views/shell.inc`、`dev-server.py`、`shared/interaction.js`、`interaction.html`
- **具体操作**：
  1. **`dev-server.py`**：在 `FRAME_VIEWS` 中新增 `'stories': 'phone/views/content-settings.inc'`、`'mine': 'phone/views/account.inc'`（同时保留 `'content-settings'` 与 `'account'` 键做向后兼容）。
  2. **`phone/views/shell.inc`**：
     - 将 `.bottom-nav` 网格改为 `grid-template-columns: repeat(3, minmax(0, 1fr))`，3 个按钮分别为：
       - `data-nav="home"`（守护）
       - `data-nav="stories"`（故事）
       - `data-nav="mine"`（我的）
     - 5 个 `screen-panel` 规范命名：`screen-home`（`?frame=guard`）、`screen-stories`（`?frame=stories`）、`screen-mine`（`?frame=mine`）、`screen-messages`（`?frame=messages`）、`screen-membership`（`?frame=membership`）。
     - 更新 `aliases`：`content-settings / listen / resources / children / featured / manage -> stories`、`account / profile -> mine`、`play -> home`。
     - **底栏隐藏规则（关键）**：`document.querySelector('.bottom-nav').hidden = ['membership', 'messages'].includes(screen);`；当 `['home', 'stories', 'mine'].includes(active)` 收到 `kidbuddy-immersive` 消息时动态隐藏/显示 `.bottom-nav`。
     - **删除死代码 `.onboard-tabs`**（`shell.inc:236-245`）及相关 `onboarding.js` 中的 `bindTab` / `accountTab` 绑定；修正 `onboarding.js:243` 返回扫码页时同步清理 `progress`。
     - **新增全局通话弹窗 `<dialog class="kb-call" id="global-call-dialog">`**（把 `guard.inc:82-90` + `phone/parent-device.js` 的逻辑整合进 `phone/global-call.js` 并由 `shell.inc` 引入）：
       - 监听子 iframe 发来的 `phone-start-call`，检查已绑定且设备在线后 `showModal()` 并向父级发送 `device-incoming-call`；
       - 监听父级转发来的 `device-call-state`：`outgoing`（孩子呼出）时直接 `showModal()` 显示接听/挂断，**删除** `shell.inc:406` 的 `switchScreen("home")` 强制跳页代码！
     - **跨 Tab 深链消息路由**：
       - `open-stories` / `open-resources` → 切至 `stories`，投递 `{ type: 'stories-open', panel: message.panel || 'search' }`；
       - `open-mine` / `open-manage` → 切至 `mine`，投递 `{ type: 'mine-open', panel: message.panel || 'profile' }`；
       - `update-child-profile` → 更新 `onboarding` 中的完整宝贝档案（`name / gender / birthday`），替代仅改名的 `update-child-name`。
  3. **`interaction.html` & `shared/interaction.js`**：
     - 顶部快捷按钮改为 3 个：`data-phone-screen="home"`（手机守护页）、`data-phone-screen="stories"`（手机故事页）、`data-phone-screen="mine"`（手机我的页）。
     - `shared/interaction.js:140` 将 `mode: 'world'` 改为 `mode: 'bobo-stories'`。

#### Task 3.2：升级 Tab 1「守护」页
- **修改文件**：`phone/views/guard.inc`、`phone/guard.js`、`phone/sound-bean.js`、`phone/family-play.js`、`phone/unread-badge.js`（新建）
- **具体操作**：
  1. 新建轻量共享模块 `phone/unread-badge.js`：汇总 `commerce` 未读提醒数 + `voice-thread` 中 `from === 'child' && !played` 数量，供 `guard.js` 与 `stories` 顶部栏共用。
  2. **`guard.inc` & `guard.js`**：
     - 移除页面底部的 `#call-overlay` 与 `<script src="./phone/parent-device.js">`，点击 `[data-parent-action="call"]` 改为 `post('phone-start-call')`；
     - 顶部 `.guard-head`：左侧宝贝按钮去掉向下箭头 `▾`，点击时：已绑定发 `post('open-mine', { panel: 'profile' })`，未绑定发 `post('open-setup')`；右侧新增消息入口按钮（`<button data-guard-action="messages" aria-label="消息">` + 动态未读角标 `.badge`）；
     - 设备卡右侧按钮文案由「发语音」改为「消息」（仍带 `action: 'voice'` 进入后提示可语音）；
     - 修复 `phone/sound-bean.js`：`.sb-detail-dialog` 调用 `showModal()` 时发送 `window.parent.postMessage({ type: 'kidbuddy-immersive', on: true }, location.origin)`，关闭时发送 `on: false`，并支持点击遮罩关闭。
  3. **`phone/family-play.js` & `guard.inc`**：
     - 当 `latest?.reply` 存在时，在 `#family-update` 中渲染可点击按钮「去听回信 ›」（发送 `post('open-messages')`）；
     - 弱化「快速演示 ×10」标签样式为浅色演示脚注。

#### Task 3.3：重构 Tab 2「故事」页（剥离设置 + 搜索选集返回栈）
- **修改文件**：`phone/views/content-settings.inc`、`phone/content-settings.js`、`phone/content-settings.css`
- **具体操作**：
  1. 顶部栏与 Tab 1 对齐：左侧 `头像 + 昵称`（去下拉箭头，点击发 `open-mine` `{ panel: 'profile' }`，未绑定发 `open-setup`），右侧增加「消息」图标按钮（含未读红点）。
  2. **移除 `.sb-prefs`（陪伴设置整块迁入 Tab 3「我的」）**；页面底部改为一张轻量的「晚安仪式 · 睡前听单」状态卡，点击发 `post('open-mine', { panel: 'bedtime' })`。
  3. **扩展「更多故事」为分类可筛选专辑库**：
     - 在「更多故事」上方增加横向分类胶囊（`全部` + `worldCollections` 各分类标题），默认渲染该分类下所有专辑封面，不再写死 3 个 ID。
  4. **实现 `#settings-sheet` 二级返回栈**：
     - 在 `<dialog id="settings-sheet">` 的 `<header>` 左侧新增 `<button class="sheet-back" type="button" hidden aria-label="返回搜索">‹</button>`；
     - 维护 `let sheetStack = []` 与 `let lastSearchQuery = ''`；
     - 从 `search` 点进某专辑 `selectAlbum(id, { fromSearch: true })` 时压入 `'episodes'` 并显示 `.sheet-back`；点击 `.sheet-back` 弹栈恢复 `search` 视图及 `lastSearchQuery` 与滚动位置；点 `×` 或遮罩直接清空栈并关闭抽屉。
  5. 监听 `stories-open`（同时兼容旧 `content-open`）：`panel === 'search' || panel === 'cast'` 时自动打开搜索抽屉。

#### Task 3.4：重构 L2 全屏「消息」页（统一时间轴对话流）
- **修改文件**：`phone/views/messages.inc`、`phone/messages.js`
- **具体操作**：
  1. **删除冗余区块**：
     - 移除 `#message-membership`（VIP 状态横条）；
     - 移除 `<details class="chat-history">` 与 `#chat-record-dialog`；
     - 移除 `#call-dialog` 及相关倒计时/通话状态代码，点击 `#start-call` 改为 `parentMessage({ type: 'phone-start-call' })`。
  2. **合并时间轴渲染函数 `renderTimeline()`**：
     - 读取 `readVoiceThread().messages` 与 `readCallLog()`，统一归一化为 `{ kind: 'voice' | 'call', at, ... }` 并按 `at` **升序**排序；
     - 在单一 `#conversation-stream` 容器内按时间顺序渲染：
       - `kind === 'voice' && from === 'parent'`：右对齐家长语音气泡（带发送者与时间分组戳）；
       - `kind === 'voice' && from === 'child'`：左对齐孩子语音气泡（播放时自动调用 `markVoicePlayed(id)` 清除未读红点！若 `clipId` 来自秘密信号回信，附加小标签「秘密回信」）；
       - `kind === 'call'`：居中浅灰系统状态条（显示方向、时长或未接）。
     - 渲染完成后将 `#conversation` 滚动到底部（最新消息处）。
  3. 保留顶部置顶区：SOS 卡片（在 `phase === 'result' || phase === 'canceled'` 时增加「知道了」关闭按钮）+ 孩子想听 VIP 内容提醒卡片。

---

### Phase 4 · Tab 3「我的」完整落地与管控协议补齐（P0 + P1）

#### Task 4.1：升级 `phone/views/account.inc` 为正式 Tab 3「我的」
- **修改文件**：`phone/views/account.inc`、`phone/mine.js`（新建，整合原 `onboarding-account.js` 帮助子页）、`phone/mine.css`（新建或重构 `phone/my-account.css`）、`phone/onboarding.js`、`phone/parent-bridge.js`
- **具体操作**：
  1. **页面结构（`phone/views/account.inc`）**：
     - 统一顶部状态栏（实时上海时钟，不再硬编码 `9:41`）与「我的」页头；
     - **区块 1 · 儿童档案卡**：头像、昵称、性别图标、年龄段徽章 + 「编辑」按钮（未绑定时显示「连接我的波波」CTA）；
     - **区块 2 · VIP 会员权益卡**：订阅 `createCommerceStore`，展示 VIP 在期到期日 / 已到期 / 未开通 + 主按钮（发送 `post('open-purchase', { albumId: 'membership' })`）；
     - **区块 3 · 设备与陪伴设置分组**（每项下方预留 `#<cmd>-receipt` 命令回执容器，复用 `displayReceipt()` 逻辑）：
       - `晚安仪式`（P0）→ 底部抽屉（从原 `content-settings.js` 迁移完整表单与校验逻辑，发 `schedule`）
       - `AI 对话`（P0）→ 行内 Switch（发 `ai`）
       - `上课禁用`（P1）→ 底部抽屉：顶部「立即开启上课禁用」Switch（发 `focus`）+ 「作息自动禁用」开关与时段编辑（增删最多 3 条时段 + 星期选择，调用 `shared/focus-plan.js` 校验并发送 `focusPlan`）
       - `每日使用时长`（P1）→ 底部抽屉：显示 `今日已用 {usedTodayMinutes} 分钟` + 档位单选（`null` 不限 / `30` / `45` / `60` / `90` 分钟，发 `dailyLimit`）
       - `允许设备拍照`（P1）→ 行内 Switch（发 `camera`）
       - `家庭通讯录`（P1）→ 底部抽屉：展示主家长角色 + 家庭成员列表，支持输入名称添加（最多 8 人，去重校验）与删除，写入 `familyMembersKey` 并触发 `storage` / `parent-bridge.js` 自动下发 `device-family`
       - `设备偏好`（P1，可选折叠/抽屉）：来电自动接听 (`autoAnswer`)、投播自动播放 (`autoPlay`)，读写 `devicePreferencesKey`
     - **区块 4 · 帮助与家庭设置分组**：调用 `mountAccountSubpages()`（从 `onboarding-account.js` 复用二级页栈：使用指南、上传日志、联系客服、关于我们、清除本地家庭数据），进入子页时发送 `kidbuddy-immersive: true`，返回主屏时发送 `kidbuddy-immersive: false`。
  2. **儿童档案完整同步（`phone/onboarding.js` & `phone/parent-bridge.js`）**：
     - 在 `onboarding.js` 中把 `renameChild(name)` 升级为 `updateChildProfile({ name, gender, birthday })`；
     - 在 `mine.js` 儿童档案抽屉中提供：昵称、性别（男/女）、出生日期、分龄（`0-3 / 3-6 / 6-9 / 9-12` 全部 4 档）；修改生日时自动推荐对应分龄，保存时同时更新 `setupKey` 并下发 `ageGroup` 命令。
  3. **监听 `mine-open` 消息**：支持外部深链自动打开 `profile` / `bedtime` / `focus` / `limit` / `family` 对应抽屉。
  4. **更新使用指南文案（`phone/onboarding-account.js`）**：
     - 同步更新 `guideGroups.device` 与 `guideGroups.app` 中的路径描述（例如「找故事」下直接有最近收听与我的收藏、「设置」直接看会员、家长端拆分为「守护 / 故事 / 我的」3 个底部标签等）。

---

### Phase 5 · 跨端体验收尾、演示同步与文档更新（P1/P2）

#### Task 5.1：更新 `README.md` 与 `shared/demo-stage.js`
- **修改文件**：`README.md`、`shared/demo-stage.js`、`shared/demo-reset.js`
- **具体操作**：
  1. 在 `shared/demo-stage.js` 中确保「一键布景」写入的示例数据覆盖新架构（含示例家庭成员 `['爸爸', '奶奶']`、一条示例家长/孩子语音以便消息流即刻可看、默认晚安计划与未开启的作息计划）。
  2. 确认 `shared/demo-reset.js` 的 `clearAccountData()` / `clearDemoData()` 清理全部设置键（含 `parentFocusKey`、`deviceFocusKey`、`familyMembersKey`、`devicePreferencesKey`）。
  3. 更新 `README.md` 中的双端导航说明、按键表与常用联动走查步骤，消除与代码不一致的旧描述（如“刷牙长按 B 退出”、“家长端两底栏”等）。

---

## 6. 视觉美化升级方案（待选定后执行 Phase 6）

在完成交互层级改造（Phase 1~5）的基础上，针对当前原型中**家长端多页色彩/卡片风格割裂**（`guard.css` 暖黄鼠尾草 vs `family-play.css` 淡紫 vs `messages.inc` 蓝绿渐变 vs `my-account.css` 灰白）和**圆屏子页视觉不统一**（冷钢蓝播放器、荧光绿分页点、无统一返回顶栏），准备了 **3 套可选视觉方案**（概念图保存在 `docs/visual-options/`）：

| 方案 | 视觉关键词 | 家长端风格要点 | 设备圆屏风格要点 | 参考概念图 |
| :--- | :--- | :--- | :--- | :--- |
| **方案 A · 暖阳绘本** | 轻奶油纸质感、柔和鹅黄、鼠尾草绿 | 取消厚重纯黄通栏，改用 `#FAF7F0` 羊皮纸白底 + 柔和微阴影白卡 + 鹅黄 `#FFE14D` 锚点 + 鼠尾草绿 `#3E7C59` 安全感状态 | 深暖黑 OLED `#0B0D12` + 琥珀暖黄 `#FFD84D` + 微磨砂玻璃按钮 + 柔和暖黄分页胶囊点 | [`option-a-warm-storybook.jpg`](./visual-options/option-a-warm-storybook.jpg) |
| **方案 B · 积木果冻** | Bento 模块积木、马卡龙轻色块、微立体触感 | 24px 大圆角彩色轻底积木卡（薄荷设备卡、柔黄故事卡、暖杏陪伴卡），带微立体按压投影的软硬联动按钮 | 深午夜蓝紫微光 OLED `#121629` + 频道氛围微光 + 大面积高辨识糖果圆角瓦片 | [`option-b-playful-bento.jpg`](./visual-options/option-b-playful-bento.jpg) |
| **方案 C · 极简晴空** | 苹果生态克制感、纯白雾灰、高对比清晰排版 | `#F5F6F8` 极简雾灰底 + 无边框纯白卡片 + 高对比炭黑 `#181A1B` 与点睛黄 `#FFDC25`，长列表与多管控设置最通透 | 纯黑 OLED `#000000` + WatchOS 式贴边细弧进度条 + 极简高对比单点聚焦 | [`option-c-minimalist-clarity.jpg`](./visual-options/option-c-minimalist-clarity.jpg) |

### 6.1 三套方案 CSS Design Tokens 预置参考（供 Phase 6 选用）

```css
/* ===== 方案 A · 暖阳绘本（Warm Storybook） ===== */
:root[data-theme="storybook"] {
  --app-bg: #faf7f0;
  --app-surface: #ffffff;
  --app-surface-soft: #f5efe2;
  --app-ink: #292a24;
  --app-muted: #7d8074;
  --app-accent: #ffe14d;
  --app-positive: #3e7c59;
  --app-radius-card: 20px;
  --app-shadow-card: 0 6px 22px rgba(45, 38, 22, 0.05);
  --oled-bg: #0b0d12;
  --oled-surface: rgba(255, 255, 255, 0.08);
  --oled-accent: #ffd84d;
}

/* ===== 方案 B · 积木果冻（Playful Bento） ===== */
:root[data-theme="bento"] {
  --app-bg: #fbf9f5;
  --app-surface: #ffffff;
  --app-tint-device: #e2f5ea;
  --app-tint-story: #fff3b8;
  --app-tint-family: #fde9dc;
  --app-tint-msg: #e0effd;
  --app-ink: #242623;
  --app-muted: #767a72;
  --app-accent: #ffdc25;
  --app-radius-card: 24px;
  --app-shadow-tactile: 0 4px 0 rgba(36, 38, 35, 0.08), 0 10px 24px rgba(36, 38, 35, 0.06);
  --oled-bg: radial-gradient(circle at 50% 42%, #1d2442, #0d101f 74%);
  --oled-accent: #ffdf22;
}

/* ===== 方案 C · 极简晴空（Minimalist Clarity） ===== */
:root[data-theme="clarity"] {
  --app-bg: #f5f6f8;
  --app-surface: #ffffff;
  --app-surface-soft: #eef0f3;
  --app-ink: #181a1b;
  --app-muted: #6e737b;
  --app-accent: #ffdc25;
  --app-positive: #2f8f5b;
  --app-radius-card: 18px;
  --app-shadow-card: 0 2px 12px rgba(15, 20, 28, 0.04);
  --oled-bg: #000000;
  --oled-surface: #18191c;
  --oled-accent: #ffdc25;
}
```

> **Codex 执行 Phase 6 的触发方式**：待产品选定方案 A / B / C（或混搭组合，如「家长端 A + 圆屏 C」）后，在 `shared/kidbuddy.css` 与 `device/device.css` 中抽出统一 CSS Design Tokens，并统一替换 `guard.css`、`content-settings.css`、`messages.inc`、`mine.css`、`family-play.css`、`sound-bean.css` 及圆屏各子页 CSS 中的硬编码色值（消除 `#d7ff00`、`#304c7a`、`#f5edf2`、`#f3f8ff` 等杂色）。

---

## 7. 全量走查与回归验收清单

Codex 完成 Phase 1~5 后，必须逐条验证以下场景全部通过：

### 设备端验收
- [ ] **主屏可发现性**：解锁后 `home` 底部可见柔和 5 点分页指示器，左右滑 5 个一级页流畅无错位。
- [ ] **玩法来源栈**：从 `home` 进天气/蒲公英/秘密信号、从 `chat` 说「我不开心/我要刷牙/我要当消防员/听恐龙岛大冒险」、从 `explore-tools` 进「彩虹调音瓶子」，点返回或短按 B **全部回到对应来源页，不掉进 `games`**。
- [ ] **调音瓶逐级返回**：`爱探索 → 彩虹调音瓶子 → 合成开奖 → 听故事` 按 B 退回开奖页，再按 B 退回 `爱探索`；从调音瓶点右上角图鉴进 `声音豆图鉴`，按 B 回到调音瓶。
- [ ] **物理 B 键铁律**：习惯选择页短按 B 返回来源页；刷牙/收玩具倒计时中短按 B 暂停/继续，点屏内按钮退出/提前完成，长按 B 3 秒统一关机不冲突；职业道具与分支剧场短按 B 均正常逐级退出。
- [ ] **找故事与设置精简**：`找故事` 内置顶可见「最近收听」「我的收藏」；`设置` 内无「我的」中转层，直接可见「声音与亮度 / 会员权益 / 晚安计划 / 恢复出厂设置」。
- [ ] **屏内返回与右滑手势**：所有二级及以上页面均有左上角 `<` 返回按钮；在 `albums / recent / queue / sound-collection` 等长列表页，左缘右滑可触发返回，上下滑滚动不受干扰。
- [ ] **浮层仲裁**：VIP 二维码弹窗弹出时无法下拉快捷设置，按 `Esc` 与按 B 行为一致；孩子在听故事时收到定时秘密信号不会强行切页打断，仅弹提示并在主屏留 `✉️`。

### 家长端 & 跨端联动验收
- [ ] **3 Tab 导航完整性**：未绑定与已绑定状态下均可自由切换 `守护 / 故事 / 我的`；绑定后仍可随时访问使用指南、关于我们、上传日志与清除本地家庭数据。
- [ ] **二级页沉浸态**：进入 `消息`、`会员中心`、`我的 → 使用指南/关于我们` 以及任意底部抽屉/弹窗（含声音豆详情弹窗）时，底部 3 Tab 栏均正确隐藏，关闭后恢复。
- [ ] **统一消息对话流**：`消息` 页内不再出现 VIP 顶条与重复 AI 聊天记录；家长语音、孩子语音、秘密信号回信、通话记录按时间顺序呈现在同一对话流中，收听孩子语音后红点清零。
- [ ] **全局通话无打断**：在 `守护` 或 `消息` 点通话均弹出壳层统一通话弹窗；设备主动呼叫家长时，即使家长正在 `故事` 或 `我的` 页也可直接接听，不会强行跳回 `守护` 页，也不会被已开抽屉遮挡。
- [ ] **搜索 → 选集返回**：在 `故事` 页搜索关键词 → 点专辑进入选集投播 → 点抽屉左上角 `<` 返回搜索结果且关键词保留。
- [ ] **管控协议闭环**：在 `我的` 中修改晚安仪式、AI 开关、上课禁用/作息时段、每日时长上限、允许拍照、家庭通讯录成员、儿童档案（昵称+性别+生日+4档分龄），均实时同步至设备端并展示回执（断网保存→联网补发回执正常）。
- [ ] **一键布景与重置**：点击顶部「一键布景」「重置演示数据」「模拟设备未绑定」「VIP 在期/已到期」及打开 `?play=1` 均无报错且控制台无未登记消息告警。
