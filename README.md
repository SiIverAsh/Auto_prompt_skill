# Prompt Architect

**简体中文** | [English](README.en.md)

**Prompt Architect** 是一个帮 AI 听懂你真实想法的开源技能（`v1.4.0`，MIT 协议）。

平时跟 AI 对话，我们经常只有个模糊念头，比如：

> 「给我的博客加个评论功能」 / 「我想做一个自动排查 Issue 的 Agent」 / 「弹反手感不好，帮我改一下」

直接把这种话丢给 AI，它往往会瞎猜一通、改出一堆你不想要的东西。装上 **Prompt Architect** 后，AI 会先帮你把需求理清楚——**自己先查项目代码，只问几个最关键的选择题，然后生成一份目标清楚、边界明确、能直接验收的高质量提示词**。

它完全由纯 Markdown 写成，**不需要服务器、不需要额外 API Key，也不绑定某一个工具**，装一次就能在 GitHub Copilot、Claude Code、Cursor、Windsurf、Codex、Gemini CLI、Trae 等主流 AI 编程工具里用。

---

## 一、项目功能

### 1. 它是怎么帮你的？（核心流程）

你只需要用大白话说出想法，Prompt Architect 会按下面 4 步帮你把关：

1. **先看现场，少问废话，还省上下文**
   它会自动看一眼你的项目文件（如 `README`、依赖配置、相关源码）和你的个人习惯；遇到大项目和长文件，会先搜索定位再按行号分段精读，不乱吞整个仓库的 Token。能自己查到的绝不烦你，同时自动跳过 `.env`、密码和私钥。
2. **只问最关键的几道选择题**
   遇到查不到、但又会影响结果的细节，它会把问题合成一轮，**最多出 5 道选择题**，每道题都帮你标好推荐选项和理由。你回一句「`1A 2默认`」就行，不用费劲打字。
3. **自动套模板 + 确定性质检**
   根据你的任务类型挑好合适的结构，把目标、背景、约束、**这次不做什么**和**怎么验收**全写清楚；交稿前还会结合评分表与内置零依赖质检脚本（`lint-prompt.mjs`）排查漏写的验收项、「尽量优化一下」这类空话、残留占位符或意外混入的密钥。
4. **交给你确认，绝不自作主张改代码**
   写好后会把可直接复制的提示词交给你，并给你 4 个选项：
   - `1 直接执行`：觉得没问题，立刻按这份提示词开工
   - `2 保存`：存进你的提示词库，以后方便翻看复用
   - `3 调整`：告诉它哪一块要改，马上出新版
   - `4 改写`：换成英文、转成 GitHub Issue，或改成 Midjourney 等其他工具的格式

### 2. 四种使用模式，按场景随时切换

| 模式 | 什么时候用 | 你怎么说 | 它会怎么做 |
|---|---|---|---|
| **标准（默认）** | 日常写需求、开发功能 | 「帮我写个提示词：给博客加评论」 | 先查项目，只问几个关键选择题，再出完整提示词 |
| **快速** | 需求很简单，或你赶时间 | 「快速生成，别问了：写个赛博朋克头像的 MJ 提示词」 | 跳过提问直接出稿，把帮你想好的默认值写在「假设」里 |
| **深度** | 新项目立项、大改动、重构 | 「深度模式：帮我梳理这个项目的架构和提示词」 | 聊得更细（最多两轮问答），把范围、取舍和风险提前对齐 |
| **优化** | 手里已经有一段不好用的提示词 | 「帮我优化这段提示词：……」 | 绝不直接执行原稿，而是先给原稿打分挑毛病，再输出改写版和改动说明 |

> 如果是在云端 Agent、GitHub Issue 等没法实时对话的环境里，它会自动跳过提问，直接选推荐方案并标上「待确认」。

### 3. 能写哪些类型的提示词？

不止能写普通功能代码，一共内置了 **20 类常见场景**（具体成稿效果可以看 [七个完整示例](skills/prompt-architect/references/examples.md)）：

- **研发与工程**：开发新功能、修 Bug、代码重构、测试补齐（单元 / 集成 / E2E）、性能优化、前端 UI / 交互改版、架构设计 / 技术方案（PRD / RFC）、数据采集与批处理流水线、代码审查、写给云端 Agent / GitHub Issue 的任务单
- **构建 AI 与规则**：从零构建 Agent / 智能体工作流（工具权限边界、记忆策略与安全护栏）、系统提示词（System Prompt）、结构化信息抽取与分类打标
- **通用与创作**：技术调研、写文章 / 邮件、汇报总结与知识库复盘沉淀、数据分析、画图 / 视频生成（适配 Midjourney、Stable Diffusion、GPT-image、即梦、可灵等）、游戏玩法设计、学习讲解

无论是给**当前正在用的 AI 工具**，还是复制去发给**看不到你代码的网页聊天机器人**（如 ChatGPT / Claude 网页版），它都会按对方能看懂的方式来写，中英文都支持。

### 4. 越用越懂你：个人档案与知识库

- **个人档案（`~/.prompt-architect/profile.md`）**：首次安装会自动生成。你可以把常用语言（如 TypeScript / Unity）、开发环境、固定要求（比如「每次写完代码都要带测试命令」）写进去，以后就不用反复交代。
- **挂载笔记库**：如果你用 Obsidian 或本地 Markdown 记笔记，可以把索引路径填进档案里，它只会在需要时翻看相关笔记，不会乱扫整个文件夹。
- **保存历史与自动索引**：选「保存」后会自动存到 `~/.prompt-architect/history/`（如果工具限制访问用户主目录，会自动存到当前项目的 `.prompt-architect/` 下），自动维护 `history/index.md` 目录索引方便以后检索复用，还会帮你把原话里的敏感信息打码。

### 5. 一键安装到 21 种主流 AI 工具（22 个安装目标）

仓库自带 **Node.js** 和 **Bash** 两套安装脚本，不依赖任何第三方 npm 包：

- **默认装哪里**：装到通用目录 `~/.agents/skills`（GitHub Copilot、Codex、Gemini CLI、Cursor、Windsurf 等都能直接读），同时自动识别你电脑上装了哪些独立目录的工具（如 Claude Code、Trae、通义灵码、Qoder 等）并一起装好。
- **自动防重复**：像 Copilot、Codex、Gemini CLI、Cursor 这类会读取通用目录的工具，安装脚本会自动清理它们旧目录里的重复副本，避免你在界面里看到两个一样的技能。
- **安全不误删**：不会覆盖别人的同名目录，不会破坏本仓库，更新和卸载时都会完好保留你的个人档案和历史提示词。

**三步上手：**

```sh
# 1. 把仓库克隆到本地
gh repo clone SiIverAsh/Auto_prompt_skill
cd Auto_prompt_skill

# 2. 运行安装（Windows / macOS / Linux 通用；macOS / Linux 也可用 bash ./install.sh）
node install.mjs

# 如果你会自己改模板，推荐用链接模式，改完仓库里的文件立刻生效：
# node install.mjs --link
```

其他常用命令：

```sh
node install.mjs --list                       # 看看电脑上检测到了哪些工具、装在哪了
node install.mjs --dry-run                    # 先演练一遍，看看会动哪些文件（不真改）
node install.mjs --target cursor,claude-code  # 只装到你指定的工具里
node install.mjs --all                        # 不管装没装，把所有独立目录都装一遍
node install.mjs --uninstall                  # 卸载技能（会保留你的个人档案和历史记录）
```

> 也可以直接用 GitHub CLI 安装：`gh skill install SiIverAsh/Auto_prompt_skill prompt-architect --agent github-copilot --scope user`（只装给 Copilot，和上面脚本二选一即可）。

装好后**重启 AI 工具或新开一个对话**，说一句 `帮我写个提示词：……` 就能开始用了。

---

## 二、文件结构

### 1. 仓库里都有什么？

整个项目非常轻量，核心就是「一份技能说明书 + 几份参考手册 + 自动质检脚本 + 两个安装脚本 + 测试」：

```text
Auto_prompt_skill/
├── LICENSE                                    # MIT 开源许可证
├── README.md                                  # 中文说明文档（就是你现在看的这份）
├── README.en.md                               # 英文说明文档
├── install.mjs                                # 跨平台安装脚本（Node.js 18+）
├── install.sh                                 # macOS / Linux / WSL / Git Bash 安装脚本（无需 Node）
├── .github/
│   └── workflows/
│       └── ci.yml                             # 自动测试配置（在三个系统上跑测试）
├── skills/
│   └── prompt-architect/                      # 技能本体（安装时复制或链接的就是这个文件夹）
│       ├── SKILL.md                           # 总指挥手册：定义 AI 怎么想、怎么问、怎么交稿
│       ├── assets/
│       │   └── profile.template.md            # 个人档案的空白模板
│       ├── scripts/
│       │   └── lint-prompt.mjs                # 零依赖提示词质检脚本（检查占位符、未闭合围栏、密钥等）
│       └── references/                        # AI 按需分段查阅的 5 本参考手册
│           ├── dimensions.md                  # 提问指南：要查哪 12 个方面、怎么出选择题
│           ├── templates-coding.md            # 研发与工程的 10 套模板（含测试、Agent、PRD、UI、批处理等）+ 云端任务单
│           ├── templates-general.md           # 通用与 AI 内容的 10 套模板（含信息抽取、汇报复盘、写作、画图等）
│           ├── rubric.md                      # 质量检查表：8 项打分标准 + 常见雷区清单
│           └── examples.md                    # 7 个不同场景的满分参考样例
└── tests/
    ├── skill.test.mjs                         # 检查文档格式、链接、许可证、版本同步与模板完整性
    ├── lint-prompt.test.mjs                   # 覆盖 E001-E006 / W101-W107 与 CLI 的质检脚本测试
    └── install.test.mjs                       # 测试两个安装脚本的边界场景与 22 个目标双端一致性
```

### 2. 每个文件具体负责什么？

| 文件 | 一句话说明 |
|---|---|
| [SKILL.md](skills/prompt-architect/SKILL.md) | 技能的「大脑」，规定了完整的 7 步流程、大仓库省 Token 策略、安全底线和交付格式 |
| [lint-prompt.mjs](skills/prompt-architect/scripts/lint-prompt.mjs) | 零依赖提示词静态质检器，确定性拦截空章节、残留占位符、未闭合代码块、硬编码密钥与空话 |
| [dimensions.md](skills/prompt-architect/references/dimensions.md) | 教 AI 该从哪 12 个维度挑刺、20 类任务各自最常漏什么、怎么出选择题 |
| [templates-coding.md](skills/prompt-architect/references/templates-coding.md) | 新功能、修 Bug、重构、测试补齐、性能优化、前端 UI 改版、架构 PRD、构建 Agent、数据批处理、代码审查和 Issue 任务单骨架 |
| [templates-general.md](skills/prompt-architect/references/templates-general.md) | 系统提示词、结构化抽取与分类、调研、写作、汇报复盘、数据分析、画图视频、游戏设计和学习的骨架 |
| [rubric.md](skills/prompt-architect/references/rubric.md) | 交稿前的质检标准：8 项打分（每项至少 4/5 分）、13 条雷区排查及完整中英章节标题对照 |
| [examples.md](skills/prompt-architect/references/examples.md) | 7 个从头到尾的示范案例（含中英文、简单/复杂、构建 Agent、写代码、画图、改旧提示词） |
| [profile.template.md](skills/prompt-architect/assets/profile.template.md) | 首次安装时复制到你电脑 `~/.prompt-architect/profile.md` 的初始档案 |
| [install.mjs](install.mjs) / [install.sh](install.sh) | 一键安装、更新、卸载与防重复清理脚本 |
| [skill.test.mjs](tests/skill.test.mjs) / [lint-prompt.test.mjs](tests/lint-prompt.test.mjs) / [install.test.mjs](tests/install.test.mjs) | 自动化测试套件，保障元数据、链接、质检规则与跨平台安装逻辑稳定可靠 |
| [ci.yml](.github/workflows/ci.yml) | 提交代码时自动在 Linux / Windows / macOS 上跑一遍测试 |

### 3. 安装后文件会放到你电脑的哪里？

```mermaid
flowchart LR
  Src[["📦 skills/prompt-architect"]] ==> Inst{"⚙️ install.mjs / .sh<br/>复制或 --link"}
  Inst ==> Uni["⭐ ~/.agents/skills<br/>通用目录（必装）"]
  Inst --> Ded["🎯 10 个专用目录<br/>Claude · Trae · Qoder 等"]
  Inst -. "自动去重" .-> Shared["🧹 11 个共享目录<br/>清理 Copilot / Codex / Cursor 旧副本"]
  Inst -. "首次初始化" .-> State[("🛡️ ~/.prompt-architect/<br/>profile.md · history/")]

  classDef pkg fill:#F5F3FF,stroke:#7C3AED,stroke-width:1.5px,color:#2E1065
  classDef inst fill:#FFFBEB,stroke:#D97706,stroke-width:2px,color:#78350F
  classDef uni fill:#ECFDF5,stroke:#059669,stroke-width:2px,color:#064E3B
  classDef ded fill:#EEF2FF,stroke:#4F46E5,stroke-width:1.5px,color:#1E1B4B
  classDef sh fill:#FFF1F2,stroke:#E11D48,stroke-width:1.5px,stroke-dasharray:4 2,color:#881337
  classDef st fill:#ECFEFF,stroke:#0891B2,stroke-width:1.5px,color:#164E63

  class Src pkg
  class Inst inst
  class Uni uni
  class Ded ded
  class Shared sh
  class State st
```

平时主要会用到下面几个目录（卸载技能时，个人档案和历史记录都不会被删）：

```text
~/.agents/skills/prompt-architect/        # 大多数 AI 工具共同读取的通用目录
~/.<agent>/skills/prompt-architect/       # 独立目录工具的技能位置（如 ~/.claude/skills/）
~/.prompt-architect/
├── profile.md                            # 你的个人偏好档案
└── history/                              # 保存下来的历史提示词与自动维护的 index.md 目录
<你的项目>/.prompt-architect/             # 当工具没权限读用户主目录时的自动备用位置
```

---

## 三、如何优化

### 1. 如果你想「用得更顺手」（立刻就能做）

- **花 2 分钟填好个人档案，少答一半问题**
  打开 `~/.prompt-architect/profile.md`，写上你常用的技术栈、开发环境和固定习惯（比如「不要随便装新依赖」「代码必须附带运行测试的命令」）。你写得越清楚，每次 AI 问你的问题就越少。
- **想改模板？用 `--link` 模式最省心**
  运行 `node install.mjs --link` 安装后，直接修改本仓库里的 [templates-coding.md](skills/prompt-architect/references/templates-coding.md)、[templates-general.md](skills/prompt-architect/references/templates-general.md) 或 [rubric.md](skills/prompt-architect/references/rubric.md)（比如加上团队自己的代码审查规范），改完所有 AI 工具自动生效，不用反复重装。
- **列表里出现两个一样的技能怎么解决？**
  VS Code、Cursor 除了读通用目录，还会顺带读 `~/.claude/skills`；Junie / Qoder CLI 也有类似情况。运行 `node install.mjs --list` 看一下哪两处装重了，用 `node install.mjs --uninstall --target claude-code`（换成重复的那个 ID）删掉多余副本，以后更新只跑 `node install.mjs --target universal` 就清净了。
- **把不好用的旧提示词拿来「翻新」或跑静态质检**
  手头有以前写过、但 AI 老是理解跑偏的提示词，直接发「帮我优化这段提示词：……」即可重塑；也可以本地运行 `node skills/prompt-architect/scripts/lint-prompt.mjs 你的提示词.md` 直接给手写提示词做静态体检。

### 2. 如果你想「一起改进这个项目」（后续升级方向）

从当前代码看，这个项目还有 3 个值得继续拓展的方向：

1. **准备一套「真题考卷」，实测不同模型的效果**
   现有的自动化测试覆盖了文档链接、模板结构、质检脚本与双端安装一致性，但还没测真实大模型运行时的依从度。可以整理二三十道典型测试题（比如：确认前会不会偷改代码、遇到恶意提示词注入会不会上当、简单任务会不会过度啰嗦），定期拿主流模型跑分对比。
2. **支持「装到单个项目里」和 `npx` 一键安装**
   现在默认安装到个人用户目录，且需要先克隆仓库。后续可以加上 `--scope project` 参数，方便团队把定制好的提示词规范放进项目仓库共用；再发布 npm 包支持 `npx` 一行命令安装。
3. **抽取安装目标的公共声明文件**
   目前 `install.mjs` 和 `install.sh` 已通过自动化测试强制校验 22 个目标 ID、分类和路径完全一致；若后续支持的工具继续大幅增加，可进一步抽成单一数据文件读取。

### 改完怎么验证？

改过文档、模板或安装脚本后，在仓库根目录跑一行命令就能执行全部内置自动化测试（需要 Node.js 18+，不用 `npm install`）：

```bash
node --test
```
