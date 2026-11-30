# M14 · 彩虹调音瓶（声音豆）

> **所属板块**：板块 E · 波波的花园（第 2 模块）  
> **文档状态**：🟢 已对齐并完成 Demo（零 Mock 纯真相机）+ PRD + SVG  
> **关联模块**：[M05 · 陪伴关系与 50⚡ 能量账本](./M05-companion-energy-and-wardrobe.md) · [M06 · 探索图鉴（声音豆 15+1 Tab）](./M06-explore-encyclopedia.md) · [M13 · 隐私与拍照权限总开关](./M13-camera-recognition-and-words.md)

---

## 1. 模块目标与核心原则

M14 定义「波波的花园」特色声学探索玩法——**「彩虹调音瓶」**：孩子用设备真实镜头捕捉生活中的颜色，把两种颜色装进瓶子摇一摇，合成为一颗自带拟音与短故事的**声音豆**，并同步沉淀到双端「探索图鉴 → 声音豆」。

### 0–1 已锁定四大产品原则
1. **彻底去除 Mock 颜色球，纯真相机实景抓色**：完全删除原型期的模拟颜色球调色板（`useSample` / `bean-palette` / `🎨 选颜色调音`），进入调音瓶即直接拉起后置摄像头实时采样中心主色；若硬件无摄像头或权限未授予，仅展示真实异常页（「相机暂时打不开 + 重新打开相机」），不回退任何假调色板。
2. **5 色两两组合 15 颗常规 + 暗处单抓 1 颗隐藏彩蛋**：实景主色按 HSV 精准归类为 **红 / 黄 / 蓝 / 绿 / 白** 5 种亮色（无序两两组合含同色共 15 颗常规声音豆）以及 **暗处黑光**（当中心 ≥80% 像素 `max(R,G,B) ≤ 27` 时，单次点击「抓夜空」直接揭晓第 16 颗隐藏彩蛋「暗夜星尘」，无需抓第 2 色与摇晃）。
3. **物理摇晃 + 触屏兼容 + 防卡死 & A 键纯净化**：
   - 抓满 2 色进入「摇一摇瓶子！」阶段：支持真机加速度计摇晃 3 下（`devicemotion` 合加速度 > 13）**或**轻点屏幕瓶子 3 下，同时保留 `3 秒` 无操作自动合成兜底，确保低龄儿童零卡死；
   - **与 M13 保持一致，右上物理 A 键在调音瓶内不做抓色/摇晃/开故事快捷键**（防与 AI 语音键心智混淆）；侧边 B 键单按随时退出/返回。
4. **能量共享与隐私最小化**：合成声音豆共享花园探索 **`+10⚡ × 2`** 能量池（严守全机 `50⚡` 日上限）；受家长端「允许设备拍照」总控（关闭即提示「相机休息啦」并停镜头）；「视角相册留存」默认关闭，不保存抓色照片。

---

## 2. 纯真相机抓色与摇晃合成闭环

![M14 彩虹调音瓶纯真相机抓色与合成闭环](./assets/m14/m14-sound-bottle-flow.svg)

### 2.1 实景像素采样算法（`device/sound-bean-camera.js`）
- **采样频率与区域**：相机 `live` 后每 `45ms` 从视频中心裁切 `32×32` 像素块调用 `sampleBeanColor(rgba)`；
- **6 色判定规则**：
  1. 单个像素 `max(r, g, b) ≤ 27` 计入 `dark`；若 `dark ≥ 80%`，整帧直接判为 **`dark`（夜空）**；
  2. 饱和度较低（`(max - min) / max < 0.2`）计入 **`white`（白）**；
  3. 其余按色相 `hue` 区间归类：`[306°, 360°) ∪ [0°, 31°)` → **`red`（红）**；`[31°, 76°)` → **`yellow`（黄）**；`[76°, 173°)` → **`green`（绿）**；`[173°, 306°)` → **`blue`（蓝）**；
  4. 取亮色像素票数最高者作为当前实时颜色，动态驱动外环光晕 `--ring` 与中心光圈文案（`抓红光 / 抓黄光 / 抓蓝光 / 抓绿光 / 抓白光 / 抓夜空`）。

### 2.2 端到端交互状态机（`device/sound-bean-round.js` & `device/sound-bean.js`）

| 阶段（`phase`） | 屏幕呈现 | 触发动作 | 听觉与触觉反馈 |
| :--- | :--- | :--- | :--- |
| **`capture`（未就绪/关权限）** | 关拍照显「相机休息啦」；加载显「正在打开相机…」；失败显「相机暂时打不开 + 重新打开相机」 | 点「重新打开相机」重试，B 键退出 | 关拍照播报「相机现在休息啦，请爸爸妈妈打开拍照权限」 |
| **`capture`（实时抓色）** | 全圆实景视频 + 动态外圈色环 + 顶部「抓第 1/2 个颜色」+ 中央抓色光圈 + 底部 2 槽色珠托盘 | 触屏点中央光圈抓取（**A 键不响应**） | 清脆高频音 `1150Hz` + `17ms` 轻震 + 色珠掉落动画；第 1 色播报颜色夸奖 |
| **`mix`（摇晃合成）** | 旋转轨道 + 含 2 颗色珠的晃动瓶子 + 「摇一摇瓶子！」+ 3 颗进度圆点 | 真机摇晃 3 下 / 轻点瓶子 3 下 / 3 秒自动兜底 | 每次摇晃升调三角波（`510/630/750Hz`）+ `30ms` 震动 |
| **`reveal`（2.5s 揭晓）** | 声音豆图标飞向波波怀中欢呼 | 自动过渡（2.5 秒） | 立即播放对应拟音 `assets/sound-beans/<id>-fx.m4a` |
| **`reward`（结果结算）** | 声音豆大徽章 + 名称 + `新收集 N/15 · ⚡ +10` + 底部 `▶ 听故事` + 右上 `↻` 再调一瓶 | 点 `▶ 听故事` 进试听；点 `↻` 重新开镜；B 键退出 | 语音夸奖并引导听专属短故事 |
| **`story`（故事试听）** | 声音豆图标 + 故事名 + 进度条 + 时长 + 暂停/播放主圆键 | 触屏播放/暂停，B 键返回结果页 | 播放 `assets/sound-beans/<id>.m4a`，每 5 秒累计收听时长 |

---

## 3. 15+1 声音豆全配方与家长端同步

![M14 5 色两两组合 15+1 声音豆配方与家长端同步](./assets/m14/m14-recipe-matrix-and-parent.svg)

### 3.1 离线存储与联网补传（`shared/sound-bean.js`）
- 每次合成立即调用 `collectBean()` 落盘 `kidbuddy.sound-bean.event.<id>`（记录时间、配方 ID、抓取颜色、同步标记与收听秒数）；
- 若当时 4G 流量年卡过期（`online: false`），先记 `synced: false` 保留在设备端图鉴；一旦 4G 恢复在线，`tick()` 自动调用 `syncBeans()` 将离线收集记录与累计收听时长完整同步至家长端；
- 仅当家长主动在「我的 → 隐私与拍照权限」开启「视角相册留存」时，才在抓色瞬间截取 `160×160` JPEG 存入 `kidbuddy.sound-bean.photo.<id>` 并在家长端详情抽屉展示「孩子的视角」。

### 3.2 家长端「守护 → 探索图鉴」呈现（`phone/sound-bean.js`）
- **折叠卡首页摘要**：实时展示今日最新声音豆与收听时长（例如 `今天，宝贝用红色和蓝色收集了「呜哇消防铃」，还听了 1 分钟《勇敢消防车大冒险》。`）；
- **声音豆 Tab**：顶部显示 `声音豆 (N/15)`，下方 15 宫格展示常规声音豆；当孩子解锁「暗夜星尘」后，底部额外显露「隐藏彩蛋」专格；
- **声音豆详情抽屉**：展示声音豆大图标、对应故事名、原生本地 `<audio>` 播放器试听以及「孩子的视角」隐私状态/实拍图。

---

## 4. 代码映射与验收自检

| 领域 | 核心文件 | 关键符号 |
| :--- | :--- | :--- |
| 15+1 配方定义、持久化与联网补传 | [shared/sound-bean.js](file:///Users/xmly/Desktop/kidbuddy-5.0/shared/sound-bean.js) | `beanColors` / `beanRecipes` / `beanRecipe` / `collectBean` / `noteBeanListening` / `syncBeans` |
| 真相机 32×32 HSV 采样（零 Mock） | [device/sound-bean-camera.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/sound-bean-camera.js) | `sampleBeanColor` / `createBeanCamera` |
| 抓色、摇晃、拟音揭晓与故事状态机 | [device/sound-bean-round.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/sound-bean-round.js) | `createBeanRound` / `capture` / `mix` / `reveal` / `startStory` |
| 圆屏视图渲染与 A 键屏蔽 | [device/sound-bean.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/sound-bean.js) · [device/sound-bean.css](file:///Users/xmly/Desktop/kidbuddy-5.0/device/sound-bean.css) · [device/device.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/device.js) | `captureView` / `fallbackView` / `reward` / `player` / `bookView` |
| 家长端探索图鉴与详情抽屉 | [phone/sound-bean.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/sound-bean.js) | `mountSoundBeanParent` / `showItem` |
