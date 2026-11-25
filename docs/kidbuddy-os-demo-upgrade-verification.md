# KidBuddy OS 5.0 Demo 升级验收记录

测试从 `interaction.html` 进入，通过同源 iframe 操作圆屏和家长端。每阶段独立启动仓库的 Python 服务，并使用隔离的浏览器资料。默认端口 62528 已有本仓库的服务，阶段测试使用 62529。

## 第 6 节逐项结果

| 阶段 | 验收项 | 实测结果 |
| --- | --- | --- |
| 1 | 限免不过期 | 在「VIP 已到期」场景核对双端限免标记，设备点播及家长投播《动物的100个秘密》第 3 集均成功。 |
| 1 | 互动剧场按键、音画与投播 | 从设备「爱探索」打开剧场，点屏内路线卡选路，从封面、分支或结局按 B 或 Esc 返回「爱探索」。三章分支和催促提示调用新版 TTS，结局继续使用原录音。家长「故事」页仍可搜索并免费投播。 |
| 1 | 爱探索六个直接入口 | 拍照识图、彩虹调音瓶子、探索图鉴、互动剧场、种子旅行和职业道具以两列三排同屏展示。逐项点击进入并返回成功，种子旅行直达蒲公英场景。另以 390 和 1450 像素宽的浏览器视窗核对了六张卡片的四角与文本边界。 |
| 2 | 统一成长账本与探索图鉴 | 分别实测新配方 +8 分、重复配方 +3 分及 1 豆、刷牙 +8 分及 2 豆、吹乌云 +5 分及 1 豆、新结局 +10 分及 2 豆。旧结局与历史重复豆迁移幂等。设备和家长图鉴同步，三标签切换后按一次 B 可回到探索、关系页或调音瓶。 |
| 3 | 故事页晚安卡 | 从故事页打开「我的」晚安抽屉，保存新的时间后回到故事页，卡片显示更新后的计划。 |
| 3 | 隐私、主动陪伴、VIP 提醒 | 从图鉴进入隐私抽屉，调整相册留存。离线切换拍照与主动陪伴后，重连收到两项设备回执。主屏静置 31.5 秒未出现闲置邀请。到期态点播锁定集，关闭提醒时消息页未新增提醒，重新开启后新增一条。 |
| 4 | 种子旅行与做客朋友 | 连续七次出发，覆盖六个家园，回访按重复奖励计账。回信使用角色音调，推荐按钮可起播。邀请后主屏显示做客徽章。从啵啵切换到客人，仍可接着上文问「他师父呢」，亲密度记入同一账本。家长端同步显示家园收藏和到访动态。 |
| 5 | 能量豆消耗 | 从 48 分、118 分喂养均扣 2 豆并加 5 分，触发对应升级原画。实测 3、5、8 豆三档价格、重复穿戴、余额不足及每日喂养上限。主屏、关系页、家长余额和刷新后的穿戴状态一致。 |
| 6 | 真相机识图 | 完整 Chrome 在浏览器测试摄像头上打开视频轨道。拍霸王龙后朗读科普、点亮知识卡、同步家长动态，并可继续追问或进入关联专辑。启用留存时图像为 160×160 JPEG，关闭留存、识别中撤回留存及无摄像头时均未存图。「看不清」不计奖。 |
| 6 | 语音直切英语陪练 | 从「跟我练英语」进入，多轮英文输入调用 en-US 朗读。验证了「说中文」、按钮切回及没有独立英语图标。 |
| 6 | 边听边问与听后轻闯关 | 实际播放《十万个为什么》第 1 集超过 10 秒，按 A 出现与已听片段相符的提问和重听建议，返回后继续原进度。普通播放自然结束后可错答重选，答对加 5 分、1 豆并进入下一集。同一录音在晚安仪式自然结束时没有弹题。 |
| 7 | 今日轨迹与内容白名单 | 定位详情可切换实时位置与今日轨迹，路线含四个地图点，时间轴显示 07:50、08:15、16:10 和最新上报。未绑定时显示空态。白名单开启时空选无法保存，离线勾选两类、刷新家长端再重连，可收到「设备已生效」回执。设备目录只显示所选分类，语音和家长投播被拒时均说明白名单原因。重新扫码绑定后设置自动下发。 |
| 7 | 布景与重置 | URL 和顶部按钮均可载入 56 分、6 豆、三类图鉴及当日动态，重复布景结果一致。实测模拟未绑定、恢复出厂、重置演示数据及 `?play=1` 六项玩法入口。恢复出厂清理设备侧数据并保留家长账号设置，全量重置清理两侧数据和旧版兼容键。浏览器未报告脚本错误或未登记协议。 |

## 全局约束与测试范围

- 按 Phase 1 → 7 顺序实施。每阶段启动 `python3 dev-server.py 62529`，从联动页面走查当期条目后进入下一阶段。最终树重新走查了两个 Wave 的 13 项。在默认 62528 的联动入口也复跑了 Phase 7 的轨迹、白名单、布景、重置和玩法入口。
- 五个一级频道保持原有顺序。实测左右方向键切换、B 与 Esc 返回、习惯倒计时暂停和恢复、长按 B 三秒开关机、A+B 两秒进入 SOS。会员二维码可挡住快捷设置，来电可打断会员页，SOS 退出可恢复原层，低优先级庆祝在高层结束后恢复。
- 在同源 iframe 中实际核对回执、两端图鉴、时间线和余额。对旧账本重复迁移、跨日奖励、同题重复答对、余额不足等边界另做检查。白名单按规范建议放行免费互动剧场。
- 播放《十万个为什么》期间移除科普分类，设备在第 1 秒暂停。再次点击播放可见白名单提示，1.4 秒后进度仍为第 1 秒，随后免费剧场投播成功。听后闯关页停留 2.3 秒，跨过两次播放器定时刷新，仍可作答并进入下一集。
- 按最新入口调整，在 62528 复测了返回路径。从「爱探索」进入剧场、种子旅行或职业道具，短按 B 和 Esc 均返回探索页。从 `?play=1` 进入剧场、吹气魔法或职业道具，返回时回到玩法合集。从图鉴结局卡打开剧场，再按 B 可回到原卡。设备「找故事」中已移除剧场入口，家长在 VIP 到期时仍可免费投播。
- 媒体测试使用完整 Chrome、浏览器测试摄像头和本地音轨。「霸王龙」等识别结果来自演示物体库，实际预览、取帧、缩略图和视频轨道释放走浏览器媒体接口。英语流程使用可重复的识别转写和文本输入，核对了浏览器朗读的语言。今日轨迹使用演示位置。
- 静态检查覆盖 91 个 JavaScript 文件、271 处相对模块引用和入口的两个内联脚本。Python 语法及 `git diff --check` 通过。

## 修改文件清单

共 63 个文件，其中修改 58 个，新增 5 个。

### 设备脚本（26）

- [device/camera-art.js](../device/camera-art.js)
- [device/companion-progress.js](../device/companion-progress.js)
- [device/companion-view.js](../device/companion-view.js)
- [device/config.js](../device/config.js)
- [device/device.js](../device/device.js)
- [device/live-camera.js](../device/live-camera.js)（新增）
- [device/narration.js](../device/narration.js)
- [device/navigation.js](../device/navigation.js)
- [device/play-family.js](../device/play-family.js)
- [device/play-magic.js](../device/play-magic.js)
- [device/play-room.js](../device/play-room.js)
- [device/play-theatre-story.js](../device/play-theatre-story.js)
- [device/play-theatre.js](../device/play-theatre.js)
- [device/sound-bean-camera.js](../device/sound-bean-camera.js)
- [device/sound-bean-round.js](../device/sound-bean-round.js)
- [device/sound-bean.js](../device/sound-bean.js)
- [device/sound-cards.js](../device/sound-cards.js)
- [device/system-controller.js](../device/system-controller.js)
- [device/system-view.js](../device/system-view.js)
- [device/voice-input.js](../device/voice-input.js)
- [device/voice-intents.js](../device/voice-intents.js)
- [device/voice-output.js](../device/voice-output.js)
- [device/voice-stories-extra.js](../device/voice-stories-extra.js)
- [device/voice-stories.js](../device/voice-stories.js)
- [device/voice-view.js](../device/voice-view.js)
- [device/world-library.js](../device/world-library.js)

### 设备界面与样式（9）

- [device/camera.css](../device/camera.css)
- [device/children-library.css](../device/children-library.css)
- [device/companion.css](../device/companion.css)
- [device/content-access.css](../device/content-access.css)
- [device/play-magic.css](../device/play-magic.css)
- [device/play-theatre.css](../device/play-theatre.css)
- [device/view.inc](../device/view.inc)
- [device/voice-chat.css](../device/voice-chat.css)
- [device/voice-player.css](../device/voice-player.css)

### 家长端脚本（9）

- [phone/content-settings.js](../phone/content-settings.js)
- [phone/guard-timeline.js](../phone/guard-timeline.js)
- [phone/guard.js](../phone/guard.js)
- [phone/mine-settings.js](../phone/mine-settings.js)
- [phone/mine.js](../phone/mine.js)
- [phone/onboarding-account.js](../phone/onboarding-account.js)
- [phone/parent-bridge.js](../phone/parent-bridge.js)
- [phone/parent-commands.js](../phone/parent-commands.js)
- [phone/sound-bean.js](../phone/sound-bean.js)

### 家长端界面与样式（6）

- [phone/content-settings.css](../phone/content-settings.css)
- [phone/guard.css](../phone/guard.css)
- [phone/sound-bean.css](../phone/sound-bean.css)
- [phone/views/content-settings.inc](../phone/views/content-settings.inc)
- [phone/views/guard.inc](../phone/views/guard.inc)
- [phone/views/shell.inc](../phone/views/shell.inc)

### 共享数据与协议（10）

- [shared/content-whitelist.js](../shared/content-whitelist.js)（新增）
- [shared/demo-reset.js](../shared/demo-reset.js)
- [shared/demo-stage.js](../shared/demo-stage.js)
- [shared/device-controls.js](../shared/device-controls.js)
- [shared/growth-ledger.js](../shared/growth-ledger.js)（新增）
- [shared/guard-activity.js](../shared/guard-activity.js)
- [shared/ip-friends.js](../shared/ip-friends.js)（新增）
- [shared/notify-settings.js](../shared/notify-settings.js)
- [shared/protocol.js](../shared/protocol.js)
- [shared/sound-bean.js](../shared/sound-bean.js)

### 入口与文档（3）

- [README.md](../README.md)
- [docs/kidbuddy-os-demo-upgrade-verification.md](./kidbuddy-os-demo-upgrade-verification.md)（新增）
- [interaction.html](../interaction.html)
