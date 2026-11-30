# M15 · 吹气魔法与种子旅行（31 官方 IP 家园）

> **所属板块**：板块 E · 波波的花园（第 3 模块 / 板块 E 收官）  
> **文档状态**：🟢 已对齐并完成 Demo（纯真麦零 Mock 单玩法）+ PRD + SVG  
> **关联模块**：[M04 · 主屏闲置邀约](./M04-bobo-home-and-proactive.md) · [M05 · 做客朋友与 50⚡ 能量账本](./M05-companion-energy-and-wardrobe.md) · [M06 · 探索图鉴（31 位 IP 朋友）](./M06-explore-encyclopedia.md) · [M10 · 设备端音频播放器](./M10-device-study-and-player.md)

---

## 1. 模块目标与核心原则

M15 定义「波波的花园」第 4 项压轴互动——**「种子旅行」**：孩子对着设备麦克风轻轻吹气，把蒲公英种子吹向 31 位喜马拉雅儿童官方 IP 的家园，收获专属音色语音来信，并一键打通「听 IP 故事」与「请 IP 来主屏做客」。

### 0–1 已锁定四大产品原则
1. **单一核心玩法（收口为纯「种子旅行」）**：彻底移除早期的「吹走小乌云」「吹生日蜡烛」两个附属小场景、右上角切换键以及残留的 `play-theatre` 引用；花园「种子旅行」与主屏闲置气泡「🌱 吹种子去旅行」均 100% 直达蒲公英种子旅行。
2. **彻底去除 Mock 吹气与 A 键假吹，纯真麦自适应吹气检测**：
   - 删除 `💨 帮我吹`（`magic-demo` / `simulate`）假吹按钮与长按右上 A 键模拟吹气；
   - 进入「种子旅行」播完简短引导语后自动开启真实麦克风（`getUserMedia`），经 **320ms 自适应环境底噪校准** + **1.5s 吹气进度条** + **3 秒小口累加防挫败机制**完成检测；
   - 若麦克风权限未授予或不可用，仅展示真实硬件重试按钮「重新打开麦克风」；右上 A 键在页面内不响应，侧边 B 键随时返回。
3. **31 位官方 IP 优先不重复解锁（零抽卡挫败）**：未集齐 31 位前，每次成功吹飞种子必然按序抵达一位尚未去过的官方 IP 家园（31 次必集齐），全部解锁后再进入随机重访。
4. **内容与陪伴双闭环**：抵达页同时提供 **`▶ 听故事`**（直通该 IP 1:1 绑定的可播专辑，返回后完整保留抵达页快照）与 **`请它做客`**（设为当前主屏做客朋友并跳回主屏陪波波），同步点亮双端 M06「探索图鉴 → IP朋友 (N/31)」并共享花园探索 **`+10⚡ × 2`** 能量池（严守全机 `50⚡` 日上限）。

---

## 2. 纯真麦气流检测与种子飞行闭环

![M15 种子旅行纯真麦气流检测与 31 官方 IP 闭环](./assets/m15/m15-airflow-and-seed-flow.svg)

### 2.1 自适应底噪气流门控（`createAirflowGate`）
- **320ms 底噪校准**：开麦后前 `320ms` 持续采样实时 RMS 能量并平滑收敛 `floor`（环境噪声基线），避免在客厅/车内等持续噪音环境中误触发；
- **脉冲突增判别**：要求静默累积 `≥ 160ms` 后出现能量突增（`rms - prior ≥ max(0.003, prior * 0.32)`）且超过动态阈值 `max(0.028, floor * 2.6 + 0.005)` 才进入吹气态 `burst = true`，有效区分真实吹气气流与普通环境声；
- **实时微风音效**：通过 Web Audio API 合成带通滤波白噪声（`bandpass 540–1440Hz`），风声强度随吹气风力 `wind` 实时变化，增强物理吹气手感。

### 2.2 防挫败进度表（`createBreathMeter`）
- **标准一气呵成**：单口持续有效吹气达到 `1500ms` 立即触发 15 颗蒲公英绒毛漫天飞散动画与 `55ms` 震动；
- **3 秒渐进护航（`assisted`）**：若孩子吹出首次有效气流（`≥ 500ms`）但中途换气导致未满格，在 `3000ms` 后自动切换为「小口累加模式」，放宽门槛至柔风档并播报「再轻轻吹一小口，小种子就飞起来啦！」，多次短吹叠加至 `1500ms` 即可成功起飞，确保 3–6 岁低龄儿童零挫败。

---

## 3. 31 位官方 IP 家园与双端联动

![M15 31 位官方 IP 家园与 1:1 专辑映射总览](./assets/m15/m15-31-ip-homelands-matrix.svg)

### 3.1 抵达页交互规范（`device/play-magic.js`）
- **顶部标题栏**：展示当前抵达的 IP 家园名（如 `陈塘关小学` / `冒险湾总部` / `章鱼堡基地`），右上角提供 **`↻`** 图标可立即再吹一颗新种子；
- **中央官方 IP 形象按钮**：展示去底字官方 PNG 头像（`assets/ip-friends/<id>.png`），首次解锁右上角标 **`✨ 新朋友`**，右下角带 `🔊` 音频徽标；抵达瞬间自动按角色专属 `pitch / rate` 朗读来信问候，点击头像可随时重听；
- **信息徽章条**：展示 `IP 名称` + 本次能量奖励 `⚡ +10`（未达当日探索 2 次上限与全机 50⚡ 上限时展示）；
- **底部双主闭环按钮**：
  1. **`▶ 听故事`**（高亮主按钮）：保存当前 `returningArrival` 快照并直接打开该 IP 1:1 绑定的故事专辑播放器（按 B 键退回仍回到该抵达页，不丢进度）；
  2. **`请它做客`**：调用 `setActiveGuest(friend.id)` 跳回波波主屏并 Toast「已请 XX 来做客！」，后续主屏 AI 对话首轮将带入该 IP 朋友开场问候。

### 3.2 家长端「守护 → 探索图鉴 → IP朋友」联动（`phone/sound-bean.js`）
- 家长端「探索图鉴」第二 Tab 实时同步展示 `IP朋友 (N/31)` 与 31 位官方 IP 头像网格（未解锁置灰只读）；
- 点击已解锁 IP 弹出 M03 暖白贴底详情抽屉，展示家园名、来信文案、**`♫ 重听回信`** 与一键 **`听关联故事 · 《专辑名》`**（跳转故事页选集投播）。

---

## 4. 代码映射与验收自检

| 领域 | 核心文件 | 关键符号 |
| :--- | :--- | :--- |
| 纯真麦气流门控、种子旅行与抵达页 | [device/play-magic.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/play-magic.js) · [device/play-magic.css](file:///Users/xmly/Desktop/kidbuddy-5.0/device/play-magic.css) | `createAirflowGate` / `createBreathMeter` / `createMagicPlay` / `seedScene` |
| 31 官方 IP 词典与 1:1 专辑映射 | [shared/ip-friends.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/ip-friends.js) | `ipFriends`（31 位）/ `renderIpAvatar` |
| 物理 A 键纯净化与语音舒适引导 | [device/play-room.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/play-room.js) · [device/device.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/device.js) · [device/voice-intents.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/voice-intents.js) | `holdsA: () => false` / `allowAKeyHere` |
| 能量发放与做客/图鉴入库 | [shared/growth-ledger.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/growth-ledger.js) · [phone/sound-bean.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/sound-bean.js) | `recordSeedTravel` / `setActiveGuest` / `mountSoundBeanParent` |
