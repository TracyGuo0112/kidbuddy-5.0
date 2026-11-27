# KidBuddy OS 5.0 Demo 升级改造规范 & Codex 详细修改 Spec

> **文档来源**：基于飞书产品设计文档 [《KidBuddy OS 产品设计文档（双端全景与迭代规划）》](https://e4hvcfxva2.feishu.cn/docx/SCfyduZ3XoFe6FxDvSecCNB4nkg)（Rev 29）与当前 `kidbuddy-5.0` 仓库真实代码基线（已完成交互层级重构 Phase 1–5，commit `bf2e9a6`）逐模块比对编写。  
> **文档用途**：作为 **Codex 直接可执行的分阶段修改操作规范（Engineering Spec）**，覆盖所有涉及的新增/修改文件、数据结构、协议契约、边界约束与回归验收项。  
> **技术栈约束**：原生 ES Module + HTML/CSS + Python `dev-server.py`（无打包/构建步骤、不引入 npm 依赖）。

---

## 0. 全局铁律与范围边界（Codex 必读）

### 0.1 必须严格遵守的 6 条硬约束
1. **视觉基调保持不变**：飞书文档明确要求「家长端视觉风格沿用当前 Demo 基调」，**严禁整站换肤或重绘现有配色体系**。所有新增卡片、Tab、抽屉、标签必须复用现有 CSS 变量与组件视觉语言（如 `.sb-parent`、`.mine-control`、`.utility-row`、`.pm-panel`、`.island-stage`）。
2. **圆屏 5 频道上限锁死**：`device/bobo-carousel.js` 的一级横向轮播频道永远锁定为 `home` ↔ `bobo-stories` ↔ `bobo-explore` ↔ `bobo-family` ↔ `bobo-settings`，**严禁新增第 6 个一级频道**。
3. **A/B 双物理键铁律与 6 级浮层仲裁不可破坏**：
   - **B 键短按 / `Escape`**：永远关闭顶层浮层或逐级返回（全局唯一业务特例：`play-habit` 倒计时进行中暂停/继续）。
   - **B 键长按 3 秒**：永远开关机（仅 OTA 升级中与 SOS 中屏蔽）。
   - **A 键短按 / 长按 ≥350ms**：AI 倾听/快门/接挂电话/主确认；长按说话或打断（仅 `play-blow` 模拟吹气、`play-props` 小医生听心跳两处长按特例）。
   - **A + B 同按 2 秒**：SOS 紧急呼叫。
   - **6 级浮层优先级（L6 → L1）** 严禁低级覆盖高级。
4. **数据归一原则**：L4 所有行为（听故事、晚安仪式、AI 对话、调音瓶合成、习惯挑战、拍照识图、吹气与种子旅行、互动剧场、听后闯关）一律回流 **L3 统一成长账本与图鉴**，禁止各玩法维护孤立计数。
5. **命名与兼容约定**：
   - 仓库存量 UI 角色名沿用「**波波**」（避免无意义大面积改字破坏既有测试与熟悉度），新增体系与入口严格使用产品文档规范命名：**探索图鉴**、**互动剧场**、**互动乐园**、**种子旅行**、**能量豆**、**主动陪伴**、**隐私与拍照权限**、**内容白名单**、**今日轨迹**。
   - 保持 `interaction.html` 双端联动、`?stage=1` 一键布景、`?play=1` 陪你玩合集演示、以及现有键盘无障碍操作（`Esc`、`P`、`Space`/`Enter`、`ArrowLeft`/`ArrowRight`）完全可用。
6. **严禁越界实现（Out-of-Scope 明确边界）**：
   - **不做**：外部云端 LLM API 对接、真实 4G VoLTE/GPS/支付、喜马拉雅原生 App 工程拆分；所有升级体验均在浏览器本地高保真闭环（相机/麦克风沿用浏览器真实 Web API + 无权限降级模式）。
   - **不做（文档 8.3 二期规划）**：体感摇晃钓鱼/计步/跳绳、安全围栏推送、微信小程序通话、喜马 App 装扮秀与实物周边兑换、跨周成长周报。仅在「互动乐园」和「探索图鉴 → 冒险与 IP 旅行」预留扩展结构与极简预告说明。

### 0.2 两波交付结构（建议 Codex 严格按序执行）
- **Wave 1（Phase 1 – Phase 3，必做止血收口）**：100% 落地飞书文档 **8.1 当前 5.0 Demo 必修与收口清单**（全部 5 项）。
- **Wave 2（Phase 4 – Phase 7，首版 P0 体验闭环）**：落地飞书文档 **8.2 首版正式落地范围（P0）** 中可在 Demo 完整交互验证的 6 大核心体验（种子旅行 + 朋友来做客、能量豆喂养与装扮、真相机识图闭环、语音直切英语陪练、边听边问引导与听后轻闯关、今日轨迹与内容白名单）。

---

## 1. 现状代码 vs 飞书文档 Gap 总览

| 序号 | 飞书文档条款 | 当前 Demo 实际代码现状 | 目标改造方案 | 所属阶段 |
| :--- | :--- | :--- | :--- | :---: |
| 1 | **8.1 演示数据修正** | `device/world-library.js:43`《动物的100个秘密》`freeUntil: '2026-10-31T23:59:59+08:00'` 已过期，退化为普通 VIP | 改为动态未来日期（默认距当前 +90 天），并让设备与家长端清晰展示「限免」标签 | Phase 1 |
| 2 | **5.3 & 8.1 互动剧场按键与旁白对齐** | `device/play-theatre-story.js:4,9,14` 文案及 `assets/play-theatre/{shore,cave,bridge,remind}.m4a` 仍念“按 B 键过木桥/敲水晶/举高羽毛”，与 B 键退出铁律冲突；选择卡左项仍带 `A` 徽章 | 修正剧场 3 章旁白与催促文案去掉按键引导，分支章节改走统一 TTS 播报避免播旧 `.m4a`；选路改为纯屏内双卡片点选，B 键恒退出 | Phase 1 |
| 3 | **5.2 & 8.1 玩法入口补齐** | `catalog` 无互动剧场入口；`explore-tools` 仅 3 项，无「互动乐园」；`play-blow` / `play-props` / `play-theatre` 无正常图形入口；无「宇航员」语音口令；家长端「故事」未露出互动剧场 | `找故事 → 互动剧场` + 家长端「故事」可搜可投播（免费）；`爱探索` 升级为 4 项（拍照识图 / 彩虹调音瓶子 / 探索图鉴 / 互动乐园）；`互动乐园` 收口种子旅行(吹气)与职业道具；补齐宇航员等全口令 | Phase 1 |
| 4 | **4.1 & 8.1 统一成长账本与探索图鉴** | 存在 4 套割裂体系：亲密度（只接听/聊/声卡/晚安）、声音卡（家长端无图鉴）、声音豆（不加亲密度、能量豆隐式计算且无出口）、剧场结局（孤岛键 `kidbuddy.play-theatre-endings.v1`） | 建立 `shared/growth-ledger.js`（兼容 `kidbuddy.companion.v2`），全 L4 行为统一计入亲密度 + 通用能量豆；双端图鉴升级为 3 Tab 1:1 同步（`声音/知识卡` \| `声音豆` \| `冒险与 IP 旅行`） | Phase 2 |
| 5 | **4.3 & 7.3 & 8.1 家长端设置补齐与归位** | `stories` 页缺晚安快捷卡；`视角相册` 藏在 `phone/sound-bean.js:105`；无「主动陪伴」开关与协议；`shared/notify-settings.js` 有 `remindersEnabled` 但无写入函数与 UI 开关 | 故事页底部补齐晚安仪式快捷状态卡；将「视角相册」迁入「我的 → 隐私与拍照权限」与允许拍照合并；新增 `device-set-proactive` 协议命令与开关并降低闲置触达频次；补齐「孩子想听 VIP 提醒」开关 | Phase 3 |
| 6 | **3.4 & 4.2 & 8.2 吹气种子旅行 + 朋友做客** | `play-magic.js` 吹飞蒲公英后仅播一句「小种子，出发啦！」即结束，无 IP 落点/回信/图鉴/导流；主屏仅有波波单一角色 | 新增 `shared/ip-friends.js`（奇奇/喜宝/咕噜 + 李哪吒/狐小九/孙悟空）；吹飞蒲公英跑通落点 IP 回信 + 点亮图鉴 + 奖励 + 导流专辑 + 解锁「做客」；主屏支持切换做客朋友且共享全量记忆 | Phase 4 |
| 7 | **4.1 & 8.2 能量豆消耗出口** | 能量豆只统计 `events.length - unlocked.size`，无任何消费行为 | 在「和波波的关系」增加 `喂能量豆`（2 颗换 +5 亲密度）与 `波波装扮`（3 套纯 CSS/SVG 装饰用能量豆解锁并实时佩戴），双端同步展示 | Phase 5 |
| 8 | **3.1 & 3.2 & 3.5 & 8.2 多模态 Agent 闭环** | 拍照识图仅静态 SVG，不调真相机、不留痕、不能追问/跳故事；无语音英语陪练；故事边听边问无「还能问什么」引导与听后轻闯关 | 拍照识图接入真相机预览 + 示例降级 + 识物后追问/跳故事/点亮知识卡/写入家长今日动态（按视角相册开关存图）；AI 问问内语音直切英语陪练（无独立图标）；补齐边听边问建议胶囊与听后 1 题轻闯关 | Phase 6 |
| 9 | **7.1 & 7.3 & 8.2 随身守护进阶** | 定位详情仅显示单一静态点；无内容白名单管控 | 定位详情增加 `实时位置 \| 今日轨迹` 切换与示意路线；新增 `device-set-whitelist` 协议命令与家长端内容白名单设置（离线排队回执 + 设备端生效）；同步更新使用指南与一键布景 | Phase 7 |

---

## 2. 目标双端信息架构与数据/协议契约

### 2.1 设备端圆屏目标站点地图（保持 5 个一级频道）

```mermaid
flowchart TD
  HOME["L1-1 波波主屏 home<br/>AI对话 / 做客朋友徽章 / 爱心入口 / 克制挂件"] <--> STORIES["L1-2 找故事 bobo-stories"]
  STORIES <--> EXPLORE["L1-3 爱探索 bobo-explore"]
  EXPLORE <--> FAMILY["L1-4 家庭与好友 bobo-family"]
  FAMILY <--> SETTINGS["L1-5 设置 bobo-settings"]

  HOME --> CHAT["L2 AI 问问 chat<br/>含语音直切英语陪练 / 边听边问引导"]
  HOME --> GROWTH["L2 和波波的关系 bobo-growth<br/>亲密度 + 能量豆喂养 / 装扮 / 做客朋友 / 彩蛋故事"]
  GROWTH --> WARDROBE["L3 波波装扮 bobo-wardrobe"]
  GROWTH --> GUESTS["L3 做客朋友 bobo-guests"]
  GROWTH --> CSTORY["L3 彩蛋故事 companion-story"]
  GROWTH --> ATLAS["L3 探索图鉴 sound-collection"]

  STORIES --> CAT["L2 找故事清单 catalog<br/>顶置: 最近收听 / 我的收藏 / 互动剧场"]
  CAT --> RECENT["L3 最近收听 recent"]
  CAT --> SUBS["L3 我的收藏 subscriptions"]
  CAT --> THEATRE["L3 互动剧场 play-theatre"]
  CAT --> ALBUMS["L3 分类专辑 albums (受白名单过滤)"]
  ALBUMS --> PLAYER["L4 播放器 album (含听后轻闯关)"]

  EXPLORE --> ETOOLS["L2 爱探索 2×2 explore-tools"]
  ETOOLS --> CAM["L3 拍照识图 camera (真相机+降级)"]
  ETOOLS --> BEAN["L3 彩虹调音瓶子 sound-bean"]
  ETOOLS --> ATLAS
  ETOOLS --> PLAYHUB["L3 互动乐园 play-hub"]
  PLAYHUB --> BLOW["L4 种子旅行 / 吹气魔法 play-blow"]
  PLAYHUB --> PROPS["L4 职业道具 play-props"]

  ATLAS --> TAB1["Tab1 声音/知识卡 sound-collection → sound-card"]
  ATLAS --> TAB2["Tab2 声音豆 sound-bean-book"]
  ATLAS --> TAB3["Tab3 冒险与IP旅行 adventure-book → adventure-card"]
```

### 2.2 家长端（喜马拉雅儿童 App 硬件专区）3 视角增量变更

```mermaid
flowchart TD
  SHELL["壳层 shell.inc · 全局通话弹窗"] --> T1["Tab 1 · 守护"]
  SHELL --> T2["Tab 2 · 故事"]
  SHELL --> T3["Tab 3 · 我的"]

  T1 --> T1_LOC["定位详情抽屉: 实时位置 | 今日轨迹(新)"]
  T1 --> T1_DAY["今天: 亲密度+能量豆指标 + 识图/剧场/种子旅行动态(新)"]
  T1 --> T1_ATLAS["统一探索图鉴(3 Tab 1:1 同步, 移除视角相册开关)"]

  T2 --> T2_THEATRE["故事库新增「互动剧场」分类与投播(免费)"]
  T2 --> T2_BED["底部新增「晚安仪式」快捷状态卡 → 跳我的晚安抽屉"]

  T3 --> T3_AI["AI 对话 + 主动陪伴开关(新, 带回执)"]
  T3 --> T3_PRIV["隐私与拍照权限抽屉: 允许拍照 + 视角相册留存(合并)"]
  T3 --> T3_WL["内容白名单抽屉(新, 带回执)"]
  T3 --> T3_VIPR["孩子想听 VIP 提醒开关(新, 复用 notify-settings)"]
```

### 2.3 L3 统一成长账本 Schema（`shared/growth-ledger.js`）

沿用现有存储键 **`kidbuddy.companion.v2`**（向后兼容旧数据，缺省字段读取时自动补全默认值）：

```js
// 存储于 localStorage['kidbuddy.companion.v2']
{
  points: 0,                      // 波波亲密度总分（Stage 1: 0-49, Stage 2: 50-119, Stage 3: >=120）
  energyBeans: 0,                 // 当前可用通用能量豆余额
  energyEarnedTotal: 0,           // 历史累计产出能量豆
  energySpentTotal: 0,            // 历史累计消耗能量豆
  activeOutfit: 'default',        // 当前穿戴装扮：'default' | 'explorer-hat' | 'star-glasses' | 'space-helmet'
  unlockedOutfits: ['default'],   // 已解锁装扮列表
  activeGuest: 'bobo',            // 当前主屏做客角色：'bobo' | 'qiqi' | 'xibao' | 'gulu' | 'nezha' | 'mikefox' | 'wukong'
  unlockedGuests: ['bobo'],       // 已解锁做客朋友列表
  lastInteractionAt: 0,
  lastWelcomeAt: 0,
  moments: [],                    // L2 庆典队列：{ id, stage?, card?, adventure? , deferred? }
  cards: [],                      // Tab 1 声音/知识卡已解锁 id 列表（兼容原 20 张 + 3 张识图知识卡）
  cardUnlockedAt: {},             // { [cardId]: timestamp }
  cardSource: {},                 // { [cardId]: 'listen' | 'chat' | 'camera' | 'quiz' }
  theatreEndings: [],             // Tab 3 互动剧场已解锁结局 id（与 kidbuddy.play-theatre-endings.v1 双向同步）
  theatreUnlockedAt: {},          // { [endingId]: timestamp }
  seedTravels: [],                // Tab 3 种子旅行已点亮 IP 家园 id 列表
  seedTravelUnlockedAt: {},       // { [ipId]: timestamp }
  seedTravelCount: {},            // { [ipId]: number }
  completions: {},                // 专辑完播 24h 去重表 { [episodeId]: timestamp }
  cameraDailyItems: [],           // 当日已加分识图物体 id，防重复刷分
  daily: {
    date: 'YYYY-MM-DD',           // 上海时区日期 guardDate()
    listenSeconds: 0,
    listen: 0,                    // 每日上限 40
    chat: 0,                      // 每日上限 30
    cards: 0,                     // 每日上限 5 张（每张 +10）
    bedtime: 0,                   // 每日上限 10
    bean: 0,                      // 调音瓶合成亲密度，每日上限 24
    habit: 0,                     // 习惯挑战亲密度，每日上限 16
    camera: 0,                    // 拍照识图亲密度，每日上限 15
    blow: 0,                      // 吹气/种子旅行亲密度，每日上限 15
    theatre: 0,                   // 互动剧场亲密度，每日上限 20
    quiz: 0,                      // 听后闯关亲密度，每日上限 15
    feed: 0,                      // 喂能量豆亲密度，每日上限 25
  }
}
```

#### 全行为产出与消耗统一口径表

| L4 行为 | 触发点 | 波波亲密度 | 通用能量豆 | 每日亲密度上限 | 图鉴 / 其他产出 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| 听故事（连听 5min / 完播 ≥80%） | `recordListeningTick` | `+5` | — | `40` | 对应分集解锁声音卡 |
| AI 有效对话（每 2 轮） | `recordConversationPair` | `+8` | — | `30` | 首句含卡片名解锁声音卡 |
| 晚安仪式完整结束 | `recordBedtimeCompletion` | `+10` | — | `10` | — |
| 声音/知识卡首次解锁 | `unlockCard` | `+10` | — | `5 张/日` | 点亮 Tab 1 声音/知识卡 + L2 庆典 |
| 彩虹调音瓶合成（新配方 / 重复） | `recordBeanSynthesis` | `+8` / `+3` | `0` / `+1` | `24` | 点亮 Tab 2 声音豆 + 视角相册 |
| 生活习惯倒计时完成（刷牙/收玩具） | `recordHabitCompletion` | `+8` | `+2` | `16` | 写入家长「今天」完成战报 |
| 拍照识图有效识别（非 unclear） | `recordCameraDiscovery` | `+5`（同物当日1次） | `+1` | `15` | 匹配则点亮 Tab 1 知识卡 + 写入家长「今天」动态 |
| 吹气魔法（乌云 / 蜡烛） | `recordBlowCompletion` | `+5` | `+1` | `15` | — |
| 吹气「种子旅行」（新家园 / 已访问） | `recordSeedTravel` | `+8` / `+4` | `+2` / `+1` | 共用 `blow`（提升至 `24`） | 点亮 Tab 3 IP 纪念卡 + 解锁该 IP 做客 + 写入家长「今天」 |
| 互动剧场抵达结局（新结局 / 重复） | `recordTheatreEnding` | `+10` / `+4` | `+2` / `+1` | `20` | 点亮 Tab 3 剧场结局徽章 + 写入家长「今天」 |
| 听后轻量知识闯关答对 | `recordQuizCompletion` | `+5` | `+1` | `15` | 同集 24h 计一次 |
| **消耗：喂波波能量豆** | `feedCompanion` | `+5` | **`-2`** | `25` | 播开心动画/语音，可触发升级庆典 |
| **消耗：解锁波波装扮** | `unlockOutfit` | — | **`-3 / -5 / -8`** | 无上限 | 永久解锁对应装扮并自动穿戴 |

### 2.4 新增协议与持久化存储键汇总

1. **`shared/protocol.js` (`DEVICE_COMMANDS`) 新增 2 条带回执命令**：
   - `'device-set-proactive': 'proactive'`（主动陪伴开关，布尔值）
   - `'device-set-whitelist': 'whitelist'`（内容白名单配置，`{ enabled: boolean, categories: string[] }`）
   - 说明：`PHONE_RELAY` 已通过 `...Object.keys(DEVICE_COMMANDS)` 自动继承，无需手写第二份；但必须在 `phone/parent-commands.js`、`phone/parent-bridge.js`、`device/system-controller.js`、`device/device.js`（`publishDeviceStatus`）四处同步登记！
2. **新增 `localStorage` 键（必须同步加入 `shared/demo-reset.js`）**：
   - `kidbuddy.device-camera-history.v1`（拍照识图历史，归入 `accountKeys`）
   - `kidbuddy.device-whitelist.v1`（设备侧白名单，归入 `deviceKeys`）
   - `kidbuddy.parent-whitelist.v1`（家长侧白名单，归入 `accountKeys`）
   - 既有键 `kidbuddy.play-theatre-endings.v1` 保留并在 `growth-ledger.js` 中双向兼容迁移，继续留在 `deviceKeys`。

---

## 3. Wave 1 · Demo 现存断点收口（Phase 1 – Phase 3，必做）

> **给 Codex 的执行说明**：严格按 **Phase 1 → Phase 2 → Phase 3** 顺序落地，每完成一个 Phase 用 `python3 dev-server.py` 启动服务并在浏览器验证对应验收项后再进入下一 Phase。

---

### Phase 1 · 演示数据修复、互动剧场铁律对齐与玩法入口补齐

#### Task 1.1：修复限免专辑过期时间并明确「限免」角标
- **对应文档**：6.3、8.1（演示数据修正）
- **修改文件**：`device/world-library.js`、`device/device.js`、`device/content-access.css`、`phone/content-settings.js`
- **逐文件改造**：
  1. **`device/world-library.js`**：
     - 在文件顶部新增工具函数：
       ```js
       const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
       ```
     - 将第 43 行《动物的100个秘密》的 `freeUntil: '2026-10-31T23:59:59+08:00'` 改为 `freeUntil: daysFromNow(90)`，保证任何演示日期下 `contentAccess()` 均稳定返回 `{ kind: 'limited', label: '限免', allowed: true }`。
  2. **`device/device.js` & `device/content-access.css`**：
     - 修改第 345 行 `accessBadge(item)`：除 `vip` 外，当 `access.kind === 'limited'` 时返回 `<span class="content-access content-access-limited">限免</span>`，并在 `device/content-access.css` 中为 `.content-access-limited` 增加与现有风格协调的绿底深字小徽章样式（如 `background: #d7efd2; color: #244b2a;`）。
  3. **`phone/content-settings.js`**：
     - 在 `accessText(album, state)` 或选集/搜索结果副文案中，对 `contentAccess(album, state).kind === 'limited'` 展示 `限免 · 投播到波波`（选集搜索列表标 `限免`），让评审在两端都能直观核验限免生效。

#### Task 1.2：互动剧场旁白/按键对齐 + 接入「找故事 → 互动剧场」与家长端故事库投播
- **对应文档**：5.2、5.3、6.2、8.1
- **修改文件**：`device/narration.js`、`device/play-theatre-story.js`、`device/play-theatre.js`、`device/play-room.js`、`device/play-theatre.css`、`device/device.js`、`device/children-library.css`、`phone/content-settings.js`、`phone/views/content-settings.inc`
- **逐文件改造**：
  1. **`device/narration.js`**（加固 TTS 可靠性，防止无语音引擎环境卡死回调）：
     - 升级 `speak(text, onEnd, { lang = 'zh-CN', rate = 1, pitch = 1 } = {})`；
     - 增加安全超时兜底（类似 `voice-output.js:58`，按 `Math.max(3500, text.length * 360)` 毫秒自动触发 `onEnd` 并清理），同时支持无 `speechSynthesis` 或音量为 0 时按短延时（如 `1600ms`）推进，避免剧场章节因 TTS 不触发 `onend` 卡在 `narrating`。
  2. **`device/play-theatre-story.js`**：
     - 彻底移除 `shore`、`cave`、`bridge` 旁白中的所有「按 A 键 / 按 B 键」引导：
       - `shore.narration`：`'潮水退了，沙滩上露出一串圆圆的脚印。波波竖起耳朵，听！山洞里有谁在打喷嚏，木桥那头也传来轻轻的拍水声。点一点屏幕，选进山洞还是过木桥吧！'`
       - `cave.narration`：`'阿嚏！一只小恐龙揉揉鼻子。它每打一个喷嚏，墙上的紫水晶就闪一下。你想递上手帕，还是轻轻敲响水晶？点一张卡片告诉我吧！'`
       - `bridge.narration`：`'木桥晃呀晃，一只小翼龙叼着羽毛在桥边等妈妈。你想把羽毛放进叶子船，还是举高羽毛让妈妈看见？点屏幕选一个吧！'`
     - 导出 `export const remindNarration = '点一点屏幕上的卡片，选一条路线继续探险吧！';`
  3. **`device/play-theatre.js` & `device/play-room.js` & `device/play-theatre.css`**：
     - `createTheatrePlay` 接收来自 `play-room.js` 上下文的 `{ state, render, goBack, tone, speak, stopSpeech }`。
     - **关键音画一致性修复**：由于仓库中既有 `assets/play-theatre/{shore,cave,bridge,remind}.m4a` 录音里仍包含“按 B 键”旧口播，在 `play-theatre.js` 中：
       - `shore`、`cave`、`bridge` 三个选路章节改用 `speak(scene.narration, showChoices)` 播报（同时保留点击「选路线」或按 A 键提前跳过进入 `choose`）；
       - 6 秒未选催促 `reminderTimer` 改用 `speak(remindNarration)`，不再播放旧 `remind.m4a`；
       - 4 个结局音频（`scarf`/`crystal`/`boat`/`wing.m4a`）和职业道具音效/调度音频（`siren`/`pulse`/`rocket`/`launch`/`*-dispatch`）不包含 B 键口播，**保持原样播放**；
       - `silence()` 中同步调用 `stopSpeech()`，确保按 B 退出或切路时立刻消音。
     - **纯屏内双卡片点选**：
       - 在 `storyView()` 的 `stage === 'choose'` 中，两个选项按钮**均不显示按键字母圆标**（调用 `keyedButton('', label, index ? 'b' : 'a', icon)`），屏幕底部提示保持 `点选路线 · B 返回`（或仅留清晰的 `exitButton('返回')`）；
       - 确认 `key(key, phase)` 中 B 键永远返回 `false`（交由系统 `goBack()` 退出剧场），A 键在 `cover` 启动、在 `narrating` 进入选路、在 `choose` 确认第一张卡片（作为盲操作兜底，界面不突出按键字母避免诱导按 B）、在 `ending` 重玩。
  4. **设备端接入「找故事 → 互动剧场」（`device/device.js`、`device/children-library.css`）**：
     - 在 `renderCatalog()`（`device/device.js:756-763`）的 `.mine-items` 最顶部（所有音频分类之前）插入一行特色入口：
       ```html
       <li><button class="mine-row catalog-row catalog-row-theatre" type="button" data-mode="play-theatre" aria-label="互动剧场，恐龙岛大冒险">
         <span class="catalog-row-art" aria-hidden="true">🦕</span>
         <span class="catalog-row-label">互动剧场</span>
       </button></li>
       ```
     - 在 `updateDeviceShortcuts()`（`device/device.js:1016`）中，把 `'play-theatre'` 当来源不是 `games` 时归属高亮到 `'bobo-stories'`（或统一归属 `'bobo-stories'`）。
     - 在 `selectMode()` 核验：从 `catalog` 点进 `play-theatre` 时 `state.playOrigin` 记为 `'catalog'`，退出剧场时 `goBack()` 严格回到 `catalog`！
  5. **家长端「故事」页露出互动剧场并支持免费投播（`phone/content-settings.js`）**：
     - 在 `filters` 数组末尾追加一项虚拟分类 `{ id: 'theatre', title: '互动剧场', albums: [theatreEntry] }`，其中：
       ```js
       const theatreEntry = {
         id: 'play-theatre',
         title: '恐龙岛大冒险',
         cover: './assets/bobo-modes/explore.webp', // 或专用剧场图标封面卡片
         access: 'free',
         isTheatre: true,
         benefit: '双分支有声互动剧场，4 个结局等你解锁，首版免费畅玩。',
         episodes: [],
       };
       ```
     - 在 `全部` 分类、`互动剧场` 分类、以及搜索结果（搜“恐龙”“互动”“剧场”“冒险”）中均可看到 `《恐龙岛大冒险》`（角标/副文案显示 `互动剧场 · 免费`）。
     - 在 `selectAlbum('play-theatre')` 分支中：无需分集下拉，渲染清晰说明卡（展示已解锁结局数 `X / 4`）+ 主按钮 `投播互动剧场到波波`（提交时发送 `post('cast-album', { albumId: 'play-theatre' })`，直接复用 `device/device.js:1796` 已有接管逻辑！）。

#### Task 1.3：补齐「爱探索 → 互动乐园」与全量语音意图口令
- **对应文档**：3.1、5.1、5.2、8.1
- **修改文件**：`device/companion-view.js`、`device/companion.css`、`device/navigation.js`、`device/device.js`、`device/play-room.js`、`device/voice-intents.js`、`device/config.js`、`device/view.inc`
- **逐文件改造**：
  1. **重构「爱探索」2×2 工具页（`device/companion-view.js` & `device/companion.css`）**：
     - `renderExploreHub()` 改为 4 个对称 2×2 圆角卡片（适配圆屏中心安全区）：
       1. `拍照识图`（`data-action="explore-camera"`）
       2. `彩虹调音瓶子`（`data-mode="sound-bean"`）
       3. `探索图鉴`（`data-mode="sound-collection"`，原「声音收集」更名对齐文档）
       4. `互动乐园`（`data-mode="play-hub"`）
     - 调整 `device/companion.css` `.explore-tools` 为 2×2 紧凑网格（`top: 28%; width: 70%; left: 15%; grid-template-columns: repeat(2, 1fr); gap: 2.6cqw;`，每格 `min-height: 25cqw;`），保证在圆形屏幕上四角不被裁切。
  2. **新增 L3「互动乐园」视图 `play-hub`（`device/companion-view.js`、`device/navigation.js`、`device/device.js`、`device/play-room.js`）**：
     - 新增 `renderPlayHub()`：顶部 `renderScreenHeader('互动乐园')`，主体 2 个大卡片：
       - `🌱 种子旅行 · 吹气魔法`（`data-action="playhub-blow"` → 调用 `play.openBlow('flower')`，进入吹气魔法默认切到蒲公英种子旅行，玩法内仍可点「换个魔法 ›」切乌云/生日蜡烛）
       - `🚀 职业道具`（`data-mode="play-props"` → 进消防员/小医生/宇航员选角页）
       - 底部一行低对比度小字预告（不可点击）：`体感钓鱼 · 运动挑战 敬请期待`（为文档二期预留心智，不占大坑位）。
     - `device/navigation.js`：
       - `backDestination()` 新增 `if (mode === 'play-hub') return 'explore-tools';`。
     - `device/device.js`：
       - `modeLabels` 新增 `'play-hub': '互动乐园'`，并将 `'sound-collection'` 文案更新为 `'探索图鉴'`；
       - `renderDisplay()` 新增 `mode === 'play-hub' ? renderPlayHub() : ...`；
       - `updateDeviceShortcuts()` 将 `'play-hub'` 及非 `games` 来源的 `'play-blow'`、`'play-props'` 映射高亮至 `'bobo-explore'`；
       - 点击 `playhub-blow` 时记录 `state.playOrigin = 'play-hub'` 并打开 `play-blow`（`scene = 'flower'`），保证按 B / `<` 精确返回 `play-hub`！
     - 保留 `games`（陪你玩 6 宫格）用于 `?play=1` 和演示控制台按钮「陪你玩合集」，不做删减。
  3. **补齐自然语音路由与演示选项（`device/voice-intents.js`、`device/config.js`、`device/view.inc`）**：
     - 在 `device/voice-intents.js` 增加自然口令正则（位于通用问答之前，无需死背固定句式）：
       - 职业道具：`/消防员/` → `play-props (fire)`；`/小医生|当医生/` → `play-props (doctor)`；**`/宇航员|航天员/` → `play-props (space)`**（修复缺失的宇航员口令！）；
       - 吹气种子旅行：`/蒲公英|种子旅行|吹气魔法/` → `command: { kind: 'play', mode: 'play-blow', scene: 'flower' }`；
       - 互动剧场：`/恐龙岛|互动剧场|分支剧场/` → `command: { kind: 'play', mode: 'play-theatre', action: 'theatre-start' }`；
       - 调音瓶：`/调音瓶|声音豆/` → `command: { kind: 'play', mode: 'sound-bean' }`；
       - 拍照识图：`/看看这是什么|帮我看看|拍照识图|这是什么东西/` → `command: { kind: 'camera' }`；
     - 在 `device/device.js:697` 处理 `payload.command?.kind === 'play'` 时，支持 `payload.command.scene`（若有则通过 `play.openBlow(scene)` 打开对应吹气场景）；
     - 在 `device/config.js` `voiceDemos` 与 `device/view.inc` `#voice-demo` 下拉中新增 `play-space`（`我要当宇航员`）、`play-seed`（`吹蒲公英去种子旅行`）预设项。

- **Phase 1 验收标准**：
  - VIP 到期态下，《动物的100个秘密》在双端均标示「限免」且可直接播放第 3 集不弹付费墙；
  - 进入恐龙岛互动剧场，语音旁白不再出现任何「按 B 键」，双卡片点击选路流畅，任意步骤短按 B 立刻退出回进入页；
  - 从设备「找故事」可直接打开互动剧场并按 B 返回「找故事」；家长端「故事」页可找到并投播恐龙岛互动剧场；
  - 设备「爱探索」展示 2×2 四项（拍照识图 / 彩虹调音瓶子 / 探索图鉴 / 互动乐园），「互动乐园」可进入种子旅行与职业道具并逐级返回；说「我要当宇航员」可直接打开宇航控制舱。

---

### Phase 2 · L3 统一成长账本与双端 1:1 探索图鉴（3 Tab）

#### Task 2.1：建立 `shared/growth-ledger.js` 并打通全部 L4 玩法产出
- **对应文档**：1.4、4.1、8.1（收集与成长打通）
- **新建文件**：`shared/growth-ledger.js`、`shared/ip-friends.js`（先建 IP 目录与元数据，Phase 4 接入吹气剧情）
- **修改文件**：`device/companion-progress.js`、`device/sound-cards.js`、`device/sound-bean-round.js`、`device/play-family.js`、`device/play-magic.js`、`device/play-theatre.js`、`shared/demo-reset.js`
- **逐文件改造**：
  1. **扩充 `device/sound-cards.js`（升级为「声音/知识卡」库，支持英文单词与识图卡片）**：
     - 为原有 20 张声音卡补充 `english` 字段（如 `frog: 'Frog'`, `elephant: 'Elephant'`, `dinosaur: 'Tyrannosaurus'`, `thunder: 'Thunder'` 等）与 `kind: 'sound'`；
     - 追加 3 张拍照识图可点亮的知识卡（`kind: 'knowledge'`）：
       - `['apple', '苹果', '🍎', '苹果清脆多汁，含有水分和膳食纤维，切开接触空气会慢慢变色哦。', 'science-why', 'Apple']`
       - `['dog', '小狗', '🐶', '小狗的嗅觉非常灵敏，会摇尾巴表达情绪，遇到陌生小狗要先问大人哦。', 'science-animals', 'Dog']`
       - `['book', '图画书', '📖', '图画书把画面和文字合在一起讲故事，仔细看插画常常能发现隐藏线索！', 'stories-sleeping-beauty', 'Picture book']`
     - 总计 **23 张**声音/知识卡（保持 `soundCards` 导出名不变，兼容所有既有引用）。
  2. **新建 `shared/ip-friends.js`**（供设备端图鉴、种子旅行、做客模式、家长端图鉴共同引用）：
     - 导出 `ipFriends` 数组，包含 6 位首批角色/家园：
       - `qiqi`（奇奇 · 石头森林 · `🐿️` · 关联专辑 `science-why`）
       - `xibao`（喜宝 · 大草原 · `🦁` · 关联专辑 `science-animals`）
       - `gulu`（咕噜 · 恐龙谷 · `🦕` · 关联 `play-theatre`）
       - `nezha`（李哪吒 · 陈塘关 · `🔥` · 关联专辑 `stories-nezha`）
       - `mikefox`（狐小九 · 侦探小镇 · `🦊` · 关联专辑 `stories-mike-fox`）
       - `wukong`（孙悟空 · 花果山 · `🐵` · 关联专辑 `classics-west`）
     - 每条包含 `{ id, name, role, homeland, icon, accent, pitch, rate, greeting, albumId, albumTitle, badgeTitle }`。
     - 导出 `boboOutfits` 数组（供 Phase 5 装扮复用）：`default`（0 豆）、`explorer-hat`（探险小帽 · 3 豆）、`star-glasses`（星星眼镜 · 5 豆）、`space-helmet`（宇航头盔 · 8 豆）。
  3. **新建 `shared/growth-ledger.js`（并由 `device/companion-progress.js` 重新导出，保持旧 import 路径 100% 兼容）**：
     - 完整实现 2.3 节 Schema 的 `readCompanion()`、`save()` 与迁移逻辑：
       - 首次读取时若 `localStorage['kidbuddy.play-theatre-endings.v1']` 已有旧结局但 `ledger.theatreEndings` 为空，自动合并迁移；
       - 首次读取时若存在旧声音豆重复合成记录且 `energyEarnedTotal === 0`，自动折算初始 `energyBeans` 余额，确保历史数据不丢。
     - 导出以下统一记账函数（全部返回 `{ pointsDelta, energyDelta, promoted, stage, newlyUnlocked }` 并派发 `'companion-award'` 事件）：
       - 保留并兼容：`visitCompanion`, `recordListeningTick`, `recordConversationPair`, `recordBedtimeCompletion`, `finishMoment`, `releaseCollectionMoments`；
       - 新增：
         - `recordBeanSynthesis({ fresh, recipeId })`：新配方亲密度 `+8`（cap 24）；重复亲密度 `+3`（cap 24）+ 能量豆 `+1`；
         - `recordHabitCompletion(kind)`：亲密度 `+8`（cap 16）+ 能量豆 `+2`；
         - `recordBlowCompletion(scene)`：亲密度 `+5`（cap 24）+ 能量豆 `+1`；
         - `recordSeedTravel(ipId)`：首次新家园亲密度 `+8`、能量豆 `+2`、解锁 `seedTravels` 与 `unlockedGuests`；重复亲密度 `+4`、能量豆 `+1`；
         - `recordTheatreEnding(endingId)`：首次新结局亲密度 `+10`、能量豆 `+2`；重复亲密度 `+4`、能量豆 `+1`；同步写入 `theatreEndings` 与 `kidbuddy.play-theatre-endings.v1`；
         - `recordCameraDiscovery({ item, cardId })`：当日同物体限 1 次亲密度 `+5`（cap 15）+ 能量豆 `+1`；若 `cardId` 对应 `soundCards` 且未解锁则调用 `unlock(progress, card, 'camera')`；
         - `recordQuizCompletion(episodeId)`：同集 24h 限 1 次亲密度 `+5`（cap 15）+ 能量豆 `+1`；
         - `feedCompanion()`（Phase 5 用）：校验 `energyBeans >= 2` 且 `daily.feed < 25`，扣 `2` 豆加 `+5` 亲密度；
         - `unlockOutfit(outfitId)` / `equipOutfit(outfitId)` / `setActiveGuest(guestId)`（Phase 4 & 5 用）。
  4. **接入 4 处既有玩法完成钩子**：
     - `device/sound-bean-round.js:140`：调用 `collectBean(...)` 后立刻调用 `recordBeanSynthesis({ fresh: model.award.fresh, recipeId: model.recipe.id })`，将返回的 `pointsDelta` / `energyDelta` 附着在 `model.award` 上并在 `device/sound-bean.js:131` 展示（如 `新收集 X / 15 · 亲密度 +8` 或 `能量豆 +1 · 亲密度 +3`）。
     - `device/sound-bean.js:158`：图鉴顶部能量豆数字改为读取 `readCompanion().energyBeans`（取代 `events.length - unlocked.size`）。
     - `device/play-family.js:96`：`finishHabit()` 内调用 `recordHabitCompletion(habit.kind)`，并在完成页 `habitView()`（第 212 行）展示 `亲密度 +8 · 能量豆 +2` 奖励胶囊。
     - `device/play-magic.js:189`：`finish()` 内对 `cloud` / `cake` 调用 `recordBlowCompletion(scene)`（`flower` 在 Phase 4 走 `recordSeedTravel`；Phase 2 可先记 `recordBlowCompletion('flower')` 并在 Phase 4 切换为 `recordSeedTravel`）。
     - `device/play-theatre.js:91`：抵达结局时调用 `recordTheatreEnding(id)`，读取 `readCompanion().theatreEndings` 显示 `已解锁 X / 4 个结局` 及本次奖励胶囊。

#### Task 2.2：设备端「探索图鉴」升级为 3 Tab 统一收集册
- **对应文档**：4.1、5.1、5.2、8.1
- **修改文件**：`device/companion-view.js`、`device/companion.css`、`device/sound-bean.js`、`device/navigation.js`、`device/device.js`
- **逐文件改造**：
  1. **升级 `renderCollectionTabs(tab)`（`device/companion-view.js:64-70`）**：
     - 改为 3 个紧凑 Tab，均适合 1.4 寸圆屏安全宽度（`max-width: 78%`，每项 `min-width: 22cqw; padding: 1.5cqw 2cqw; font-size: 3.5cqw;`）：
       - `知识卡`（`tab === 'cards'`，切到 `sound-collection`）
       - `声音豆`（`tab === 'beans'`，切到 `sound-bean-book`）
       - `冒险`（`tab === 'adventures'`，切到 `adventure-book`）
     - **关键导航防环规则**：
       - 在 `device/device.js` `selectMode()` 中，当 `origin` 与目标均属于图鉴三兄弟集合 `const atlasModes = new Set(['sound-collection', 'sound-bean-book', 'adventure-book'])` 时，**严禁覆盖 `state.soundOrigin`**！
       - `device/navigation.js` `backDestination()` 中：
         - `adventure-book` → `soundOrigin || 'explore-tools'`
         - `adventure-card` → `'adventure-book'`
         - `sound-bean-book` → `soundOrigin === 'sound-bean' ? 'sound-bean' : (soundOrigin || 'explore-tools')`（注意：从「探索图鉴 → 声音豆」进入再按 B 时，直接退回 `explore-tools` 或 `bobo-growth`，绝不在三个 Tab 之间来回死循环！）
         - `sound-collection` → `soundOrigin || 'explore-tools'`
  2. **新增 `renderAdventureBook(progress)` 与 `renderAdventureCard(card)`（`device/companion-view.js`）**：
     - `adventure-book` 页面布局：顶部 `renderScreenHeader('探索图鉴')` + `renderCollectionTabs('adventures')` + 滚动列表 `.queue-scroll`：
       - 分组一：**互动剧场结局（`X / 4`）**，4 枚徽章（`恐龙的新朋友 / 水晶音乐会 / 羽毛邮差 / 云端的翅膀`），未解锁灰态锁住，已解锁点击进 `adventure-card`（可听结局录音 + 「再探恐龙岛」）。
       - 分组二：**种子旅行 · IP 家园（`Y / 6`）**，6 枚 IP 家园卡（`奇奇 / 喜宝 / 咕噜 / 李哪吒 / 狐小九 / 孙悟空`），已解锁点击进 `adventure-card`（显示家园名 + `♫ 重听回信` + `听关联故事` + Phase 4 的 `请 Ta 来做客`）。
     - 在 `renderSoundCard(card)`（`device/companion-view.js:83`）补展示 `card.english` 小英文词条（若有），点击讲解时连同英文单词一同朗读。
  3. **`device/device.js` 同步路由注册**：
     - `modeLabels` 新增 `'adventure-book': '探索图鉴'`、`'adventure-card': '冒险纪念卡'`；
     - `updateDeviceShortcuts()` 将 `adventure-book`、`adventure-card` 映射至 `'bobo-explore'`；
     - 点击 `data-action="adventure-open"` 打开对应 `state.activeAdventureCard` 并切到 `adventure-card`；点击 `adventure-replay` 播放结局 `.m4a` 或 IP 语音回信。

#### Task 2.3：家长端「探索图鉴」双端 1:1 同步 & 「今天」动态补齐
- **对应文档**：4.1、4.3、7.4、8.1
- **修改文件**：`phone/sound-bean.js`、`phone/sound-bean.css`、`phone/guard.js`、`phone/guard-timeline.js`、`phone/views/guard.inc`
- **逐文件改造**：
  1. **升级 `phone/sound-bean.js` 为统一的「探索图鉴」面板（保留导出名 `mountSoundBeanParent` 兼容 `guard.js`）**：
     - 折叠标题由 `🌈 声音豆图鉴` 改为 **`🗺️ 探索图鉴`**；
     - 右侧徽章展示总进度 `已收集 {cardsUnlocked + beansUnlocked + adventuresUnlocked} 项`，副行增加 `⚡ 能量豆 {energyBeans} 颗` 与今日收集摘要；
     - 展开后顶部展示 **3 个切换 Tab**（与设备端 1:1 对齐）：
       - **Tab 1：`声音/知识卡 ({cards.length}/{soundCards.length})`** — 网格展示 23 张卡，点击已解锁卡弹 `.sb-detail-dialog`：展示图标、标题、英文词、科普文案、`🔊 试听讲解`（调用 `window.speechSynthesis`）及 `去选集投播`（`post('open-stories', { panel: 'search' })` 或直接触发 `cast-album`）；
       - **Tab 2：`声音豆 ({beans}/15)`** — 沿用原有 5 列彩虹网格 + 隐藏彩蛋 `暗夜星尘` + 详情试听音频 & `孩子的视角` 照片；
       - **Tab 3：`冒险与 IP 旅行 ({endings}/4 · {travels}/6)`** — 分组展示 4 个剧场结局与 6 张 IP 种子旅行家园卡，点击已解锁卡查看详情、回放文本/语音与关联专辑。
     - **移除图鉴内的「视角相册」开关**：
       - **删除** `phone/sound-bean.js:105` 的 `<label class="sb-album">...<input data-sb-album>...</label>` 及对应 `change` 事件监听；
       - 在图鉴底部保留一行简洁隐私指引按钮（仅跳转不放开关）：`孩子的视角照片：${enabled ? '已开启留存' : '已关闭'} · 前往隐私设置 ›`（点击发送 `post('open-mine', { panel: 'privacy' })`）。
     - 监听 `companionKey` 的 `storage` 事件，确保设备端解锁任何卡片、结局、种子旅行或能量豆变化时，家长端图鉴实时刷新！
  2. **升级家长端「今天」指标卡与时间线（`phone/views/guard.inc`、`phone/guard.js`、`phone/guard-timeline.js`）**：
     - `.guard-metrics` 保持紧凑清晰，在「与波波的关系」下方补充分数与能量豆副文案（如 `好搭档 · 68分 · ⚡6豆`），或扩成 3 列（`今日共听` / `与波波的关系` / `能量豆`）；
     - `phone/guard-timeline.js` 补充渲染：
       - 今日解锁的互动剧场结局（`解锁互动剧场结局 · 《{title}》`）；
       - 今日完成的种子旅行（`种子旅行到达了 {homeland}`）；
       - 今日声音豆合成（从 `readBeanEvents(true)` 筛今日事件，简洁展示 `调出声音豆 · {name}`）。

- **Phase 2 验收标准**：
  - 在设备端分别完成调音瓶合成、刷牙/收玩具倒计时、吹气魔法、恐龙岛剧场结局后，检查 `kidbuddy.companion.v2`：亲密度与能量豆均按口径增加，且超每日上限后不再刷分；
  - 设备端「探索图鉴」与家长端「守护 → 探索图鉴」均显示相同的 3 个 Tab，解锁任意卡/豆/结局后双端计数与详情 1:1 实时同步；
  - 在设备端 3 个图鉴 Tab 间任意切换后按 B 键，一步退回 `explore-tools` 或 `bobo-growth`，无循环跳转；
  - 家长端「探索图鉴」内不再出现视角相册 checkbox，改为跳转「我的 → 隐私与拍照权限」。

---

### Phase 3 · 家长端设置项补齐与归位（故事页晚安卡 + 隐私合并 + 主动陪伴 + VIP 提醒开关）

#### Task 3.1：Tab 2「故事」页底部补齐「晚安仪式」快捷状态卡
- **对应文档**：7.4、8.1
- **修改文件**：`phone/views/content-settings.inc`、`phone/content-settings.js`、`phone/content-settings.css`
- **逐文件改造**：
  1. **`phone/views/content-settings.inc`**：
     - 在 `.set-b` 内部、`.sb-library` 之后新增：
       ```html
       <section class="sb-bedtime-card" aria-label="晚安仪式快捷入口">
         <button type="button" class="sb-bedtime-btn" data-action="bedtime">
           <span class="sb-bedtime-icon" aria-hidden="true">🌙</span>
           <span class="sb-bedtime-copy">
             <strong>晚安仪式 · 睡前听单</strong>
             <small id="stories-bedtime-summary">未开启 · 点此安排睡前故事</small>
           </span>
           <i aria-hidden="true">›</i>
         </button>
       </section>
       ```
  2. **`phone/content-settings.js`**：
     - 导入 `describeSchedule`（来自 `../shared/listening-schedule.js`）；
     - 在 `render()` 中更新 `#stories-bedtime-summary`：`!session.bound ? '连接设备后可设置睡前定时故事' : session.schedule?.enabled ? describeSchedule(session.schedule) : '未开启 · 点此安排睡前故事'`；
     - 在 `click` switch 中新增 `case 'bedtime': session.bound ? post('open-mine', { panel: 'bedtime' }) : post('open-setup'); break;`。
  3. **`phone/content-settings.css`**：
     - 复用 `.connect-panel` 的白底圆角边框风格（`border: 1px solid #e5e7db; border-radius: 15px; background: #fff; padding: 13px 15px;`），无视觉割裂。

#### Task 3.2：隐私与拍照权限合并 + 新增「主动陪伴」协议与克制调度 + 补齐「VIP 提醒」开关
- **对应文档**：3.3、4.3、6.3、7.3、8.1
- **修改文件**：`shared/protocol.js`、`shared/notify-settings.js`、`phone/parent-commands.js`、`phone/parent-bridge.js`、`phone/mine.js`、`phone/mine-settings.js`、`device/device.js`、`device/system-controller.js`、`device/play-room.js`、`device/view.inc`
- **逐文件改造**：
  1. **`shared/notify-settings.js`**（补全写入与广播）：
     - 新增导出函数 `writeNotifySettings(patch)`：合并 `readNotifySettings()` 与 `patch`，写入 `localStorage.setItem(notifySettingsKey, ...)`，并派发 `window.dispatchEvent(new Event('notify-settings-change'))`。
  2. **`shared/protocol.js`**（登记「主动陪伴」远程命令）：
     - 在 `DEVICE_COMMANDS` 新增 `'device-set-proactive': 'proactive'`。
  3. **家长端命令通道与状态同步（`phone/parent-commands.js` & `phone/parent-bridge.js`）**：
     - `phone/parent-commands.js`：`initialParentState()` 新增 `proactiveEnabled: true`；`fields` 新增 `proactive: 'proactiveEnabled'`。
     - `phone/parent-bridge.js`：
       - 初始化 `session` 增加 `proactiveEnabled: savedControls.proactive !== false`；
       - `device-status` 同步数组中追加 `['proactiveEnabled', 'proactive', 'boolean']`；
       - `parent-send-command` 第 261 行数组追加 `'proactive'`，落盘至 `parentControlsKey`。
  4. **家长端「我的」页设置项重组（`phone/mine.js` & `phone/mine-settings.js`）**：
     - 更新 `phone/mine.js` 的 `controls` 清单顺序（清晰分组心智，全部兼容未绑定禁用规则）：
       ```js
       const controls = [
         ['bedtime', '晚安仪式', ['schedule']],
         ['ai', 'AI 对话', ['ai']],
         ['proactive', '主动陪伴', ['proactive']],             // 新增：行内开关 + 命令回执
         ['focus', '上课禁用', ['focus', 'focusPlan']],
         ['limit', '每日使用时长', ['dailyLimit']],
         ['privacy', '隐私与拍照权限', ['camera']],            // 原 camera 升级为抽屉，合并允许拍照 + 视角相册
         ['vipReminders', '孩子想听 VIP 提醒', []],             // 新增：行内开关（复用 notify-settings.js）
         ['family', '家庭通讯录', ['family']],
         ['preferences', '设备播放偏好', []],
       ];
       ```
       （注：Phase 7 会再往里追加 `['whitelist', '内容白名单', ['whitelist']]`）
     - `isToggle(key)` 改为 `['ai', 'proactive', 'vipReminders'].includes(key)`；
     - `summaries`：
       - `proactive`: `session.proactiveEnabled === false ? '已关闭' : '已开启'`
       - `privacy`: `session.cameraEnabled === false ? '拍照已关闭' : (beanAlbumEnabled() ? '拍照已开 · 视角相册已开' : '拍照已开 · 相册已关')`
       - `vipReminders`: `readNotifySettings().remindersEnabled ? '已开启 · 22:00–07:00静默' : '已关闭'`
     - `phone/mine-settings.js`：
       - `open('proactive')` → `send('proactive', session.proactiveEnabled === false)`；
       - `open('vipReminders')` → `writeNotifySettings({ remindersEnabled: !readNotifySettings().remindersEnabled }); refresh();`；
       - 新增 `privacyForm(session)` 抽屉（标题 `隐私与拍照权限`）：
         - `允许设备拍照`（`<input type="checkbox" name="camera" ...>`）
         - `视角相册留存`（`<input type="checkbox" name="beanAlbum" ...>`，副文案 `仅在本机保存开启后拍下的孩子视角缩略图`；当 `camera` 未勾选时自动提示「开启拍照权限后生效」）
         - 提交时：若 `camera` 变更则 `send('camera', cameraOn)`；调用 `enableBeanAlbum(cameraOn && beanAlbumOn)`；刷新视图。
       - 保留 `open('camera')` 别名映射到 `open('privacy')` 防旧深链失效。
  5. **设备端「主动陪伴」生效与克制频控（`device/device.js`、`device/system-controller.js`、`device/play-room.js`、`device/view.inc`）**：
     - `device/device.js`：
       - `state.device` 新增 `proactiveEnabled: savedControls.proactive !== false`；
       - `publishDeviceStatus()` 上报 `proactiveEnabled: device.proactiveEnabled`；
       - `factoryReset()` 重置 `proactiveEnabled: true`。
     - `device/system-controller.js`：
       - `handlers` 新增 `'device-set-proactive'`：更新 `state.device.proactiveEnabled = Boolean(message.value)`，写入 `saveControl(deviceControlsKey, 'proactive', state.device.proactiveEnabled)`，并在回执 `values` 中包含 `proactive: state.device.proactiveEnabled`；
       - `device/view.inc` 演示控制台 `.demo-toggles` 增加 `<label><input type="checkbox" id="demo-proactive" checked>主动陪伴</label>` 并同步勾选状态。
     - `device/play-room.js`（落实文档 3.3 适度克制原则）：
       - 在 `tick()` 中：
         - 若 `!state.device.proactiveEnabled`：立即调用 `magic.dismissHint()` 与 `beans.dismissHint()` 并直接跳过闲置邀约逻辑；
         - 即使开启，降低触发频次：静置门槛从 `15000ms` 调整为 `30000ms`，冷却间隔 `nextOffer` 从 `90000ms` 调整为 `180000ms`（3 分钟），并增加单日闲置邀约上限 `MAX_DAILY_IDLE_OFFERS = 4`（按 `guardDate()` 计数）。
       - 注意：天气/时段/生日问候（同日同标签限 1 次、5 秒自动收起）与秘密信号属于强情境/家长触达，不受闲置邀约开关误杀；上课禁用、时长用完、晚安息屏、通话、听故事中仍严格禁打扰。

- **Phase 3 验收标准**：
  - 家长端「故事」页底部可见晚安仪式状态卡，点击直接跳「我的」并弹出晚安抽屉；修改保存后回「故事」页文案实时刷新；
  - 家长端「我的 → 隐私与拍照权限」同时控制允许拍照与视角相册，断网改拍照权限再联网能补发回执，开/关视角相册与「守护 → 探索图鉴」状态联动；
  - 家长端关闭「主动陪伴」后（含断网再联网），设备端主屏静置超过 30 秒不再弹出调音瓶或蒲公英闲置邀请；
  - 家长端关闭「孩子想听 VIP 提醒」后，在 VIP 到期态于设备端点击锁定集，设备播报「爸爸妈妈现在不收这种提醒」，家长端「消息」不生成新提醒卡；重新开启后恢复推送。

---

## 4. Wave 2 · KidBuddy OS 首版 P0 核心体验在 Demo 中的高保真落地（Phase 4 – Phase 7）

> **执行建议**：Wave 1 全部通过回归验收后，按 **Phase 4 → Phase 5 → Phase 6 → Phase 7** 依次实施，让 Demo 完整覆盖飞书文档 8.2 的核心交互闭环。

---

### Phase 4 · 吹气「种子旅行」喜马 IP 联动 + 「波波主管家 + 朋友来做客」

#### Task 4.1：升级吹气蒲公英为「种子旅行」喜马 IP 三连闭环
- **对应文档**：4.2、8.2
- **修改文件**：`device/play-magic.js`、`device/play-magic.css`、`device/play-room.js`、`device/device.js`
- **逐文件改造**：
  1. **`device/play-room.js` & `device/device.js`**：
     - 向 `createPlayRoom` 注入回调 `openAlbum(albumId)`：
       - 若 `albumId === 'play-theatre'`，调用 `selectMode('play-theatre')`；
       - 否则调用 `startAlbum({ albumId, resume: true, origin: state.mode, source: 'IP 种子旅行推荐' })`。
     - 向 `createPlayRoom` 暴露 `openBlow(sceneName = 'cloud')` 方法，供 `play-hub` 与语音指令指定进入 `'flower'`（种子旅行）或 `'cloud'`（吹乌云）。
  2. **`device/play-magic.js` & `device/play-magic.css`**：
     - 导入 `ipFriends`（`../shared/ip-friends.js`）与 `readCompanion, recordBlowCompletion, recordSeedTravel, setActiveGuest`（`../shared/growth-ledger.js`）。
     - 在 `finish()` 中区分场景：
       - **`scene === 'flower'`（种子旅行主线）**：
         1. 从 `ipFriends` 中优先挑出 `readCompanion().seedTravels` 中尚未解锁的下一位 IP（保证前 6 次必集齐全部 6 个家园），全部集齐后随机抽取一位，存入 `landedFriend`；
         2. 调用 `recordSeedTravel(landedFriend.id)`，拿到 `{ pointsDelta, energyDelta, newlyUnlocked }`；
         3. 播吹飞动画与风铃声约 `1100ms` 后切换 `arrival = { friend: landedFriend, pointsDelta, energyDelta, newlyUnlocked }`，使用 `speak(landedFriend.greeting, undefined, { pitch: landedFriend.pitch, rate: landedFriend.rate })` 模拟该 IP 专属音色回信！
         4. 渲染紧凑的 **种子落点结果卡片**（适配圆屏，不溢出）：
            - 顶部：`renderScreenHeader('种子旅行')`
            - 视觉区：`landedFriend.icon` + `落到了 · {homeland}` + 奖励胶囊（`新家园解锁` / `+N 亲密度 · +M 能量豆`）
            - 回信摘句（最多 2 行）
            - 动作区：
              - 主按钮 `data-action="magic-open-album"`：`▶ 听《{albumTitle}》`（调用 `openAlbum(friend.albumId)`）
              - 次按钮 `data-action="magic-invite-guest"`：`请{name}来做客`（调用 `setActiveGuest(friend.id)`，Toast `已请{name}来主屏做客！`，刷新）
              - 底部小链接 `data-action="magic-again"`：`再吹一颗种子`
       - **`scene === 'cloud'` / `'cake'`**：
         - 保持原有吹散乌云 / 吹灭蜡烛体验不变，调用 `recordBlowCompletion(scene)`，在胜利提示下方展示轻奖励胶囊 `亲密度 +5 · 能量豆 +1`。
     - 标题文案同步微调：`scenes.flower.title` 改为 `'种子旅行'`，`pm-home-hint` 文案改为 `'A · 吹种子去旅行'`。

#### Task 4.2：主屏「波波主管家 + 朋友来做客」模式（记忆全互通）
- **对应文档**：1.4、3.4、8.2
- **修改文件**：`device/companion-view.js`、`device/companion.css`、`device/device.js`、`device/navigation.js`
- **逐文件改造**：
  1. **主屏做客呈现（`device/device.js` `renderHome()` & `device/companion.css`）**：
     - 读取 `progress.activeGuest`（默认 `'bobo'`）；
     - 若 `activeGuest !== 'bobo'`，在 `home` 主屏仍然保留**波波为核心主角**（单内核铁律），在波波右上方安全区内叠加一枚柔和可点击的做客气泡徽章：`<button type="button" class="guest-badge" data-mode="bobo-guests" aria-label="{name}正在做客，点击切换"><span>{icon}</span><small>{name}来做客</small></button>`；
     - 在 `submitVoiceWords()`（`device/device.js:1182`）回答润色时，若当前有做客朋友，可温和融入朋友口吻前缀（如 `${friend.name}陪着波波说：` 仅在首轮或短问候，不污染对话历史匹配逻辑），底层始终读写同一份 `state.chatSession`、`guardChatKey` 与成长账本！
  2. **做客朋友切换页 `bobo-guests`（`device/companion-view.js`、`device/navigation.js`、`device/device.js`）**：
     - 新增路由 `bobo-guests`（`backDestination`: `bobo-guests -> 'bobo-growth'`，若从主屏徽章进入也可回到 `'home'`）；
     - 展示列表：`波波（主管家 · 始终在场）` + 6 位 `ipFriends`（未通过种子旅行点亮者灰态并标注「吹种子解锁」，已解锁者点一下即调用 `setActiveGuest(id)` 切换做客并提示）；
     - 在「探索图鉴 → 冒险与 IP 旅行」单卡详情页 (`adventure-card`) 同样提供 `请{name}来做客` / `送{name}回家` 快捷按钮。

- **Phase 4 验收标准**：
  - 从「爱探索 → 互动乐园 → 种子旅行」吹气完成后，展示 IP 家园落点回信卡、播报专属音调语音、解锁对应图鉴卡并加亲密度/能量豆；
  - 点「听《关联专辑》」可直达专辑播放或互动剧场；点「请 Ta 来做客」后返回主屏可见做客朋友徽章，且问答记录与亲密度完全互通；
  - 家长端「守护 → 探索图鉴 → 冒险与 IP 旅行」与「今天」时间线同步呈现该次种子旅行记录。

---

### Phase 5 · 通用能量豆首版消耗出口（喂波波 + 解锁波波装扮）

#### Task 5.1：「和波波的关系」升级为成长养成中枢（余额 + 喂养 + 装扮）
- **对应文档**：4.1、8.2
- **修改文件**：`device/companion-view.js`、`device/companion.css`、`device/device.js`、`device/navigation.js`、`shared/growth-ledger.js`、`phone/guard-timeline.js`
- **逐文件改造**：
  1. **`companionFace(stage, outfit = 'default')`（`device/companion-view.js:38` & `device/companion.css`）**：
     - 在不修改现有原画 `.webp` 资源的前提下，通过纯 CSS/SVG 装饰叠加层渲染装扮（与既有 `.bond-star`、`.bond-cape`、`.bond-paw` 同一机制）：
       - `explorer-hat`：头顶探险小帽图标/SVG 叠层 `.bond-outfit-hat`
       - `star-glasses`：眼部星星眼镜叠层 `.bond-outfit-glasses`
       - `space-helmet`：环形透明宇航头盔光环叠层 `.bond-outfit-helmet`
     - 在 `home`、`bobo-growth`、`companion-story` 统一传入 `progress.activeOutfit`，实现全机实时换装。
  2. **升级 `renderGrowth(progress)`（`device/companion-view.js:45-55`）**：
     - 展示当前阶段名 + 分数进度条或简洁数字（如 `好搭档 · 68分`）+ 能量豆余额胶囊 `⚡ {progress.energyBeans} 能量豆`；
     - 底部紧凑操作区（适配圆屏不溢出，可放入 `.queue-scroll` 轻滚动容器或 2×2 小胶囊）：
       - `🍬 喂能量豆 (2豆→+5分)`（`data-action="companion-feed"`；不足 2 豆时点击 Toast 引导去玩调音瓶/种子旅行/习惯挑战）
       - `🎩 波波装扮`（`data-mode="bobo-wardrobe"`）
       - `🤝 做客朋友`（`data-mode="bobo-guests"`）
       - `🗺️ 探索图鉴`（`data-mode="sound-collection"`）
       - 达到 Stage 3 时保留 `✨ 听彩蛋故事`（`data-mode="companion-story"`）
  3. **新增 L3 装扮页 `bobo-wardrobe`（`device/companion-view.js`、`device/navigation.js`、`device/device.js`）**：
     - 顶部 `renderScreenHeader('波波装扮')` + 余额显示 `⚡ {energyBeans} 豆`；
     - 展示 4 张装扮卡片（`boboOutfits`）：
       - 已穿戴：高亮显示 `穿戴中`；
       - 已解锁未穿戴：点击立即 `equipOutfit(id)`；
       - 未解锁：标注 `⚡ {cost} 豆解锁`，点击时若余额足够则扣豆解锁并自动穿戴（播欢呼音效/语音），不足则 Toast `还差 X 颗能量豆，去互动乐园赚一点吧！`。
     - `backDestination()` 注册 `bobo-wardrobe -> 'bobo-growth'`；`updateDeviceShortcuts()` 映射到 `'home'`。
  4. **喂能量豆交互反馈（`device/device.js`）**：
     - `companion-feed` 调用 `feedCompanion()`：成功时播提示音 + TTS `'啊呜！能量豆真甜，我们更亲密啦！'`，若达到当日喂养上限 Toast `'波波今天吃饱啦，明天再喂吧'`；若触发升级（50/120 分）自动弹出 L2 升级原画庆典！

- **Phase 5 验收标准**：
  - 点击「喂能量豆」准确扣 2 豆、加 5 亲密度，跨过 50 或 120 分正常弹出升级原画；
  - 在「波波装扮」用能量豆解锁「探险小帽」并穿戴后，返回主屏与关系页均可看到装扮，刷新页面持久保留，家长端能量豆余额同步减少。

---

### Phase 6 · 多模态 Agent 闭环升级（真相机识图 + 语音直切英语陪练 + 边听边问引导与听后轻闯关）

#### Task 6.1：拍照识图接入真相机预览与完整双端闭环
- **对应文档**：3.5、4.3、8.2
- **修改文件**：`device/camera-art.js`、`device/system-view.js`、`device/system-controller.js`、`device/device.js`、`device/camera.css`、`shared/guard-activity.js`、`shared/demo-reset.js`、`phone/guard-timeline.js`、`phone/guard.js`
- **逐文件改造**：
  1. **扩展 `device/camera-art.js`**：
     - 为 4 个有效物品补充闭环关联字段：
       - `dino`: `{ cardId: 'dinosaur', albumId: 'science-animals', albumTitle: '动物的100个秘密', followUp: '霸王龙为什么前爪很短？', followUpAnswer: { ...分龄追问答案 } }`
       - `apple`: `{ cardId: 'apple', albumId: 'science-why', albumTitle: '十万个为什么', followUp: '切开的苹果为什么会变色？', followUpAnswer: { ... } }`
       - `dog`: `{ cardId: 'dog', albumId: 'science-animals', albumTitle: '动物的100个秘密', followUp: '小狗为什么喜欢闻来闻去？', followUpAnswer: { ... } }`
       - `book`: `{ cardId: 'book', albumId: 'stories-sleeping-beauty', albumTitle: '睡美人', followUp: '图画书里的图画有什么秘密？', followUpAnswer: { ... } }`
  2. **真相机取景 + 演示物品无缝降级（`device/system-controller.js`、`device/system-view.js`、`device/camera.css`）**：
     - 进入 `mode === 'camera'` 时尝试调用 `navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })`，复用类似 `sound-bean-camera.js` 的独立视频元素挂载到 `.camera-live-feed`；离开相机、锁屏、息屏、来电或关闭拍照权限时**务必释放所有 video tracks**！
     - 无论摄像头开启成功还是不可用（无权限/无硬件），均允许通过取景页右上角小按钮（或演示控制台 `#demo-camera-item`）在 5 个演示识别对象间切换（真相机开启时将当前识别结果与真相机拍下的 160×160 JPEG 缩略图绑定；无相机时回退显示原有 `cameraArt(item)` SVG，保证评审在任何电脑/自动化测试中 100% 稳定可测）。
     - **严格遵守隐私策略**：仅当 `beanAlbumEnabled()` 为 `true` 且真相机处于 live 状态时，才截取 160×160 JPEG 缩略图随记录存入本机。
  3. **识图结果闭环（`device/system-controller.js`、`device/system-view.js`、`device/device.js`、`shared/guard-activity.js`）**：
     - `shared/guard-activity.js` 新增 `guardCameraKey = 'kidbuddy.device-camera-history.v1'`、`readCameraHistory()`、`rememberCameraDiscovery(entry)`（最多保留 50 条），并同步将 `guardCameraKey` 加入 `shared/demo-reset.js` `accountKeys`；
     - `shoot()` 识别成功（`item !== 'unclear'`）时：
       1. 调用 `recordCameraDiscovery({ item, cardId: result.cardId })`（统一成长账本加亲密度/能量豆并点亮 Tab 1 知识卡！）；
       2. 调用 `rememberCameraDiscovery({ id, item, label: result.label, english: result.english, answer, photo, cardId: result.cardId, albumId: result.albumId, albumTitle: result.albumTitle, at: Date.now() })`；
       3. 用 `narrator.speak(`${result.label}，${result.english}。${answer}`)` 真朗读科普讲解；
     - `renderCameraResult(state)` 按钮区升级为完整闭环操作：
       - 第一行主引导：`继续追问`（`data-action="camera-ask"` → 关闭识图浮层并进入 `chat`，自动发起 `result.followUp` 问答，延续对话上下文！）与 `听相关故事`（`data-action="camera-story"` → 关闭识图并调用 `startAlbum({ albumId: result.albumId, origin: state.camera.origin || 'explore-tools', source: '拍照识图推荐' })`）；
       - 第二行辅助：`再拍一张`（`camera-again`）与 `返回`（`camera-exit`）；
       - 若本次点亮了新知识卡，在卡片标题旁显示小徽章 `✨ 点亮知识卡`。
  4. **家长端「今天」时间线展示识图记录（`phone/guard-timeline.js` & `phone/guard.js`）**：
     - 读取 `readCameraHistory()` 今日记录，在「今天」时间线插入 `<h3>拍照探索</h3>` 按钮项（展示 `认出了 {label} · {english}`），点击打开 `#guard-dialog` 展示分龄科普、英文单词、孩子视角缩略图（若已开启视角相册并有图）及「去投播《{albumTitle}》」按钮。

#### Task 6.2：AI 问问内「语音直切英语陪练」（无独立图形入口）
- **对应文档**：3.1、5.2、8.2
- **修改文件**：`device/voice-intents.js`、`device/voice-output.js`、`device/voice-view.js`、`device/device.js`、`device/config.js`、`device/view.inc`
- **逐文件改造**：
  1. **状态与意图路由（`device/device.js` & `device/voice-intents.js`）**：
     - `state.chatSession` 新增 `englishMode: false`、`englishTopicIndex: 0`（随 10 分钟重置或回主屏清零）。
     - 在 `resolveVoiceWords(query, { ..., englishMode })` 中：
       - **切出指令**：当 `englishMode` 为 true 且命中 `/说中文|换回中文|退出英语|中文聊|不练了/` 时，返回 `answerTurn(query, '好呀，我们切回中文聊天啦！', { englishMode: false })`。
       - **切入与英语多轮陪练**：当命中 `/跟我练英语|练英语|学英语|说英语|教我读单词|英语陪练/` 或包含英文字母 `/[a-zA-Z]{2,}/` 或处于 `englishMode === true` 时：
         - 按简单关键词或轮次给出适合 3–9 岁的简短中英双语口语跟读/对话：
           - 初次切入：`Hi! Let's practice English together! Say after me: Good morning!（跟我读：Good morning，早上好！）`
           - 含 `hello / hi / good morning`：`Great job! Now try: What color do you like? You can say: I like blue!`
           - 含 `red / blue / yellow / green / apple / dog / cat / dino`：`Awesome pronunciation! "{word}" sounds great! Can you also say: I love stories?`
           - 其他输入（处于 `englishMode`）：轮换 4 组跟读主题（打招呼 / 动物 `Elephant` / 颜色 `Rainbow` / 太空 `Star`），始终附带中文鼓励与下一句跟读提示。
         - 返回 `{ englishMode: true, englishPhrase: '...' }`，不创建独立页面，完全复用 `chat` 对话界面！
  2. **英文语音合成支持（`device/voice-output.js`）**：
     - `speak(text, done, recording, { lang } = {})`：若调用方传入 `lang` 或文本中英文字母占比显著，优先使用 `utterance.lang = 'en-US'` 朗读英文短语（或先读英文再切中文），避免中式音译糊读。
  3. **对话页轻量状态条与演示入口（`device/voice-view.js`、`device/config.js`、`device/view.inc`）**：
     - 当 `session.englishMode` 为 true 时，在 `voice-view.js` 顶部副区渲染柔和胶囊 `ABC 英语陪练` + 轻按钮 `切回中文`（`data-action="voice-exit-english"`）；
     - **严禁在 `home` / `explore-tools` / `catalog` 新增任何「学英语」图标**！
     - 在 `device/config.js` `voiceDemos` 与 `device/view.inc` `#voice-demo` 增加 `english-start`（`跟我练英语`）和 `english-reply`（`I like blue`）两项预设，方便一键演示。

#### Task 6.3：边听边问「当前故事还能问什么」引导 + 听后轻量知识闯关
- **对应文档**：3.2、8.2
- **修改文件**：`device/voice-stories.js`、`device/voice-stories-extra.js`、`device/voice-view.js`、`device/device.js`、`device/voice-player.css`
- **逐文件改造**：
  1. **「当前故事还能问什么」引导（`device/voice-view.js`、`device/device.js`）**：
     - 在 `device/device.js` `renderChat()` 中计算 `const activeStory = storyContext(state.chatReturn)` 并传给 `renderVoiceView()`；
     - 在 `renderVoiceView()` 的 `status === 'idle'` 或 `status === 'recording'`（且 `activeStory?.heard?.length > 0`）时，在界面下方渲染最多 2 个紧凑的建议提问胶囊（如 `刚才讲了什么？`、`再听一遍「${activeStory.cue.title}」`），点击直接触发 `submitVoiceWords(prompt)`，消除孩子不知道能问什么的困惑。
  2. **听后轻量知识闯关（`device/voice-stories.js`、`device/device.js`、`device/voice-player.css`）**：
     - 为首批 6–8 个核心本地示范分集（如 `science-why-episode-01`、`classics-west-episode-01`、`science-animals-episode-01`、`classics-under-sea-episode-01`、`stories-nezha-episode-01`、`science-ocean-episode-01`）补充 `quiz` 对象：
       ```js
       quiz: {
         question: '为什么我们先看见闪电，后听见雷声？',
         options: ['光比声音跑得快', '声音忘记出发了'],
         answerIndex: 0,
         praise: '答对啦！光跑得比声音快得多，奖励你一颗能量豆！',
         hint: '再想想，光和声音谁跑得更快呀？',
       }
       ```
     - 在 `device/device.js:1864` 本地示范音频自然播完（且**非晚安仪式 `bedtimeTrack`**、非锁屏）时，若该 `track.id` 配有 `quiz`，不立刻静默跳过，而在播放器内切换显示轻闯关态 `state.storyQuiz = { episodeId, albumId, quiz, status: 'asking', selected: null }`（带「跳过 / 下一集」按钮，按 B 正常返回，不强锁流程）；
     - 答对调用 `recordQuizCompletion(episodeId)`（+5 亲密度，+1 能量豆）并朗读 `quiz.praise`，提供 `▶ 听下一集` 主按钮；答错提示 `quiz.hint` 可再选一次。

- **Phase 6 验收标准**：
  - 打开「拍照识图」，允许摄像头时显示真实画面预览，拒绝/无摄像头时平滑显示示例对象；识别霸王龙后自动朗读讲解、点亮图鉴「霸王龙」卡、家长「今天」出现拍照动态；点「继续追问」直达 AI 问答，点「听相关故事」直达专辑播放；
  - 设备无独立英语入口；在 AI 问问说「跟我练英语」或输入英文立刻切入英语陪练并可多轮互动，说「说中文」或点「切回中文」恢复中文；
  - 播放《十万个为什么》第 1 集过 10 秒按 A 键，可见针对已听片段的提问建议胶囊；完整播完第 1 集后弹出 2 选 1 轻闯关，答对获得亲密度与能量豆。

---

### Phase 7 · 随身守护进阶（今日轨迹 + 内容白名单 + 文档/布景同步）

#### Task 7.1：家长端定位详情补齐「历史位置轨迹」
- **对应文档**：7.1、8.2
- **修改文件**：`phone/guard.js`、`phone/guard.css`
- **逐文件改造**：
  1. 在 `phone/guard.js` `openLocation()` 中，将 `#guard-dialog` 内容升级为带两段切换的抽屉：**`实时位置`** | **`今日轨迹`**。
  2. **`今日轨迹` 视图**：
     - 地图容器使用相对定位包裹 `./assets/guard/neighborhood.png` + 顶层透明 `<svg class="guard-track-svg" viewBox="0 0 320 180">` 绘制平滑虚线路径与 4 个圆点标注（家 → 上学路 → 阳光幼儿园 → 最新上报点）；
     - 地图下方展示时间轴列表（带「演示轨迹」角标）：
       - `07:50` · 幸福小区（家附近出发）
       - `08:15` · 到达 阳光幼儿园（停留）
       - `16:10` · 离开 阳光幼儿园
       - `{最新上报时间}` · `{session.location.name}`（最近位置）
     - 未收到位置或设备未绑定时展示温和空态提示。

#### Task 7.2：内容白名单管控（家长设置 + 离线排队回执 + 设备端过滤）
- **对应文档**：7.3、8.2
- **新建文件**：`shared/content-whitelist.js`
- **修改文件**：`shared/protocol.js`、`shared/demo-reset.js`、`phone/parent-commands.js`、`phone/parent-bridge.js`、`phone/mine.js`、`phone/mine-settings.js`、`device/device.js`、`device/system-controller.js`
- **逐文件改造**：
  1. **新建 `shared/content-whitelist.js`**：
     - 键名：`deviceWhitelistKey = 'kidbuddy.device-whitelist.v1'`、`parentWhitelistKey = 'kidbuddy.parent-whitelist.v1'`；
     - 结构：`{ enabled: false, categories: [] }`（`categories` 为 `worldCollections` 的 `id` 数组；当 `enabled === true` 时仅允许所选分类内的专辑，至少选 1 个分类才允许开启）；
     - 导出 `normalizeWhitelist(value)`、`readWhitelist(key)`、`writeWhitelist(key, value)`、`isAlbumAllowed(albumId, whitelist, collections)`。
  2. **注册命令与离线补发**：
     - `shared/protocol.js` `DEVICE_COMMANDS` 新增 `'device-set-whitelist': 'whitelist'`；
     - `phone/parent-commands.js`：`initialParentState()` 新增 `whitelist: { enabled: false, categories: [] }`，`fields` 新增 `whitelist: 'whitelist'`；
     - `phone/parent-bridge.js`：初始化读取 `readWhitelist(parentWhitelistKey)`；`parent-send-command` 收到 `'whitelist'` 时写 `parentWhitelistKey`；`device-status` 联网时同步 `whitelist`；
     - `shared/demo-reset.js`：将 `deviceWhitelistKey` 加入 `deviceKeys`，`parentWhitelistKey` 加入 `accountKeys`。
  3. **家长端「我的 → 内容白名单」抽屉（`phone/mine.js` & `phone/mine-settings.js`）**：
     - 在 `controls` 加入 `['whitelist', '内容白名单', ['whitelist']]`（置于「每日使用时长」之后），摘要显示 `未开启（全部内容）` 或 `已开启 · 仅允许 N 个分类`；
     - 抽屉表单：开关「开启内容白名单」+ 8 个内容分类多选胶囊（`worldCollections`）+ 校验（开启时至少勾选 1 个分类）+ 保存下发 `send('whitelist', { enabled, categories })`。
  4. **设备端过滤生效（`device/system-controller.js`、`device/device.js`）**：
     - `state.whitelist = readWhitelist(deviceWhitelistKey)`，`factoryReset()` 清空为 `{ enabled: false, categories: [] }`；
     - `system-controller.js` 处理 `'device-set-whitelist'`，持久化至 `deviceWhitelistKey` 并回执 `applied`；`publishDeviceStatus()` 上报 `whitelist`；
     - `device/device.js`：
       - `renderCatalog()`：开启白名单时仅显示白名单内的分类，并在顶部显示极简提示条 `家长白名单模式`（`互动剧场` 按首版免费体验可保持放行或归入故事白名单，建议保持放行不阻断核心演示）；
       - `startAlbum()` / `chooseVoiceAlbum()` / 家长投播校验：若 `whitelist.enabled` 且专辑不在允许分类内，温和提示 `'这本不在爸爸妈妈选好的白名单里哦'` 并拦截起播（家长在手机端投播未勾选分类时，`device-cast-rejected` 也给出清晰原因）。

#### Task 7.3：一键布景、使用指南与文档同步
- **对应文档**：7.4、8.1、8.2
- **修改文件**：`shared/demo-stage.js`、`phone/onboarding-account.js`、`README.md`
- **逐文件改造**：
  1. **`shared/demo-stage.js` (`stageDemo`)**：
     - 预置一套开箱即演示的统一成长数据：
       - `companionKey`：`points: 56`（Stage 2 好搭档）、`energyBeans: 6`、`cards: ['frog', 'thunder', 'dinosaur']`（带当日 `cardUnlockedAt`）、`theatreEndings: ['scarf']`、`seedTravels: ['qiqi']`、`unlockedGuests: ['bobo', 'qiqi']`、`activeOutfit: 'default'`；
       - 预置 1 条当日声音豆合成（`red-blue` 呜哇消防铃，已同步）+ 1 条当日拍照探索（`dino`）+ 1 条当日刷牙习惯完成，让打开 `?stage=1` 后双端探索图鉴 3 个 Tab、能量豆喂养/装扮、今日时间线全部立刻丰满可验！
  2. **`phone/onboarding-account.js`**：
     - 更新「使用指南」中的设备操作与家长 App 条目，补齐「互动剧场」「互动乐园与种子旅行」「探索图鉴（3 分类）」「能量豆喂养与装扮」「语音英语陪练」「隐私与拍照权限」「主动陪伴」「内容白名单」「今日轨迹」说明。
  3. **`README.md`**：
     - 同步更新功能表格与常用联动走查步骤。

---

## 5. Codex 实现防踩坑清单（工程关键点）

1. **旧 `.m4a` 音频与文案脱节**：`assets/play-theatre/{shore,cave,bridge,remind}.m4a` 均含“按 B 键”口播，Task 1.2 **必须**在 `play-theatre.js` 中对这三个章节与催促提示切换为 `speak()` 播报新文案，严禁只改 `.js` 文案却继续播放旧 `.m4a`。
2. **探索图鉴 3 Tab 切换不污染返回栈**：`sound-collection`、`sound-bean-book`、`adventure-book` 互相切换时，`selectMode()` **不得覆盖 `state.soundOrigin`**；否则按 B 会在 Tab 间来回跳转退不出去。
3. **跨 iframe 存储事件监听完整性**：手机壳层与各 Tab 处于独立 iframe，依赖 `window.addEventListener('storage', ...)` 与同页自定义事件同步状态。修改 `companionKey`、`guardCameraKey`、`notifySettingsKey`、`beanPhotoSetting` 时，务必确认 `guard.js`、`sound-bean.js`、`mine.js` 都监听了对应 key（并兼容 `event.key === null` 全量清除事件）。
4. **真相机视频流释放**：`device/system-controller.js` 相机升级接入 `getUserMedia` 后，在 `exitCamera()`、`suspend()`、`shutdown()`、关闭拍照权限、页面 `visibilitychange (hidden)` 时都必须停止所有 `MediaStreamTrack`，避免切到「彩虹调音瓶子」时摄像头被占用导致打开失败。
5. **新增 `DEVICE_COMMANDS` 四处对齐**：每新增一条命令（`proactive`、`whitelist`），必须同时更新：
   - `shared/protocol.js` (`DEVICE_COMMANDS`)
   - `phone/parent-commands.js` (`initialParentState` + `fields`)
   - `phone/parent-bridge.js` (初始化 + `device-status` 同步 + `parent-send-command` 持久化)
   - `device/system-controller.js` (`handlers` + 回执 `values`) 与 `device/device.js` (`publishDeviceStatus` + `factoryReset`)
6. **重置演示数据无残留**：所有新增 `localStorage` 键必须登记在 `shared/demo-reset.js` 的 `deviceKeys` 或 `accountKeys` 中，确保点击「重置演示数据」和「恢复出厂设置」后环境完全干净。
7. **禁止改动 `dev-server.py` 白名单安全校验**：新增的共享模块放在 `shared/` 目录即可直接被 `dev-server.py` 放行，无需修改服务端路由逻辑。

---

## 6. 全量端到端验收清单（供 Codex 完成后逐项走查）

启动服务：`python3 dev-server.py`，打开 `http://127.0.0.1:62528/interaction.html`，逐项验证并输出验证报告（可参照 [interaction-hierarchy-refactor-verification.md](./interaction-hierarchy-refactor-verification.md) 格式）：

### Wave 1 必验项（Phase 1 – Phase 3）
- [ ] **限免不过期**：切顶部 `VIP 已到期`，验证《动物的100个秘密》双端显示「限免」，设备播放第 3 集不被付费墙拦截。
- [ ] **互动剧场无 B 键冲突**：从设备「找故事 → 互动剧场」进入，听旁白无「按 B 键」引导；点屏内双卡片选路到达结局；任意阶段短按 B 或按 `Esc` 直接返回「找故事」；家长端「故事」页可搜到并免费投播《恐龙岛大冒险》。
- [ ] **爱探索 4 项与互动乐园**：进入「爱探索」确认 2×2 卡片不裁切；进「互动乐园」可分别打开种子旅行与职业道具并逐级返回；说「我要当宇航员」直接进入宇航控制舱。
- [ ] **统一成长账本与 3 Tab 图鉴同步**：分别完成调音瓶合成、刷牙倒计时（可用 ×10 演示）、吹气魔法、剧场结局，确认亲密度与能量豆均累加；设备与家长端「探索图鉴」3 Tab 数据 1:1 同步；3 Tab 互相切换后短按 B 一步退出到来源页。
- [ ] **故事页晚安卡**：在「故事」页底部点「晚安仪式」卡，跳至「我的」并打开晚安抽屉；改时间保存后回「故事」页副文案已更新。
- [ ] **隐私合并 + 主动陪伴 + VIP 提醒开关**：
  - 「守护 → 探索图鉴」无视角相册 checkbox，点击提示链接跳「我的 → 隐私与拍照权限」；
  - 断网切换「主动陪伴」与「允许拍照」，恢复联网后自动补发并显示「设备已生效」；关闭「主动陪伴」后设备主屏静置 >30s 不再主动邀约；
  - 关闭「孩子想听 VIP 提醒」后，在 VIP 到期态设备点播锁定集，消息页不再生成新提醒卡。

### Wave 2 必验项（Phase 4 – Phase 7）
- [ ] **吹气种子旅行 + 朋友做客**：吹飞蒲公英 → 落点 IP 家园并播专属音调回信 → 点亮 Tab 3 图鉴卡并加亲密度/能量豆 → 点击「听关联故事」成功起播 → 点击「请 Ta 来做客」主屏出现做客徽章，且问答记录与亲密度完全互通。
- [ ] **能量豆消耗闭环**：在「和波波的关系」点「喂能量豆」扣 2 豆加 5 亲密度（跨 50/120 分可触发升级原画）；在「波波装扮」解锁并穿戴装扮，主屏与关系页实时生效，刷新保留。
- [ ] **真相机识图闭环**：进入拍照识图（有/无摄像头均不报错），拍「霸王龙」→ 朗读科普+英文 → 点亮图鉴「霸王龙」卡 → 家长「今天」出现拍照探索记录（开启视角相册时可见缩略图）；点「继续追问」平滑转入 AI 问答；点「听相关故事」直达专辑。
- [ ] **语音直切英语陪练**：确认全机无独立英语图标；AI 问问说「跟我练英语」切入英语陪练并可多轮英文交互，说「说中文」或点「切回中文」恢复中文。
- [ ] **边听边问引导 + 听后轻闯关**：听《十万个为什么》第 1 集按 A 键可见当前已听片段提问建议；听完第 1 集自动弹出 2 选 1 轻闯关，答对获亲密度与能量豆（晚安仪式模式下不弹闯关）。
- [ ] **今日轨迹 + 内容白名单**：守护页定位详情可切「今日轨迹」看路线；家长「我的 → 内容白名单」勾选 2 个分类（支持离线补发），设备「找故事」与语音点播均按白名单过滤。
- [ ] **布景与重置回归**：分别测试顶部「一键布景」（`?stage=1`）、「重置演示数据」、「模拟设备未绑定」、「恢复出厂设置」及 `?play=1`，均无控制台报错、无未登记协议告警、无存储残留。
