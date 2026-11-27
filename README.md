# Prompt Architect

把模糊需求变成结构化、准确、可验收的提示词。基于开放的 [Agent Skills](https://agentskills.io) 格式，**Agent 原生，不绑定 Copilot**。无需服务端、API Key 或额外模型调用框架。

你说：

> 弹反手感不好，帮我写个提示词让 AI 改一下。

Agent 先读取项目上下文，确认「判定窗口太严」还是「命中反馈不足」，再生成包含目标、背景、参数、边界、非目标和验收标准的完整提示词。你确认后才执行，不会把「帮我写提示词」误当成「直接改项目」。

```mermaid
flowchart LR
  A[模糊需求] --> B[读取相关上下文]
  B --> C[识别关键缺口]
  C --> D[必要时提问]
  D --> E[选择模板并组装]
  E --> F[质量自评与检查]
  F --> G[交付可复制的提示词]
  G --> H[用户选择执行、保存或调整]
```

## 安装

先克隆本仓库。私有仓库需要用有权限的 GitHub 账号登录；也可以下载 ZIP 并解压。安装器必须在完整仓库中运行，不要单独下载脚本。

```sh
gh repo clone tianchu-zeng_bgne/prompt-architect
cd prompt-architect
```

**Windows / macOS / Linux 统一安装（Node.js 18+，无第三方依赖）**

```sh
node install.mjs
```

macOS / Linux / WSL 也保留不依赖 Node.js 的 Bash 安装器（Bash 3.2+）：

```bash
bash ./install.sh
```

在 WSL 中运行会装到 WSL 的家目录，不是 Windows 的 `%USERPROFILE%`；给 Windows 本机的 Agent 安装，请在 Windows 终端运行 `node install.mjs`。

默认复制到用户级通用目录 `~/.agents/skills`（GitHub Copilot、Cursor、Codex、Gemini CLI 等共同读取），以及检测到配置目录、使用专用目录的其他 Agent（如 Claude Code、Trae）。同一技能放在多个被扫描的目录里会重复显示，所以通用目录装好后，安装器会移除 `~/.copilot/skills` 等共享 Agent 目录里本技能的旧副本；不是本技能的同名目录只提示、不删除。不会修改你的项目。首次安装创建 `~/.prompt-architect/profile.md`；更新和卸载均保留它。技能本体是 Markdown，安装后使用技能不依赖 Node.js。

也可以用 GitHub CLI 的 `gh skill` 安装，之后用 `gh skill update` 更新：

```sh
gh skill install tianchu-zeng_bgne/prompt-architect prompt-architect --agent github-copilot --scope user
```

这种方式只装到 `~/.copilot/skills`，不创建个人档案。两种方式二选一：之后再运行安装器，会把这份副本当作重复项移除。

重启 Agent 或新开会话，然后输入：

> 使用 prompt-architect，帮我写个提示词：我想给博客加评论功能。

支持技能自动发现的 Agent 会按描述匹配；也可以用其技能选择器显式选择 `prompt-architect`。快捷命令和热加载方式取决于 Agent 及版本，不保证所有客户端都有同一种斜杠命令。

## 用法与模式

| 模式 | 示例 | 行为 |
|---|---|---|
| 标准（默认） | 帮我写个提示词：给博客加评论 | 查上下文，只问影响结果的问题 |
| 快速 | 快速生成，别提问：写一个 MJ 头像提示词 | 直接生成，将未确认信息写入假设 |
| 深度 | 深度模式：帮我梳理新项目需求并生成提示词 | 更完整地澄清范围、取舍和验收，最多两轮 |
| 优化 | 优化这段提示词：…… | 诊断原稿，有关键缺口先提问，再输出完整改写版和改动说明 |

云端 Agent、Issue 任务、一次性命令行调用等无法等待回答的场景不会提问：直接采用推荐答案，并在「关键假设」中标注（待确认）。

支持编码新功能、修复、重构、审查、系统提示词 / Agent 规范、调研、写作、数据分析、图像视频、游戏设计和学习讲解。最终提示词适配当前 Agent、其他 Agent、云端任务或无法访问工作区的聊天模型。

每次交付包括需求理解、关键假设（如有）、检查提醒（仅在存在未解决风险时出现）和可直接复制的提示词；简单任务或快速模式采用紧凑的轻量交付。随后可选择「直接执行」「保存」「调整」「改写」。默认保存到 `~/.prompt-architect/history/`（沙箱受限时可回退到工作区 `.prompt-architect/history/`），不会未经确认执行生成的任务。

完整效果见 [六个示例](skills/prompt-architect/references/examples.md)。

## Agent 目录

安装器仅部署文件，不安装 Agent，也不修改 Agent 的技能开关。目录检测表示发现配置目录，**不等于验证了客户端版本或实际加载行为**。

| 安装目标 ID | 用户级技能目录 | 默认行为 |
|---|---|---|
| `universal`（通用目录） | `~/.agents/skills` | 总是安装 |
| `github-copilot`（VS Code / Copilot CLI） | `~/.copilot/skills` | 共享 |
| `cursor` / `windsurf` | `~/.cursor/skills` / `~/.codeium/windsurf/skills` | 共享 |
| `opencode` / `amp` | `~/.config/opencode/skills` / `~/.config/agents/skills` | 共享 |
| `qwen-code` / `roo` / `augment` | `~/.qwen/skills` / `~/.roo/skills` / `~/.augment/skills` | 共享 |
| `goose` | `~/.config/goose/skills`（Windows：`%APPDATA%\Block\goose\config\skills`） | 共享 |
| `claude-code` | `~/.claude/skills` | 检测到时安装 |
| `trae` / `trae-cn` | `~/.trae/skills` / `~/.trae-cn/skills` | 检测到时安装 |
| `qoder` / `lingma` / `codebuddy` | 各自 `~/.qoder/skills` / `~/.lingma/skills` / `~/.codebuddy/skills` | 检测到时安装 |
| `kiro-cli` / `continue` | `~/.kiro/skills` / `~/.continue/skills` | 检测到时安装 |
| `junie` / `iflow-cli` | `~/.junie/skills` / `~/.iflow/skills` | 检测到时安装 |

**共享**表示该 Agent 的官方文档或源码确认它也读取 `~/.agents/skills`。默认不单独安装，并会移除这里由本技能留下的旧副本；只有用 `--target` 指定时才安装到此目录，例如所用客户端版本不读取通用目录时。Junie CLI 和 Qoder CLI 也读取通用目录，但它们的 IDE 版本未确认，所以仍按检测结果安装到专用目录。

尊重 `CLAUDE_CONFIG_DIR` 与 `XDG_CONFIG_HOME` 环境变量。不在表中的 Agent，只要支持 Agent Skills，也可以手动把 `skills/prompt-architect` 整个目录复制到它的技能目录。

## 安装选项

两种安装器使用相同参数：

| 参数 | 作用 |
|---|---|
| `--list` | 查看目标 ID、检测结果与安装状态 |
| `--target cursor,claude-code` | 只安装到指定目标，可重复指定；不清理其他位置 |
| `--all` | 安装到所有使用专用目录的目标，包括尚未检测到的 |
| `--link` | Windows 创建目录联接，其他平台创建符号链接 |
| `--force` | 允许替换同名的外来目录或链接 |
| `--dry-run` | 预览，不写文件 |
| `--uninstall` | 从所有支持目录移除本技能，可配合 `--target` |
| `--help` | 查看帮助 |

`--all` 与 `--target` 不能同时使用。默认保护同名外来目录和链接；`--force` 会删除该目标目录的内容（链接只删除链接本身），请先检查。仓库移动后留下的本技能失效链接会被直接替换或卸载。安装器更新时会替换目标技能目录，因此不要直接在已安装副本里保存个人文件。

开发时推荐链接安装：

```sh
node install.mjs --link
```

链接模式需要保留仓库原路径。Windows 请使用 Node.js 安装器，而非 Git Bash 的 `ln -s` 兼容行为。

## 个人档案与知识库

编辑 `~/.prompt-architect/profile.md`，填写默认语言、技术栈、开发环境、知识库入口和提示词保存目录。不想配置就保持默认。如果宿主 Agent 运行在工作区沙箱内无法访问用户主目录，也可以在项目根目录放一份 `.prompt-architect/profile.md` 作为回退（建议加入 `.gitignore`）。

知识库可以是 Obsidian 索引页或普通 Markdown 目录。Agent 只按需读取相关内容，不扫描整库；云端 Agent 无法访问本地 Windows 路径时，需要在可访问的工作区提供相关资料。不要把密码、密钥或敏感信息写进档案或生成的提示词。

技能依赖宿主 Agent 的工具和权限：没有文件访问能力时跳过上下文读取，没有写文件能力时只能在对话中交付。长期偏好须经你同意才写入档案。

## 质量检查的边界

[评分表与检查清单](skills/prompt-architect/references/rubric.md)包含 8 个维度，要求每项至少 4/5 分；检查残留占位符、缺失验收、模糊词、隐含上下文、密码令牌等敏感信息等问题。检查在交付前于内部执行：全部通过时不再向用户展示虚高的自评总分，仅在存在未解决缺口或风险时通过「检查提醒」提示（`优化` 模式仍会输出原稿诊断评分）。这是 **Agent 自查，不是质量保证或独立模型评测**。

本版不含自动提示词 lint 脚本：创建 Python 与 Node.js 检查脚本时均被组织内容排除策略拒绝，因此使用清单核对，不绕过限制。它仍可完成需求澄清、模板组装和提示词交付。

## 更新与卸载

复制安装：在仓库中运行 `git pull --ff-only`，然后重跑原安装命令。链接安装只需拉取更新，再让 Agent 重新加载技能。个人档案不会被覆盖。从 1.0 升级时重跑 `node install.mjs`，会移除旧版写入 `~/.copilot/skills` 的副本，改由 `~/.agents/skills` 提供。

```sh
node install.mjs --uninstall
```

卸载保留档案和已保存的提示词；确认不再需要时自行删除相应文件。

**未发现技能？** 先运行 `node install.mjs --list` 确认安装位置，再检查宿主是否启用了 Agent Skills，最后重启或新开会话。Copilot CLI 支持时可使用 `/skills reload`。

**出现重复项？** 同名技能放在多个被扫描的目录里，每处都会显示。VS Code、Cursor 等除通用目录外，还会读取 `~/.claude/skills`；Junie CLI、Qoder CLI 也会同时读取通用目录和各自的专用目录。只用这些客户端时，可运行 `node install.mjs --uninstall --target claude-code`（或 `junie`、`qoder`）移除专用目录中的副本，之后更新改用 `node install.mjs --target universal`，避免默认安装再次写入。运行 `node install.mjs --list` 可查看各位置的安装状态。

## 文件结构与开发

```text
skills/prompt-architect/
  SKILL.md
  references/
    dimensions.md
    templates-coding.md
    templates-general.md
    rubric.md
    examples.md
  assets/profile.template.md
install.mjs
install.sh
tests/
```

开发检查需要 Node.js 18+，无 npm 依赖：

```bash
node --test
```

测试覆盖技能元数据与链接、示例结构和安装器的复制、链接、更新、卸载、共享目录去重、失效链接、外来目录与链接保护、源目录保护与自定义路径。所有平台运行 Node.js 安装器测试，macOS / Linux 额外运行 Bash 安装器测试；已在 Linux 上用 Node.js 18、20、22 验证。CI 配置了 Linux、Windows 和 macOS，不能替代各宿主 Agent 的实际对话体验验证。

如果 Actions 报 `GitHub Actions hosted runners are disabled for this repository`，表示组织禁止了托管 Runner，检查任务尚未运行。需要企业管理员允许使用托管 Runner，或在组织批准的自托管 Runner 上调整工作流后运行；也可以先在本地运行上述命令。
