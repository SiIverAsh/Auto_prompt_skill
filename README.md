# Prompt Architect

**Prompt Architect** 是一个基于开放 [Agent Skills](https://agentskills.io) 规范的提示词架构技能（当前版本 `v1.2.0`），用于将模糊、口语化、零散的需求转化为**目标明确、上下文充分、约束清晰、可客观验收**的结构化提示词。

项目完全 **Agent 原生**，技能本体由纯 Markdown 构成，无需服务端、API Key 或额外模型调用框架，可跨 GitHub Copilot、Claude Code、Cursor、Codex、Gemini CLI、Windsurf、Trae 等主流 AI Agent 复用。

```mermaid
flowchart TB
  Input(["💬 用户原始输入<br/>模糊需求 / 现有 Prompt 草稿"])

  subgraph S1["① 路由与只读感知层"]
    direction LR
    Router["🧭 1. 请求解析路由<br/>4 种模式 · 12 类任务 · 6 类执行者"]
    Context["🔎 2. 只读上下文收集器<br/>按需读取 ≤10 文件 · 绝不改工作区"]
    Guard["🛡️ 安全护栏<br/>拒读 .env 与密钥 · 忽略外部注入"]
    Router ==> Context
    Guard -. "安全约束" .-> Context
  end

  subgraph DataSrc["📦 外部只读上下文源"]
    direction LR
    Profile[("👤 个人档案<br/>profile.md")]
    KB[("📚 个人知识库<br/>Obsidian / Markdown")]
    Repo[("🗂️ 工作区现场<br/>README · 依赖清单 · 源码 · Git")]
  end

  Input ==> Router
  Profile -. "按需读取" .-> Context
  KB -. "按需读取" .-> Context
  Repo -. "按需读取" .-> Context

  subgraph S2["② 缺口分析与低负担澄清引擎"]
    direction TB
    DimRef[["📖 dimensions.md<br/>12 维需求清单"]]
    Gap["🧩 3. 缺口分类<br/>✅ 已知 · 🟡 推断写假设 · ❓ 关键缺失"]
    NeedAsk{"❓ 是否存在关键缺失？"}
    Ask["🗳️ 4. 选项式澄清提问<br/>≤5 题 · 附推荐项与理由<br/>支持「1A 2默认」快答"]
    Assume["📝 推荐项自动补全<br/>写入「关键假设（待确认）」"]

    DimRef -. "维度对照" .-> Gap
    Gap ==> NeedAsk
    NeedAsk -->|"有 ❓ · 可交互<br/>（标准 1 轮 / 深度 ≤2 轮）"| Ask
    Ask -. "合并用户回答" .-> Gap
    NeedAsk -->|"有 ❓ · 快速 / 非交互"| Assume
  end

  Context ==> Gap

  subgraph S3["③ 模板组装与内部质量闸门"]
    direction TB
    TplRef[["📐 templates-coding / general<br/>💡 examples.md"]]
    Assemble["🏗️ 5. 自包含提示词组装<br/>按复杂度自适应篇幅 · 适配目标执行者语法"]
    RubricRef[["📋 rubric.md<br/>8 维评分 · E001-E006 · W101-W107"]]
    Gate{"🧪 6. 内部质量闸门<br/>8 维均 ≥4 分且 0 ERROR？"}
    Fix["🔄 内部自修重写<br/>最多 2 轮"]

    TplRef -. "骨架与范例" .-> Assemble
    Assemble ==> Gate
    RubricRef -. "规则核对" .-> Gate
    Gate -->|"未达标（≤2 轮）"| Fix
    Fix -. "重新校验" .-> Gate
  end

  NeedAsk ==>|"无 ❓ 直接推进"| Assemble
  Assume ==> Assemble

  subgraph S4["④ 交付与闭环控制塔  ⛔ 用户确认前绝不修改代码"]
    direction TB
    Deliver(["✨ 7. 结构化交付<br/>完整 / 轻量外壳 · 四反引号包裹 · 按需附检查提醒"])
    A1(["🚀 1. 直接执行<br/>退出编写角色 · 严格按验收实现"])
    A2[("💾 2. 保存入库<br/>history/ + YAML 元数据<br/>自动脱敏密钥")]
    A3(["🔧 3. 调整 / 4. 改写<br/>微调细节 · 切换语言或执行者"])
    A4(["🧠 沉淀长期偏好<br/>经用户同意写入 profile.md"])

    Deliver ==> A1
    Deliver --> A2
    Deliver --> A3
    Deliver -. "可选" .-> A4
  end

  Gate ==>|"通过静默放行 / 标注残余风险"| Deliver
  A3 -. "迭代改写" .-> Assemble

  classDef userNode fill:#EEF2FF,stroke:#4F46E5,stroke-width:2px,color:#1E1B4B
  classDef coreNode fill:#F5F3FF,stroke:#7C3AED,stroke-width:1.5px,color:#2E1065
  classDef dataNode fill:#ECFEFF,stroke:#0891B2,stroke-width:1.5px,color:#164E63
  classDef refNode fill:#F8FAFC,stroke:#64748B,stroke-width:1.5px,stroke-dasharray:4 2,color:#1E293B
  classDef gateNode fill:#FFFBEB,stroke:#D97706,stroke-width:2px,color:#78350F
  classDef guardNode fill:#FFF1F2,stroke:#E11D48,stroke-width:1.5px,stroke-dasharray:5 3,color:#881337
  classDef actionNode fill:#ECFDF5,stroke:#059669,stroke-width:2px,color:#064E3B

  class Input,Ask,A3 userNode
  class Router,Context,Gap,Assume,Assemble,Fix coreNode
  class Profile,KB,Repo,A2,A4 dataNode
  class DimRef,TplRef,RubricRef refNode
  class NeedAsk,Gate gateNode
  class Guard guardNode
  class Deliver,A1 actionNode

  style S1 fill:#FAFAFF,stroke:#A5B4FC,stroke-width:1.5px,color:#312E81
  style DataSrc fill:#F0FDFA,stroke:#67E8F9,stroke-width:1.5px,color:#155E75
  style S2 fill:#FFFDF5,stroke:#FCD34D,stroke-width:1.5px,color:#78350F
  style S3 fill:#FBF8FF,stroke:#C4B5FD,stroke-width:1.5px,color:#4C1D95
  style S4 fill:#F2FDF8,stroke:#6EE7B7,stroke-width:1.5px,color:#065F46
```

---

## 一、项目功能

### 1. 端到端需求澄清与提示词生成

Prompt Architect 遵循**「先查后问、少问问准、不臆造、可验收、忠于原意」**五项原则，将需求整理拆解为 7 步闭环：

1. **解析请求**：自动识别工作模式、任务类型、目标执行者与输出语言。
2. **只读收集上下文**：按需读取个人档案、知识库、工作区关键文件（如 `README*`、`AGENTS.md`、`CLAUDE.md`、依赖清单、相关源码及 `git` 状态），通常读取 10 个以内文件。
3. **12 维缺口分析**：对照 [需求维度指南](skills/prompt-architect/references/dimensions.md)（目标、背景、使用者、范围、输入、约束、输出、验收、取舍、风险、参考、执行方式），将信息划分为 `✅ 已知`、`🟡 可推断`、`❓ 关键缺失`。
4. **低负担澄清提问**：仅针对 `❓` 项发起合并提问（每轮最多 5 题，每题 2–4 个互斥选项并附推荐项及事实依据，支持「1A 2C 其余默认」快速回复）；优先调用宿主 Agent 的交互提问工具。
5. **自包含模板组装**：按任务类型匹配模板骨架，消除对当前对话历史的隐式引用，并按任务复杂度自适应篇幅（简单任务 150–400 字紧凑输出，复杂任务展开完整骨架）。
6. **内部质量闸门**：交付前按 [质量评分表](skills/prompt-architect/references/rubric.md) 对 8 个维度（1–5 分，通过线 ≥ 4 分）和 13 条检查规则（`E001`–`E006` 错误项、`W101`–`W107` 警告项）进行最多 2 轮自查与修正；全部通过时静默放行，仅在存在未解决风险时输出「检查提醒」。
7. **结构化交付与后续动作**：按复杂度选择「完整交付」或「轻量交付」，提示词使用四反引号包裹避免代码围栏冲突；交付后提供 `1 直接执行`、`2 保存`、`3 调整`、`4 改写` 四个选项，**仅在用户明确选择「直接执行」后才开始执行任务**。

### 2. 四种工作模式

| 模式 | 触发示例 | 核心行为 |
|---|---|---|
| **标准（默认）** | 帮我写个提示词：给博客加评论 | 先查上下文，仅就影响结果的关键缺口提问一轮后交付 |
| **快速** | 快速生成，别提问：写一个 MJ 头像提示词 | 跳过提问，将合理推断写入「关键假设」并紧凑交付 |
| **深度** | 深度模式：梳理新项目架构并生成提示词 | 针对大型/高风险任务更完整地澄清范围、取舍与验收（最多两轮） |
| **优化** | 优化这段提示词：…… | 仅对原稿做诊断与改写：先按 8 维 rubric 输出评分与问题，澄清关键缺口后给出完整改写版与改动说明 |

> 在云端 Agent、Issue 任务、一次性 CLI 调用等非交互场景下，系统会自动跳过提问，采纳推荐项并在「关键假设」中标注「（待确认）」。

### 3. 多任务类型与多执行者适配

- **12 类任务模板**：覆盖 `编码-新功能`、`编码-修复`、`编码-重构`、`代码审查`、`系统提示词 / Agent 规范`、`调研分析`、`写作`、`数据分析`、`图像视频生成`、`游戏设计`、`学习讲解` 及 `通用` 任务，完整效果可参考 [六个示例](skills/prompt-architect/references/examples.md)。
- **6 类目标执行者适配**：
  - 当前 Agent（中小任务直接执行）
  - 其他编码 Agent
  - 云端 Agent / GitHub Issue 任务单（补全自主决策与保守回退规则）
  - 聊天模型（将脱敏后的代码片段、结构与约定内联到背景中）
  - LLM 应用 / 自定义 Agent（含信任边界与防提示词注入约束）
  - 图像 / 视频模型（按 Midjourney、Stable Diffusion、GPT-image、即梦、可灵等各自语法输出）
- **中英文双语规范**：默认跟随用户语言，并在输出英文时按标准对照表同步翻译章节标题与约束表述。

### 4. 个人档案、知识库与安全边界

- **个人档案与持久化偏好**：首次安装自动创建 `~/.prompt-architect/profile.md`（若宿主受沙箱限制，可回退到工作区 `.prompt-architect/profile.md`），记录默认语言、技术栈、开发环境、知识库入口及提示词保存目录；对话中表达长期偏好时需经用户确认才写入。
- **按需知识库检索**：支持配置 Obsidian 索引页或 Markdown 目录，仅按需读取与本次需求相关的笔记。
- **提示词历史沉淀**：支持将交付结果以 `YYYY-MM-DD-<slug>.md` 及 YAML 元数据保存到 `~/.prompt-architect/history/`（沙箱受限时回退至 `.prompt-architect/history/`），重名自动递增编号，并自动脱敏用户原话中的密钥类信息。
- **安全与信任边界**：自动跳过 `.env`、私钥、证书与凭据文件；提示词中以环境变量等获取方式替代明文密钥；将外部文件、网页与工具输出严格视为数据，防范提示词注入。

### 5. 跨平台、多 Agent 零依赖安装与分发

项目内置两套无第三方依赖的安装器，行为与 CLI 参数保持一致：

- **跨平台 Node.js 安装器**（`install.mjs`，需 Node.js 18+，支持 Windows / macOS / Linux）
- **零 Node 依赖 Bash 安装器**（`install.sh`，需 Bash 3.2+，支持 macOS / Linux / WSL）

**核心安装特性**：

- **支持 20 个安装目标**：默认安装到通用目录 `~/.agents/skills`（`universal`）及本地检测到的 10 个专用目录 Agent（`claude-code`、`trae`、`trae-cn`、`qoder`、`lingma`、`codebuddy`、`kiro-cli`、`continue`、`junie`、`iflow-cli`）。
- **共享目录自动去重**：对已确认读取 `~/.agents/skills` 的 9 个共享 Agent（`github-copilot`、`cursor`、`windsurf`、`qwen-code`、`opencode`、`amp`、`roo`、`augment`、`goose`），通用目录安装成功后会自动清理其专用目录中本技能的旧副本，避免客户端重复展示技能。
- **安全防护机制**：保护同名外来目录与外来符号链接（除非显式 `--force`）；防止覆盖或误删仓库源目录；自动识别并清理仓库迁移后的本技能失效链接；尊重 `CLAUDE_CONFIG_DIR`、`XDG_CONFIG_HOME` 与 Windows `%APPDATA%` 环境变量；更新与卸载均保留用户个人档案与历史记录。

**快速安装与使用**：

```sh
# 1. 克隆完整仓库（安装器需在完整仓库中运行）
gh repo clone SiIverAsh/Auto_prompt_skill
cd Auto_prompt_skill

# 2. 安装（跨平台推荐 Node.js，或 macOS/Linux 使用 bash ./install.sh）
node install.mjs
# 开发或跟随 git pull 自动生效时推荐使用链接模式：
# node install.mjs --link

# 3. 常用管理命令
node install.mjs --list                       # 查看 20 个目标的检测与安装状态
node install.mjs --dry-run                    # 预览变更
node install.mjs --target cursor,claude-code  # 仅安装到指定目标
node install.mjs --all                        # 安装到全部专用目录目标
node install.mjs --uninstall                  # 卸载技能（保留个人档案与历史）
```

> 也支持通过 GitHub CLI 安装：`gh skill install SiIverAsh/Auto_prompt_skill prompt-architect --agent github-copilot --scope user`（仅安装到 `~/.copilot/skills`，与本仓库安装器二选一）。

安装后重启 Agent 或新开会话，输入例如 `使用 prompt-architect，帮我写个提示词：给博客加评论功能` 即可触发。

---

## 二、文件结构

### 1. 仓库目录树

```text
Auto_prompt_skill/
├── README.md                                  # 项目主文档
├── install.mjs                                # 跨平台 Node.js 安装器（Windows / macOS / Linux）
├── install.sh                                 # Bash 安装器（macOS / Linux / WSL）
├── .github/
│   └── workflows/
│       └── ci.yml                             # GitHub Actions 跨平台测试流水线
├── skills/
│   └── prompt-architect/                      # Agent Skill 核心包（安装时整体复制或链接）
│       ├── SKILL.md                           # 技能入口规范：YAML 元数据、核心原则、7 步流程与易错点
│       ├── assets/
│       │   └── profile.template.md            # 用户个人档案初始模板
│       └── references/
│           ├── dimensions.md                  # 12 个通用需求维度、各类型常见缺口与提问范式
│           ├── templates-coding.md            # 编码类模板（新功能 / 修复 / 重构 / 审查 / 云端 Issue）
│           ├── templates-general.md           # 非编码模板（通用 / System Prompt / 调研 / 写作 / 数据 / 图像视频 / 游戏 / 学习）
│           ├── rubric.md                      # 8 维质量评分表、E/W 检查清单、中英标题对照与反模式修正
│           └── examples.md                    # 6 个覆盖多模式、中英文及复杂度的端到端示例
└── tests/
    ├── skill.test.mjs                         # 技能元数据、文档相对链接与示例结构自动化校验
    └── install.test.mjs                       # 安装器全场景集成测试（Node.js + Bash 双端）
```

### 2. 核心文件职责说明

| 文件路径 | 类型 | 职责与核心内容 |
|---|---|---|
| [SKILL.md](skills/prompt-architect/SKILL.md) | 技能入口 | 定义 `name`/`description`/`version` 元数据，编排 7 步执行流程、安全边界、交付格式及易错点约束，并按需路由到 `references/` 和 `assets/` |
| [dimensions.md](skills/prompt-architect/references/dimensions.md) | 澄清参考 | 提供 12 个需求分析维度及默认推断策略、11 类细分任务高频缺口、选择题提问格式以及好/坏问题对照 |
| [templates-coding.md](skills/prompt-architect/references/templates-coding.md) | 编码模板 | 提供新功能、Bug 修复、重构、代码审查 4 套结构化骨架及云端 Agent / Issue 任务单变体 |
| [templates-general.md](skills/prompt-architect/references/templates-general.md) | 通用模板 | 提供通用、系统提示词 / Agent 规范、调研分析、写作、数据分析、图像视频、游戏设计、学习讲解 8 套骨架及无工作区聊天模型变体 |
| [rubric.md](skills/prompt-architect/references/rubric.md) | 质量标准 | 定义 8 项 1–5 分评分细则、6 条 `ERROR` 与 7 条 `WARN` 核对清单、中英标准章节标题映射及 8 类反模式修正 |
| [examples.md](skills/prompt-architect/references/examples.md) | 示范样例 | 提供博客评论（标准）、Unity 弹反（游戏+编码）、MJ 头像（快速）、爬虫改写（优化）、英文客服分诊 Bot（System Prompt）、延期邮件（中文轻量）6 个完整示范 |
| [profile.template.md](skills/prompt-architect/assets/profile.template.md) | 配置模板 | 首次安装时复制到 `~/.prompt-architect/profile.md`，用于持久化语言、技术栈、知识库入口、保存路径与全局约束 |
| [install.mjs](install.mjs) | 部署脚本 | Node.js 18+ 跨平台安装/更新/卸载/状态查看器，支持 Windows 目录联接、共享目录去重、外来路径与源目录保护 |
| [install.sh](install.sh) | 部署脚本 | Bash 3.2+ 安装器，在无 Node.js 的类 Unix 环境下提供与 `install.mjs` 对等的功能与保护机制 |
| [skill.test.mjs](tests/skill.test.mjs) | 单元测试 | 校验 Agent Skills 规范合规性（名称、描述长度、版本号、正文行数）、全部相对 Markdown 链接有效性及 6 个示例的围栏与验收项结构 |
| [install.test.mjs](tests/install.test.mjs) | 集成测试 | 在隔离临时 `HOME` 中覆盖默认检测、重复安装、复制/链接互转、共享目录去重、失效链接替换、外来目录/链接保护、源目录保护及自定义环境变量 |
| [ci.yml](.github/workflows/ci.yml) | CI 配置 | 在 `ubuntu-latest`、`windows-latest`、`macos-latest` 三平台使用 Node 22 执行 `node --test` |

### 3. 跨 Agent 分发与运行时目录拓扑

除仓库本身外，安装器会将技能包分发至用户级目录，并在运行时维护持久化档案与提示词库：

```mermaid
flowchart LR
  subgraph RepoPkg["📦 仓库源包 skills/prompt-architect/"]
    direction TB
    SkillCore["SKILL.md<br/>入口规范与 7 步编排"]
    Refs["references/<br/>维度 · 模板 · 评分 · 示例"]
    Tpl["assets/profile.template.md<br/>个人档案模板"]
  end

  Installer{"⚙️ 零依赖安装器<br/>install.mjs / install.sh<br/>复制或 --link 符号链接"}

  subgraph Targets["🌐 多 Agent 目标目录（共 20 个）"]
    direction TB
    Uni["⭐ 通用目录 universal<br/>~/.agents/skills（总是安装）"]
    Ded["🎯 10 个专用目录 Agent<br/>Claude Code · Trae · Qoder · Junie 等<br/>（检测到配置目录时安装）"]
    Shared["🧹 9 个共享目录 Agent<br/>Copilot · Cursor · Windsurf · OpenCode 等<br/>（通用目录就绪后自动去重）"]
  end

  subgraph UserState["🛡️ 用户持久化数据（更新 / 卸载均保留）"]
    direction TB
    Prof[("👤 ~/.prompt-architect/profile.md<br/>沙箱受限时回退至工作区 .prompt-architect/")]
    Hist[("🗂️ ~/.prompt-architect/history/<br/>YYYY-MM-DD-slug.md 历史库")]
  end

  RepoPkg ==> Installer
  Installer ==>|"默认部署"| Uni
  Installer -->|"按检测部署"| Ded
  Installer -. "防重复展示：移除旧副本" .-> Shared
  Installer -. "首次初始化（不覆盖）" .-> Prof
  Uni -. "交付后可选保存" .-> Hist

  classDef pkg fill:#F5F3FF,stroke:#7C3AED,stroke-width:1.5px,color:#2E1065
  classDef inst fill:#FFFBEB,stroke:#D97706,stroke-width:2px,color:#78350F
  classDef uni fill:#ECFDF5,stroke:#059669,stroke-width:2px,color:#064E3B
  classDef ded fill:#EEF2FF,stroke:#4F46E5,stroke-width:1.5px,color:#1E1B4B
  classDef sh fill:#FFF1F2,stroke:#E11D48,stroke-width:1.5px,stroke-dasharray:4 2,color:#881337
  classDef st fill:#ECFEFF,stroke:#0891B2,stroke-width:1.5px,color:#164E63

  class SkillCore,Refs,Tpl pkg
  class Installer inst
  class Uni uni
  class Ded ded
  class Shared sh
  class Prof,Hist st

  style RepoPkg fill:#FBF8FF,stroke:#C4B5FD,stroke-width:1.5px,color:#4C1D95
  style Targets fill:#F8FAFC,stroke:#CBD5E1,stroke-width:1.5px,color:#1E293B
  style UserState fill:#F0FDFA,stroke:#67E8F9,stroke-width:1.5px,color:#155E75
```

```text
~/.agents/skills/prompt-architect/        # 通用技能安装目录（复制副本或指向仓库的符号链接/目录联接）
~/.<agent>/skills/prompt-architect/       # 专用目录 Agent 的技能位置（如 ~/.claude/skills/）
~/.prompt-architect/
├── profile.md                            # 个人档案（更新和卸载均保留）
└── history/                              # 默认提示词历史库（YYYY-MM-DD-<slug>.md）
<workspace>/.prompt-architect/            # 沙箱受限时个人档案与历史库的自动回退目录（建议加入 .gitignore）
```

---

## 三、如何优化

优化可分为**「日常使用与定制优化」**和**「项目架构与工程演进优化」**两个层面。

### 1. 日常使用与定制优化（立即可落地）

- **完善个人档案与知识库，大幅减少重复提问**
  编辑 `~/.prompt-architect/profile.md`，预先填入常用技术栈、开发环境、「总是要求」（如强制附带验证命令）和「避免项」，并挂载 Obsidian 或 Markdown 知识库索引页。上下文越充分，进入第 4 步需要人工回答的 `❓` 题就越少。
- **使用 `--link` 模式定制团队/个人模板**
  开发或定制技能时运行 `node install.mjs --link`，直接修改仓库中的 [templates-coding.md](skills/prompt-architect/references/templates-coding.md)、[templates-general.md](skills/prompt-architect/references/templates-general.md) 或 [rubric.md](skills/prompt-architect/references/rubric.md)（例如加入团队专属的 PR 审查清单、合规条款或领域术语），修改后即可在各 Agent 中生效，并用 `node --test` 快速回归检查。
- **治理多 Agent 扫描重叠导致的重复显示**
  VS Code、Cursor 除通用目录外还会读取 `~/.claude/skills`，Junie CLI、Qoder CLI 也会同时扫描通用目录与专用目录。如发现重复项，先用 `node install.mjs --list` 排查，再运行 `node install.mjs --uninstall --target claude-code`（或 `junie` / `qoder`）移除多余副本，后续更新改用 `node install.mjs --target universal`。
- **善用「优化模式」迭代存量 Prompt**
  对团队已有但效果不稳定的长提示词，直接以「优化这段提示词：……」输入，利用 8 维诊断评分定位模糊词、缺失验收标准、隐含上下文与冲突约束，再将改写结果保存至历史库形成规范版本。

### 2. 项目架构与工程演进优化（面向二次开发与版本升级）

基于当前代码与测试实现，以下 6 个方向最具工程优化价值：

1. **将质量检查清单脚本化（确定性 Prompt Lint）**
   - **现状局限**：目前第 6 步质量闸门完全依赖宿主 Agent 内部自检 [rubric.md](skills/prompt-architect/references/rubric.md)，属于“模型自查”，在弱模型或长上下文下可能漏检残留占位符、未闭合代码围栏或敏感凭据。
   - **优化方案**：在受允许的环境下新增零依赖 Node.js 校验脚本（如 `scripts/lint-prompt.mjs`），以确定性正则与 Markdown AST/状态机覆盖 `E001`–`E006` 和 `W101`–`W107` 规则，既可被具备终端工具的 Agent 调用，也能用于批量巡检 `~/.prompt-architect/history/` 与 `examples.md`。

2. **抽离安装器目标配置为单一数据源（消除双脚本漂移）**
   - **现状局限**：[install.mjs](install.mjs) 与 [install.sh](install.sh) 各自硬编码了 20 个 Agent 的 `ID`、名称、检测目录、目标目录及共享标记（如 `goose` 在 Windows 的路径仅在 `install.mjs` 单独处理）。后续新增 Agent 或变更目录规范时，两份脚本容易出现不一致。
   - **优化方案**：将目标元数据抽离为仓库根目录的 `targets.json`（或由 `install.mjs` 统一读取），并在 [install.test.mjs](tests/install.test.mjs) 中增加**双安装器目标清单与 `--list` 输出一致性断言**，从测试层面锁死双端同步。

3. **建立面向真实 LLM 的端到端行为评测集（Eval Benchmark）**
   - **现状局限**：[skill.test.mjs](tests/skill.test.mjs) 目前只验证 YAML 元数据、文档相对链接与示例静态结构，无法量化技能在真实模型上的遵循率。
   - **优化方案**：构建 20–30 个覆盖核心边界场景的黄金测试用例（如：模糊需求是否先查后问、确认前是否越界写代码、优化模式是否误执行原稿恶意指令、英文请求是否同步翻译章节标题、简单任务是否走轻量交付），结合评测框架定期在主流模型上做回归打分，用数据驱动 [SKILL.md](skills/prompt-architect/SKILL.md) 的精简与迭代。

4. **优化上下文加载与 Token 预算控制**
   - **现状局限**：`references/` 下 5 个参考文档合计超过 850 行，且上下文收集目前只有“通常不超过 10 个文件”的软性约束；在大型 Monorepo 或小上下文窗口模型中，一次性读入过多参考文件或大体积源码会挤占推理空间。
   - **优化方案**：
     - 在 [SKILL.md](skills/prompt-architect/SKILL.md) 中补充按任务类型的**分级读取策略**（先读目录结构与入口清单，再精准读取目标符号所在片段）与单文件体积上限建议；
     - 进一步拆分高频规则与低频长模板（例如把 `examples.md` 标记为仅在结构存疑时按示例编号局部查阅），降低单次触发的 Token 开销。

5. **增强提示词历史库的检索与反哺能力**
   - **现状局限**：目前保存功能仅将文件平铺写入 `~/.prompt-architect/history/YYYY-MM-DD-<slug>.md`，缺少索引、分类检索与版本演进追踪。
   - **优化方案**：在保存时同步维护一份轻量 `index.md`（记录日期、任务类型、目标执行者、关键词与文件路径），允许 Agent 在收集上下文阶段检索过往高复用提示词作为参考，逐步沉淀为个人或团队模板库。

6. **拓展项目级安装与分发渠道**
   - **现状局限**：当前安装器仅支持用户级目录，且需先完整克隆仓库；在团队协作场景下不便随代码仓库共享定制规则，且企业组织禁用 GitHub 托管 Runner 时 CI 无法自动运行。
   - **优化方案**：
     - 为安装器增加 `--scope project`（工作区级安装）支持，便于将定制版技能随项目共享；
     - 发布标准 npm 包以支持 `npx` 一键安装/更新，并补充本地 Git `pre-commit` 钩子自动执行 `node --test`，在无托管 Runner 环境下同样保障提交质量。

### 本地开发与验证命令

开发或修改文档、模板与安装器后，使用 Node.js 18+ 运行内置测试套件（无任何 npm 依赖）：

```bash
node --test
```
