# M13 · 拍照识物 & 拍照识单词（真相机闭环）

> **所属板块**：板块 E · 波波的花园（第 1 模块）  
> **文档状态**：🟢 已对齐并完成 Demo + PRD + SVG  
> **关联模块**：[M05 · 陪伴关系与 50⚡ 能量账本](./M05-companion-energy-and-wardrobe.md) · [M06 · 探索图鉴（3 张拍照知识卡）](./M06-explore-encyclopedia.md) · [M09 · 英语陪练（ABC 练一句承接）](./M09-english-practice.md)

---

## 1. 模块目标与核心原则

M13 定义「波波的花园」2×2 探索矩阵中的两大视觉交互能力——**「拍照识物」**与**「拍照识单词」**，覆盖真相机实景取景、快门与物理键边界、双模式分流识别结果、图鉴与能量值入库，以及家长端「隐私与拍照权限」双层管控与「今天」时间线联动。

### 0–1 已锁定四大产品原则
1. **双模式差异化闭环（零按钮重复）**：
   - **拍照识物（`object`）**：拍完按 4 档分龄播报科普知识；底部提供 **`🎤 问一问`**（带预设追问进 AI 对话）+ **`▶ 听故事`**（直通关联科普/绘本专辑），右上角提供 **`📷 再拍一张`** 图标。
   - **拍照识单词（`word`）**：拍完首播即走英文单词跟读教学（`英文 → 中文释义 → 跟我读一遍`）；底部去重为 **`🔊 听发音`** + **`ABC 练一句`**（带当前识别单词直接跳入 M09 英语陪练对话，按年龄自动走双语接力或全英造句），右上角保留唯一 **`📷 再拍一张`** 图标。
2. **圆屏统一清晰矢量插画 + 实拍图隐私最小化**：1.4 寸圆屏结果页**统一展示清晰矢量科普插画**（防小圆屏逆光糊图，且与 M06 探索图鉴风格统一）；真相机截取的 `160×160` 实拍缩略图仅在家长主动开启「视角相册留存」（默认关闭）后，才保存并展示于家长端「守护 → 今天」详情抽屉中。
3. **物理键纯净化（A 键不做快门）**：相机页**仅保留底部波波黄触屏大快门键**触发拍照；**右上橙色物理 A 键在相机页不做快门**（避免与 AI 语音键心智混淆，严守 M02/M07 的 A 键限定场景铁律）；单按侧边 B 键退出结果页或退出相机返回花园。
4. **硬件与权限四重护栏**：家长关闭「允许设备拍照」立即强退相机并拦截入口；无 4G 流量统一提示「流量年卡已过期，请让爸爸妈妈在 App 充值续费哦」；电量 `≤ 10%` 提示「先充会儿电再拍吧」；有效识别共享花园探索能量池 **`+10⚡ × 2`**（严守全机 `50⚡` 日上限）。

---

## 2. 双模式真相机闭环流程图

![M13 拍照识物与拍照识单词真相机闭环](./assets/m13/m13-camera-dual-mode-flow.svg)

### 2.1 真相机取景与回退机制（`device/live-camera.js`）
- **实机取景**：进入 `camera` 模式后调用 `navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })`，视频流全圆裁切铺满取景框，叠加四角对焦框与中心 `＋` 准星。
- **自动回退**：若环境无摄像头或用户拒绝权限，`kind` 转为 `unavailable`，取景框自动展示柔和漂浮的矢量物体插画，确保原型与异常态均可流畅演示。
- **及时释放轨道**：离开相机页、切后台（`document.hidden`）、息屏/关机或触发结果叠层后，立即停止并释放 `MediaStreamTrack`，避免持续耗电与隐私占用。
- **快门与识别时序**：点击底部波波黄触屏快门键 → 立即进入 `shooting`（白屏闪光动画 `400ms` + 胶囊「咔嚓！」）→ 自动进入 `recognizing`（`1200ms` + 旋转加载胶囊「让我看一看…」）→ 弹出 `camera-result` 结果叠层并同步触发朗读、入库与家长端记录。

### 2.2 识别词库与图鉴 / 故事映射（`device/camera-art.js` & `device/sound-cards.js`）

| 识别对象 | 中文 / 英文 | 关联图鉴卡片 | 识物追问（`问一问`） | 关联推荐专辑（`听故事`） |
| :--- | :--- | :--- | :--- | :--- |
| `dino` | 霸王龙 / `Tyrannosaurus` (`T-Rex`) | `dinosaur`（动物声音卡） | 霸王龙为什么前爪很短？ | 《动物的100个秘密》 |
| `apple` | 苹果 / `Apple` | `apple`（拍照知识卡 1/3） | 切开的苹果为什么会变色？ | 《十万个为什么》 |
| `dog` | 小狗 / `Dog` | `dog`（拍照知识卡 2/3） | 小狗为什么喜欢闻来闻去？ | 《动物的100个秘密》 |
| `book` | 图画书 / `Picture book` (`Book`) | `book`（拍照知识卡 3/3） | 图画书里的图画有什么秘密？ | 《睡美人》 |
| `unclear` | 我没看清（兜底态） | 无（不入库、不发能量） | 无（单键「再拍一张」） | 无 |

---

## 3. 隐私护栏、4 档分龄与家长端同步

![M13 隐私护栏、4 档分龄讲解与家长端双模同步](./assets/m13/m13-privacy-and-parent-sync.svg)

### 3.1 家长端「隐私与拍照权限」双层管控（`phone/mine-settings.js`）
- **允许设备拍照（默认开启）**：关闭后向设备下发 `camera: false`，设备端实时强退正在取景的相机、清空被通话/消息挂起的 `camera-result` 叠层，并在点击花园拍照卡片时轻提示「家长关闭了拍照」。
- **视角相册留存（默认关闭）**：仅当「允许设备拍照」开启时可勾选；关闭状态下 `shoot()` 完全不调用 `camera.photo()` 截帧，且 `rememberCameraDiscovery()` 强制置 `photo: null`，实现端侧零留图。

### 3.2 家长端「守护 → 今天」双模式记录（`phone/guard-timeline.js` & `phone/guard.js`）
- **拍照识物条目**：时间线标题 **`拍照识物`**，摘要 `认出了 霸王龙 · Tyrannosaurus`；点击打开「拍照识物」详情抽屉，展示科普讲解文案、开启相册时的实拍小图及一键 **`去投播《关联专辑》`** 按钮。
- **拍照识单词条目**：时间线标题 **`拍照识单词`**，带薄荷蓝 **`ABC 识单词`** 徽标，摘要 `认出了 Apple · 苹果`；点击打开「拍照识单词」详情抽屉，同样支持查看释义与一键跳转关联专辑。
- **衔接 M09「ABC 练一句」**：孩子在识单词结果页点击 `ABC 练一句` 后，设备自动切入 `chat` 并置 `englishMode = true`（0–6 岁双语接力朗读 `It is a Apple! 这是苹果，跟我读一遍…`；6–12 岁全英造句引导），产生的对话同步带 `ABC 英语陪练` 标签写入家长端守护日报。

---

## 4. 异常与边界处理清单

| 异常场景 | 拦截时机 | 设备端表现 | 是否消耗能量/入图鉴 |
| :--- | :--- | :--- | :--- |
| 家长关闭「允许设备拍照」 | 点花园入口 / 语音唤起 / 拍照中途收到指令 | Toast「家长关闭了拍照」；若在相机页立即退出 | 否 |
| 设备电量 `≤ 10%` | 点花园拍照入口 | Toast「先充会儿电再拍吧」 | 否 |
| 4G 流量年卡已过期 | 按快门或识别完成校验 `state.device.network` | 退出相机并 Toast「流量年卡已过期，请让爸爸妈妈在 App 充值续费哦」 | 否 |
| 上课禁用 / 每日时长用完 | 任意相机入口或快门 | 走全局 `blocked()` 轻拦截提示 | 否 |
| 识别模糊（`unclear`） | 识别返回 `unclear` | 弹出「我没看清」+ 分龄重拍指引 + 单键「再拍一张」 | 否 |
| 相机页误按右上 A 键 | 任意取景/结果态 | 无反应（仅底部触屏快门可拍照，防与 AI 语音键心智混淆） | 否 |
| 识物/识单词点「问一问 / ABC 练一句」但家长关闭 AI 对话 | 结果页点击动作键 | 弹出全局「家长关闭了 AI 对话」提示 | 否 |

---

## 5. 代码映射与验收自检

| 领域 | 核心文件 | 关键符号 |
| :--- | :--- | :--- |
| 真相机流与截帧 | [device/live-camera.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/live-camera.js) | `createLiveCamera` / `start` / `stop` / `photo` |
| 词库、4 档分龄文案与矢量插画 | [device/camera-art.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/camera-art.js) · [device/sound-cards.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/sound-cards.js) | `cameraItems` / `cameraArt` / `soundCards` |
| 拍照状态机、双模首播与权限强退 | [device/system-controller.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/system-controller.js) | `openCamera` / `shoot` / `replayCameraExplanation` / `setCameraEnabled` / `followDiscovery` |
| 取景与双模式结果页渲染 | [device/system-view.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/system-view.js) · [device/camera.css](file:///Users/xmly/Desktop/kidbuddy-5.0/device/camera.css) | `renderCamera` / `renderCameraResult` / `camera-practice-word` |
| A 键边界与「ABC 练一句」联动 | [device/device.js](file:///Users/xmly/Desktop/kidbuddy-5.0/device/device.js) | `allowAKeyHere` / `onCameraAsk` / `onCameraPracticeWord` / `onCameraStory` |
| 家长端隐私管控与时间线双模展示 | [phone/mine-settings.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/mine-settings.js) · [phone/guard-timeline.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/guard-timeline.js) · [phone/guard.js](file:///Users/xmly/Desktop/kidbuddy-5.0/phone/guard.js) | `privacy` / `openCameraRecord` / `ABC 识单词` |
