# KidBuddy 5.0 · 项目级工程与协作规范（AGENTS.md）

> 本文件基于 `project-engineering-spec` 结合 `kidbuddy-5.0` 仓库现状裁剪生成，**优先级高于全局默认工程建议**。
> 产品规格与模块交接上下文同时参见 [docs/prd/HANDOFF.md](./docs/prd/HANDOFF.md) 与 [docs/prd/README.md](./docs/prd/README.md)。

---

## 0. 项目速览

- **项目形态**：KidBuddy 5.0 双端交互原型（1.4 寸圆屏儿童陪伴硬件设备 + 嵌入喜马拉雅儿童 App 的家长端），在浏览器同一页面中通过 `postMessage` 与 `localStorage` 双向联动。
- **语言 / 技术栈**：
  - 前端：原生 HTML5 + CSS3 + ES Modules（`type="module"`，零构建、零 npm 第三方依赖，仅内置 `shared/vendor/qrcode-generator.mjs`）。
  - 本地服务与静态构建：Python 3 标准库（`dev-server.py`，无第三方 Python 依赖），部署配置见 `vercel.json`。
- **包管理与锁文件**：无（纯标准库与原生浏览器运行；新增外部依赖前须先向维护者确认）。
- **常用命令**：
  - 本地预览：`python3 dev-server.py`（默认 `http://127.0.0.1:62528/interaction.html`，`Cache-Control: no-store` 改完刷新即生效；macOS 也可双击 `start.command`）
  - 静态部署构建：`python3 dev-server.py --build`（生成 `.vercel/output`）
  - JS 语法检查：`find device phone shared -name '*.js' -not -path '*/vendor/*' -print0 | xargs -0 -n1 node --check`
  - Python 语法检查：`python3 -m py_compile dev-server.py`

---

## 一、架构分层与目录约定

### 1.1 仓库目录结构

```text
interaction.html         # 唯一对外页面入口：承载双端 iframe 壳层与顶部联调工具栏
dev-server.py            # Python 本地无缓存静态服务 & Vercel 静态构建器（维护 PUBLIC_DIRS / FRAME_VIEWS）
vercel.json              # Vercel 构建入口配置
device/                  # 设备端（1.4 寸圆屏硬件模拟）：view.inc、状态机、硬件按键、音频/语音/相机/玩法模块与样式
phone/                   # 家长端（390×844 移动端）：views/*.inc、守护/故事/我的/消息/会员/绑定模块与样式
shared/                  # 跨端共享层：消息协议白名单、成长账本、VIP 商业化存储、31 IP 目录、白名单、演示布景/重置、基础样式
assets/                  # 静态图片、音视频资源
docs/                    # 模块化 PRD（docs/prd/M01–M21、HANDOFF.md）与架构/重构规格文档
```

### 1.2 依赖方向与通信边界

- **单向依赖**：`interaction.html` / `phone/` / `device/` → `shared/`；`shared/` **严禁**反向依赖 `device/` 或 `phone/` 的 DOM 与业务实现。
- **跨端通信唯一真源**：手机端与设备端之间所有 `postMessage` 消息类型必须统一登记在 `shared/protocol.js`（`DEVICE_COMMANDS`、`PHONE_EVENTS`、`DEVICE_REPLIES`、`DEVICE_UI_EVENTS`、`PHONE_RELAY`、`DEVICE_REPLY_RELAY`、`HOST_EVENTS`），禁止在联调页、家长端或设备端私自散写未登记的消息类型。
- **概念展示**：首次无家庭存档时自动布景，显式空白与扫码入口优先。八个亮点场景由 `SHOWCASE_SCENES` 限定，联调页通过 `device-showcase`、`phone-open-secret-dialog` 和 `device-presentation` 驱动场景与投屏。演示命令仅由同源父页面下发。
- **服务端与静态部署一致性**：新增页面视图（`.inc`）或公开静态目录时，必须同步更新 `dev-server.py` 中的 `FRAME_VIEWS` / `PUBLIC_DIRS`，确保本地服务与 `python3 dev-server.py --build` 产物行为完全一致。
- **首屏与缓存**：本地直接读取源文件并禁用缓存。静态构建按视图合并 CSS，通过 import map 复用公共模块和设备工具包，预加载静态依赖，语音索引按需加载。合并范围仅支持无环的具名 `const` 和函数导出。HTML 每次重新验证，`_bundles/` 内容哈希文件缓存一年，`assets/` 缓存 7 天，`device/`、`phone/`、`shared/` 缓存 1 小时。发版前检查静态构建的资源路径和冷加载请求，默认仅挂载守护页，其他家长端子页首次进入时挂载。
- **语音播放**：共用 `shared/speech-voice.js`，优先命中 `shared/voice-manifest.js`、`assets/tts/` 或指定录音。改台词须同步索引及 24 kHz 单声道 AAC。重录故事须按实测时长更新分段及播放器缓存版本。仅 localhost 和 127.0.0.1 可对未命中文本调用 `GET /api/tts`（可选 `edge-tts` CLI，300 字、10 秒超时、64 条内存缓存）。静态部署不依赖该服务，浏览器语音仅作末级兜底。
- **状态存储隔离**：跨 iframe 共享状态通过 `shared/` 下的 store 模块读写 `localStorage` 与监听 `storage` 事件，不得在业务视图中直接硬编码其他模块的 storage key。

### 1.3 设计原则与重构边界

- **增量遵循 SOLID**：新增或拆分模块时遵循单一职责，建议单个函数 ≤ 40 行、单文件保持高内聚；`device/device.js`、`device/system-controller.js` 等存量核心文件采用外科手术式局部修改，**不擅自顺手大规模重写**。
- **耦合预警**：新增独立功能时优先扩展独立小模块（参考 `device/play-*.js`、`shared/*.js`），避免继续向核心巨石文件堆砌无关分支。
- **产品铁律红线**：所有交互与视觉改动必须遵守 `docs/prd/HANDOFF.md` 第 2 节已锁定铁律（1.4 寸圆屏可读性、全屏无内嵌 `<` 返回键统一走侧边 B 键、A 键严格限定于 `home`/`first-meet`/`album`/`story`/`chat`、真实硬件优先、区分「设备未开机」与「4G 流量年卡已过期」）。

---

## 二、编码与命名约定

### 2.1 命名规范

- **JavaScript（`device/`、`phone/`、`shared/`）**：
  - 变量与函数：`camelCase`，函数名采用**动词 + 名词**（如 `syncConnection`、`renderGuardTimeline`），禁止 `data`、`temp`、`info` 等无意义命名。
  - 类 / 构造函数：`PascalCase`。
  - 常量：`UPPER_SNAKE_CASE`，避免魔法数字（超时、限额、状态阈值须具名化）。
  - 文件名：`kebab-case`（如 `growth-ledger.js`、`content-settings.css`）。
- **Python（`dev-server.py`）**：
  - 变量、函数与参数：`snake_case`；模块级常量：`UPPER_SNAKE_CASE`；类名：`PascalCase`。
- **CSS**：
  - 优先复用 `shared/kidbuddy.css` 及各模块既有的 CSS 变量与类名前缀（如 `.kb-*`、`.catalog-*`、`.host-back-*`），保持暖米白家长端画布（`#F6F6EF`）与深色设备卡片体系一致。

### 2.2 函数与模块设计

- 函数参数超过 3 个时使用 Options Object（`{ ... }`）封装。
- 异步逻辑统一使用 `async/await`（或清晰的事件回调），避免混用深层 `.then()` 链。
- 纯状态计算（如亲密度、能量值、分龄规则、白名单过滤）与 DOM 渲染解耦，优先放在 `shared/` 或独立纯函数模块中。
- 清理本次改动产生的死代码、无用导入与废弃 CSS 规则；对与当前任务无关的存量疑似废弃文件/代码，先向维护者确认，不擅自删除。

### 2.3 编码红线

- ❌ 禁止空 `catch` 块；至少显式降级处理或给出清晰告警（如 `localStorage` 不可用、音频/相机/麦克风权限受限时）。
- ❌ 禁止在业务逻辑中遗留临时 `console.log` 调试输出；仅保留必要且带 `[kidbuddy]` 前缀的 `console.warn` / `console.error`。
- ❌ 禁止在 `postMessage` 监听中跳过 `event.origin === location.origin` 校验。
- ❌ 禁止引入硬编码密钥、Token 或明文隐私信息；`.env*` 与 `.vercel` 始终保持在 `.gitignore` 中。

---

## 三、错误处理与交互兜底

- **浏览器权限与硬件能力降级**：
  - 相机（拍照识物/识单词/彩虹调音瓶）、麦克风（吹气魔法/按住说话/秘密信号）、音频自动播放均可能被浏览器拦截或设备不可用。
  - 必须在边界层捕获异常并向用户展示**温和、可操作的中文状态提示**，始终保留侧键 B 返回。概念 Demo 允许用户主动选择标明的演示色卡、模拟吹气、示例信件和壳外快捷语料，复用正常结算、播放与同步流程。
- **存储与状态边界**：
  - 读写 `localStorage` 与 `JSON.parse` 必须做防御性解析，遇到损坏数据或隐私模式受限时安全回退默认值，不得阻塞双端启动。
- **跨端命令与超时反馈**：
  - 家长端下发远程控制命令继续复用 `phone/parent-commands.js` 的合并防抖、超时未确认提示与重连补发机制；异常提示必须准确区分「设备未开机」与「4G 流量年卡已过期」。

---

## 四、验证与测试约定

本仓库当前未引入自动化测试框架（禁止擅自引入重型测试/构建框架；如需引入先与维护者确认）。每次代码改动须执行以下最小验证闭环：

1. **静态语法校验**：
   - 修改 JS 后运行：`find device phone shared -name '*.js' -not -path '*/vendor/*' -print0 | xargs -0 -n1 node --check`
   - 修改 `dev-server.py` 后运行：`python3 -m py_compile dev-server.py` 与 `python3 dev-server.py --build`（验证静态构建无报错且 `.vercel` 未被提交）
2. **双端运行时走查**：
   - 启动 `python3 dev-server.py` 打开 `http://127.0.0.1:62528/interaction.html`（及 `?stage=1` 一键布景态）。
   - 检查浏览器控制台无未捕获 `TypeError` / `ReferenceError`、无 404 资源请求、无 `[kidbuddy] ... 收到未登记的消息类型` 告警。
   - 验证改动涉及的手机端 + 设备端联动路径（含未绑定态、已绑定在线态、离线/未开机态及键盘/物理按键交互）。
3. **无障碍与响应式底线**：
   - 所有可交互控件保留清晰的 `:focus-visible`、合理的 `aria-*` 语义与可点击区域；兼顾桌面宽屏与窄屏联动布局，以及 `prefers-reduced-motion: reduce`。

---

## 五、文档同步矩阵

仅同步本仓库实际维护的文档，**不凭空新建未约定的文档文件**：

| 变更类型 | 同步文档 |
| --- | --- |
| 启动方式、联调入口、主要交互能力或架构说明变化 | `README.md` |
| 单模块产品规则、交互流程或文案口径变更 | 对应 `docs/prd/Mxx-*.md` + `docs/prd/HANDOFF.md` |
| 模块交付状态或增删模块 | `docs/prd/README.md` + `docs/prd/HANDOFF.md` |
| 跨端协议或工程约束变化 | `AGENTS.md` + `shared/protocol.js` 头部注释 |

---

## 六、Git 提交规范

使用 Conventional Commits（与本仓库历史提交风格保持一致）：

```text
<type>(<scope>): <简短描述>

[可选正文：说明 why 而非 what；fix 写明根因，refactor 写明改进点]
```

- **常用 `type`**：`feat` | `fix` | `refactor` | `style` | `docs` | `perf` | `build` | `chore`
- **常用 `scope`**（可选）：`device` | `phone` | `shared` | `ux` | `server` | `prd` | `repo`
- 单次提交聚焦清晰目标，提交前确认 `git status` 与 `git diff` 干净，不把 `.DS_Store`、`.env*`、`.vercel` 或临时文件纳入提交。
