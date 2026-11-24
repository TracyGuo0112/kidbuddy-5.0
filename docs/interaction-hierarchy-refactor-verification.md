# KidBuddy 5.0 交互层级重构走查

按[重构规范第 5 节](./interaction-hierarchy-refactor-spec.md)依次完成 Phase 1–5，每阶段在本地 Python 开发服务和独立 Chrome 测试环境中核对第 7 节的对应交互。按最新要求保留现有视觉风格，包括首页分页圆点和「快速演示 ×10」的样式。新增返回键、分页、抽屉和状态角标使用交互所需的布局。

## 分阶段验收

| 阶段 | 实际走查 | 结果 |
| --- | --- | --- |
| Phase 1 · 设备导航 | 解锁后检查五个分页点和爱心按钮的边界，双向滑过五个频道。在有数据和空数据下打开最近收听、我的收藏。检查设置四项和晚安说明。点击各二级页的返回键，从列表按钮起手做横滑与纵滑。从探索和 AI 页拍照，点击识别结果的返回。 | 五页顺序正确，分页与爱心无重叠。列表支持左缘返回和纵向滚动，摄像头结果返回入口页。 |
| Phase 2 · 按键、来源和浮层 | 从首页情境入口、四种聊天语音示例及演示合集进入玩法。走完调音瓶取色、合成、故事、图鉴详情和逐级返回。验证习惯暂停、继续、提前完成、退出确认和长按关机，验证职业道具和剧场触控选项。 | B 和 Esc 按当前层级处理。玩具挑战通过屏内按钮提前完成，长按 B 三秒关机。图鉴返回时仍显示本轮开奖结果。 |
| Phase 2 · 打断与恢复 | 播放专辑时投递定时秘密信号。在会员二维码上实际下拉、按 Esc 和 B。在会员及庆祝状态触发来电和 SOS。 | 正在播放的专辑保持原页，首页出现待拆信封。二维码拦截下拉，Esc 和 B 均先返回权益页。来电和 SOS 优先显示，较低层级在其退出后恢复。 |
| Phase 3 · 家长端与通话 | 在未绑定、已绑定状态切换三 Tab 和旧路由。从头扫码，退回重扫后完成绑定。分别从守护、消息呼出，在故事抽屉和我的页接听设备来电。检查位置、陪伴时刻、声音豆详情及遮罩关闭。 | 绑定进度、底栏和返回来源正确。通话统一使用壳层弹窗，挂断后保留原 Tab 及已打开的故事抽屉。 |
| Phase 3 · 消息与故事 | 混合家长语音、孩子秘密回信和未接电话，核对时间顺序。播放回信、触发和取消 SOS、打开 VIP 提醒。分类浏览故事库，搜索后选集，再退回已滚动的搜索结果。 | 对话流从旧到新，守护和故事的未读数同步更新。结束的 SOS 可收起。故事抽屉恢复关键词、滚动位置和焦点。 |
| Phase 4 · 档案与管控 | 检查全部四档分龄、生日推荐和手动覆写。离线编辑晚安、AI、立即禁用、作息、每日时长、拍照及家庭联系人，再联网。核对页面回执、设备状态和联系人。验证主联系人保护、八人上限、三段作息上限、无效时间和星期校验。 | 修改到达设备，回执更新。离线待发命令经刷新仍可补发，更新同一设置以最后一次选择为准。「不限」能正确覆盖之前的时长上限。 |
| Phase 4 · 我的与沉浸态 | 在绑定和未绑定时访问使用指南、日志、客服、关于和家庭设置，验证清除数据的二次确认和取消。检查五种抽屉深链以及会员页返回，切换来电自动接听和投播自动播放。 | 帮助子页与抽屉正确隐藏并恢复底栏，未绑定的管控项禁用。来电和投播遵循已保存的偏好。 |
| Phase 5 · 布景与重置 | 点击一键布景、两种 VIP 场景、模拟未绑定和重置，分别打开 `?stage=1` 与 `?play=1`。检查双方语音、家庭成员、晚安计划、作息开关和重置后的消息流。 | 场景切换和旧入口可用。布景提供可演示的数据，重置后示例消息清空。六项玩法可从演示入口打开。 |

## 验证环境

浏览器测试使用同源手机及圆屏 iframe、模拟设备按键、键盘和触摸事件。语音指令通过原型自带的语音场景验证，声音豆通过浏览器摄像头测试输入和演示色卡验证。测试在独立浏览器资料中写入和重置数据。检查了模块语法、相对导入、Python 服务语法及 Git 差异格式。

## 改动文件

以下路径均相对于仓库根目录。

### 新增文件

- docs/interaction-hierarchy-refactor-verification.md
- [phone/global-call.js](../phone/global-call.js)
- [phone/mine-settings.js](../phone/mine-settings.js)
- [phone/mine.js](../phone/mine.js)
- [phone/unread-badge.js](../phone/unread-badge.js)

### 修改的圆屏逻辑

- [device/companion-view.js](../device/companion-view.js)
- [device/device.js](../device/device.js)
- [device/navigation.js](../device/navigation.js)
- [device/play-family.js](../device/play-family.js)
- [device/play-magic.js](../device/play-magic.js)
- [device/play-room.js](../device/play-room.js)
- [device/play-theatre.js](../device/play-theatre.js)
- [device/play-weather.js](../device/play-weather.js)
- [device/sound-bean-round.js](../device/sound-bean-round.js)
- [device/sound-bean.js](../device/sound-bean.js)
- [device/system-controller.js](../device/system-controller.js)
- [device/system-view.js](../device/system-view.js)
- [device/utility-view.js](../device/utility-view.js)
- [device/view.inc](../device/view.inc)
- [device/voice-view.js](../device/voice-view.js)
- [device/world-home.js](../device/world-home.js)

### 修改的圆屏布局

- [device/children-library.css](../device/children-library.css)
- [device/companion.css](../device/companion.css)
- [device/home-carousel.css](../device/home-carousel.css)
- [device/play-family.css](../device/play-family.css)
- [device/play-magic.css](../device/play-magic.css)
- [device/play-room.css](../device/play-room.css)
- [device/play-theatre.css](../device/play-theatre.css)
- [device/sound-bean.css](../device/sound-bean.css)
- [device/utility.css](../device/utility.css)
- [device/voice-chat.css](../device/voice-chat.css)
- [device/voice-player.css](../device/voice-player.css)

### 修改的家长端文件

- [phone/content-settings.css](../phone/content-settings.css)
- [phone/content-settings.js](../phone/content-settings.js)
- [phone/family-play.js](../phone/family-play.js)
- [phone/guard.js](../phone/guard.js)
- [phone/messages.js](../phone/messages.js)
- [phone/my-account.css](../phone/my-account.css)
- [phone/onboarding-account.js](../phone/onboarding-account.js)
- [phone/onboarding.css](../phone/onboarding.css)
- [phone/onboarding.js](../phone/onboarding.js)
- [phone/parent-bridge.js](../phone/parent-bridge.js)
- [phone/parent-commands.js](../phone/parent-commands.js)
- [phone/sound-bean.js](../phone/sound-bean.js)
- [phone/views/account.inc](../phone/views/account.inc)
- [phone/views/content-settings.inc](../phone/views/content-settings.inc)
- [phone/views/guard.inc](../phone/views/guard.inc)
- [phone/views/messages.inc](../phone/views/messages.inc)
- [phone/views/shell.inc](../phone/views/shell.inc)

### 修改的联调、共享数据与说明

- [README.md](../README.md)
- [dev-server.py](../dev-server.py)
- [interaction.html](../interaction.html)
- [shared/demo-reset.js](../shared/demo-reset.js)
- [shared/demo-stage.js](../shared/demo-stage.js)
- [shared/interaction.js](../shared/interaction.js)
- [shared/kidbuddy.css](../shared/kidbuddy.css)
- [shared/voice-thread.js](../shared/voice-thread.js)

### 移除的旧页面、样式与通话脚本

- device/activity-pages.js
- device/activity.css
- device/study-view.js
- device/world-home.css
- phone/parent-device.js
