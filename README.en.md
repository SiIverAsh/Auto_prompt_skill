# Prompt Architect

[简体中文](README.md) | **English**

**Prompt Architect** is a prompt-engineering skill built on the open [Agent Skills](https://agentskills.io) specification (current version `v1.2.0`). It turns vague, conversational, or scattered requests into **clear, well-contextualized, well-constrained, and objectively verifiable** prompts.

It is completely **agent-native**: the skill itself is pure Markdown with no server, API key, or external orchestration framework required. It works across GitHub Copilot, Claude Code, Cursor, Codex, Gemini CLI, Windsurf, Trae, and other AI coding agents.

---

## 1. Project Features

### 1. End-to-End Requirement Clarification & Prompt Generation

Prompt Architect follows five core principles—**Check before asking, ask less and sharper, never fabricate, make it verifiable, stay faithful to intent**—organized into a 7-step loop:

1. **Request Parsing**: Automatically identifies the operating mode, task type, target executor, and output language.
2. **Read-Only Context Gathering**: Selectively reads the user profile, knowledge base, and relevant workspace files (such as `README*`, `AGENTS.md`, `CLAUDE.md`, dependency manifests, related source files, and `git` status), typically capped at 10 files.
3. **12-Dimension Gap Analysis**: Evaluates the request against [dimensions.md](skills/prompt-architect/references/dimensions.md) (Goal, Context, Audience, Scope, Inputs, Constraints, Output, Acceptance, Trade-offs, Risks, References, Execution) and classifies each item as `✅ Known`, `🟡 Inferable`, or `❓ Critical Gap`.
4. **Low-Friction Clarification**: Asks only about `❓` items in a single bundled round (up to 5 questions, each with 2–4 mutually exclusive options, a recommended choice backed by observed facts, and shorthand reply support like `1A 2C rest default`). Uses native host questioning tools when available.
5. **Self-Contained Template Assembly**: Selects the matching template skeleton, eliminates hidden references to prior chat history, and adapts length to task complexity (compact 80–250 words for simple tasks; full structure for complex ones).
6. **Internal Quality Gate**: Runs up to 2 rounds of internal self-review against [rubric.md](skills/prompt-architect/references/rubric.md) across 8 scoring dimensions (1–5 scale, passing threshold ≥ 4) and 13 checklist rules (`E001`–`E006` errors, `W101`–`W107` warnings). Passes silently when clean, surfacing a "Check Reminder" only for unresolved risks.
7. **Structured Delivery & Next Actions**: Delivers in Full or Compact format, wrapping the final prompt in quadruple backticks to avoid fenced code block collisions. Presents four follow-up actions (`1 Run`, `2 Save`, `3 Adjust`, `4 Rewrite`) and **only executes the generated task after the user explicitly chooses `Run`**.

### 2. Four Operating Modes

| Mode | Example Trigger | Behavior |
|---|---|---|
| **Standard (Default)** | Write a prompt for me: add comments to my blog | Checks context first, asks one focused round only for result-changing gaps, then delivers |
| **Quick** | Quick prompt, no questions: write a Midjourney avatar prompt | Skips questions, records reasonable inferences under Key Assumptions, and delivers compactly |
| **Deep** | Deep mode: flesh out a new project architecture and write a prompt | Thoroughly clarifies scope, trade-offs, and acceptance criteria for large/high-risk work (up to 2 rounds) |
| **Optimize** | Optimize this prompt: ... | Diagnoses and rewrites an existing draft without executing it: outputs an 8-dimension rubric score & issue breakdown, clarifies critical gaps, then delivers a full rewrite with change notes |

> In non-interactive environments (cloud agents, GitHub Issue tasks, one-shot CLI runs), questioning is skipped automatically: recommended choices are applied and marked `(to confirm)` under Key Assumptions.

### 3. Multi-Task & Multi-Executor Adaptation

- **12 Task Templates**: Covers `Coding - Feature`, `Coding - Bug Fix`, `Coding - Refactor`, `Code Review`, `System Prompt / Agent Spec`, `Research & Analysis`, `Writing`, `Data Analysis`, `Image / Video Generation`, `Game Design`, `Learning & Explanation`, and `General`. See [examples.md](skills/prompt-architect/references/examples.md) for 6 complete walkthroughs.
- **6 Target Executor Profiles**:
  - Current Agent (direct implementation by default for small/medium tasks)
  - Other Coding Agents
  - Cloud Agents / GitHub Issues (adds autonomous decision rules and conservative fallback instructions)
  - Chat Models (inlines sanitized code snippets, schemas, and conventions when workspace access is unavailable)
  - LLM Apps / Custom Agents (adds trust boundaries and prompt-injection defenses)
  - Image / Video Models (adapts syntax to Midjourney, Stable Diffusion, GPT-image, Jimeng, Kling, etc.)
- **Bilingual Chinese/English Standards**: Defaults to the user's language and uses standardized English section headings when generating English prompts.

### 4. Personal Profile, Knowledge Base & Security Boundaries

- **Persistent Profile & Preferences**: Created on first install at `~/.prompt-architect/profile.md` (with automatic fallback to `<workspace>/.prompt-architect/profile.md` inside sandboxed hosts). Stores default language, tech stack, dev environment, knowledge base entry points, and save paths. Long-term preferences stated in chat are written only with user consent.
- **On-Demand Knowledge Base Lookup**: Supports Obsidian index pages or Markdown folders, reading only task-relevant notes rather than scanning the entire vault.
- **Prompt History Archiving**: Saves prompts as `YYYY-MM-DD-<slug>.md` with YAML frontmatter in `~/.prompt-architect/history/` (falling back to `.prompt-architect/history/` under sandbox restrictions), auto-incrementing duplicate filenames and redacting secret values from recorded requests.
- **Security & Trust Boundaries**: Skips `.env`, private keys, certificates, and credential files; replaces literal secrets in prompts with retrieval instructions (e.g., environment variables); treats all external files, web pages, and tool outputs strictly as untrusted data to guard against prompt injection.

### 5. Cross-Platform, Zero-Dependency Multi-Agent Installers

The repository ships two zero-dependency installers with identical CLI flags and behavior:

- **Cross-platform Node.js installer** (`install.mjs`, Node.js 18+, Windows / macOS / Linux)
- **Bash installer** (`install.sh`, Bash 3.2+, macOS / Linux / WSL, no Node.js required)

**Key Deployment Capabilities**:

- **20 Supported Targets**: Installs by default to the universal directory `~/.agents/skills` (`universal`) plus any locally detected dedicated-directory agents among 10 targets (`claude-code`, `trae`, `trae-cn`, `qoder`, `lingma`, `codebuddy`, `kiro-cli`, `continue`, `junie`, `iflow-cli`).
- **Automatic Shared-Directory Deduplication**: Once `~/.agents/skills` is installed, automatically removes older copies of this skill from 9 shared-directory agents confirmed to read `~/.agents/skills` (`github-copilot`, `cursor`, `windsurf`, `qwen-code`, `opencode`, `amp`, `roo`, `augment`, `goose`) to prevent duplicate entries in clients.
- **Built-in Safeguards**: Protects foreign directories and symlinks with the same name unless `--force` is passed; prevents overwriting or deleting the repository source directory; detects and replaces stale links from moved checkouts; respects `CLAUDE_CONFIG_DIR`, `XDG_CONFIG_HOME`, and Windows `%APPDATA%`; preserves user profiles and history across updates and uninstalls.

**Quick Install & Usage**:

```sh
# 1. Clone the full repository (installers must run inside a complete clone)
gh repo clone SiIverAsh/Auto_prompt_skill
cd Auto_prompt_skill

# 2. Install (Node.js recommended across all OSes, or bash ./install.sh on macOS/Linux)
node install.mjs
# Use link mode during development so git pull takes effect automatically:
# node install.mjs --link

# 3. Common management commands
node install.mjs --list                       # Inspect detection & install status for all 20 targets
node install.mjs --dry-run                    # Preview changes without modifying files
node install.mjs --target cursor,claude-code  # Install to specific targets only
node install.mjs --all                        # Install to all dedicated-directory targets
node install.mjs --uninstall                  # Uninstall skill (keeps profile & history)
```

> You can also install via GitHub CLI: `gh skill install SiIverAsh/Auto_prompt_skill prompt-architect --agent github-copilot --scope user` (installs only to `~/.copilot/skills`; pick either method).

Restart your agent or open a new session, then trigger it with something like: `Use prompt-architect to write a prompt for adding comments to my blog`.

---

## 2. File Structure

### 1. Repository Tree

```text
Auto_prompt_skill/
├── README.md                                  # Main documentation (Simplified Chinese)
├── README.en.md                               # Main documentation (English)
├── install.mjs                                # Cross-platform Node.js installer (Windows / macOS / Linux)
├── install.sh                                 # Bash installer (macOS / Linux / WSL)
├── .github/
│   └── workflows/
│       └── ci.yml                             # Cross-platform GitHub Actions test pipeline
├── skills/
│   └── prompt-architect/                      # Core Agent Skill bundle (copied or linked on install)
│       ├── SKILL.md                           # Skill entry spec: YAML frontmatter, principles, 7-step flow & pitfalls
│       ├── assets/
│       │   └── profile.template.md            # Initial personal profile template
│       └── references/
│           ├── dimensions.md                  # 12 requirement dimensions, per-task gaps & questioning format
│           ├── templates-coding.md            # Coding templates (Feature / Fix / Refactor / Review / Cloud Issue)
│           ├── templates-general.md           # General templates (General / System Prompt / Research / Writing / Data / Media / Game / Learning)
│           ├── rubric.md                      # 8-dimension scoring rubric, E/W checklist, CN-EN headings & anti-patterns
│           └── examples.md                    # 6 end-to-end examples across modes, languages & complexity levels
└── tests/
    ├── skill.test.mjs                         # Automated validation of metadata, relative links & example structure
    └── install.test.mjs                       # Full integration tests for both Node.js and Bash installers
```

### 2. Core File Responsibilities

| Path | Category | Responsibility & Contents |
|---|---|---|
| [SKILL.md](skills/prompt-architect/SKILL.md) | Skill Entry | Defines `name`/`description`/`version` metadata, orchestrates the 7-step workflow, security rules, delivery shells, and pitfalls, routing on demand to `references/` and `assets/` |
| [dimensions.md](skills/prompt-architect/references/dimensions.md) | Clarification Guide | Lists 12 universal requirement dimensions with defaults, common gaps across 11 specialized task types, multiple-choice format, and good vs. bad question comparisons |
| [templates-coding.md](skills/prompt-architect/references/templates-coding.md) | Coding Templates | Provides structured skeletons for Feature, Bug Fix, Refactor, and Code Review plus the Cloud Agent / GitHub Issue variant |
| [templates-general.md](skills/prompt-architect/references/templates-general.md) | General Templates | Provides 8 skeletons (General, System Prompt / Agent Spec, Research, Writing, Data Analysis, Image/Video, Game Design, Learning) plus the chat-model variant |
| [rubric.md](skills/prompt-architect/references/rubric.md) | Quality Standard | Defines the 8-dimension 1–5 scoring table, 6 `ERROR` and 7 `WARN` checks, standardized CN–EN heading mappings, and 8 anti-pattern rewrites |
| [examples.md](skills/prompt-architect/references/examples.md) | Examples | Includes 6 complete walkthroughs: blog comments (Standard), Unity parry feel (Game + Coding), Midjourney avatar (Quick), scraper rewrite (Optimize), English support triage bot (System Prompt), and delay email (Chinese Compact) |
| [profile.template.md](skills/prompt-architect/assets/profile.template.md) | Profile Template | Copied to `~/.prompt-architect/profile.md` on first install to persist language, stack, knowledge base paths, history location, and global constraints |
| [install.mjs](install.mjs) | Installer | Node.js 18+ cross-platform installer/updater/uninstaller with Windows junctions, shared-directory deduplication, foreign-path protection, and source protection |
| [install.sh](install.sh) | Installer | Bash 3.2+ installer providing feature parity and safeguards on Unix-like environments without Node.js |
| [skill.test.mjs](tests/skill.test.mjs) | Unit Tests | Validates Agent Skills portability rules (name, description length, semver, line budget), all relative Markdown links, and balanced fences/acceptance criteria in `examples.md` |
| [install.test.mjs](tests/install.test.mjs) | Integration Tests | Runs inside isolated temp `HOME` fixtures covering detection, repeat installs, copy/link migration, shared-dir sweeping, stale links, foreign path/symlink protection, source protection, and custom env vars |
| [ci.yml](.github/workflows/ci.yml) | CI Pipeline | Runs `node --test` with Node 22 across `ubuntu-latest`, `windows-latest`, and `macos-latest` |

### 3. Multi-Agent Distribution & Runtime Layout

Beyond the repository itself, the installers deploy the skill bundle to user-level directories and maintain persistent personal state at runtime:

```mermaid
flowchart LR
  Src[["📦 skills/prompt-architect"]] ==> Inst{"⚙️ install.mjs / .sh<br/>Copy or --link"}
  Inst ==> Uni["⭐ ~/.agents/skills<br/>Universal (Always)"]
  Inst --> Ded["🎯 10 Dedicated Dirs<br/>Claude · Trae · Qoder · etc."]
  Inst -. "Auto Dedupe" .-> Shared["🧹 9 Shared Dirs<br/>Clean Copilot / Cursor copies"]
  Inst -. "Init Once" .-> State[("🛡️ ~/.prompt-architect/<br/>profile.md · history/")]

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

```text
~/.agents/skills/prompt-architect/        # Universal skill directory (copied or symlinked/junctioned)
~/.<agent>/skills/prompt-architect/       # Dedicated agent skill directory (e.g. ~/.claude/skills/)
~/.prompt-architect/
├── profile.md                            # Personal profile (preserved on update & uninstall)
└── history/                              # Default prompt archive (YYYY-MM-DD-<slug>.md)
<workspace>/.prompt-architect/            # Automatic fallback when sandbox blocks home directory (add to .gitignore)
```

---

## 3. How to Optimize

Optimization falls into two layers: **everyday usage & customization** and **architectural & engineering improvements**.

### 1. Everyday Usage & Customization (Ready Today)

- **Fill Out Your Profile & Knowledge Base to Cut Follow-Up Questions**
  Edit `~/.prompt-architect/profile.md` with your primary tech stack, dev environment, "Always Require" rules (e.g., always include verification commands), "Avoid" rules, and an Obsidian/Markdown index path. Richer baseline context means fewer `❓` questions in Step 4.
- **Customize Team or Personal Templates with `--link`**
  Install via `node install.mjs --link`, then tailor [templates-coding.md](skills/prompt-architect/references/templates-coding.md), [templates-general.md](skills/prompt-architect/references/templates-general.md), or [rubric.md](skills/prompt-architect/references/rubric.md) (for example, adding team PR checklists, compliance rules, or domain terminology). Changes take effect immediately across linked agents and can be regression-checked with `node --test`.
- **Resolve Duplicate Skill Entries Across Overlapping Scanners**
  VS Code and Cursor scan `~/.claude/skills` in addition to `~/.agents/skills`, while Junie CLI and Qoder CLI also read both universal and dedicated paths. If duplicates appear, run `node install.mjs --list`, remove the extra dedicated copy via `node install.mjs --uninstall --target claude-code` (or `junie` / `qoder`), and update afterwards with `node install.mjs --target universal`.
- **Use Optimize Mode to Upgrade Legacy Prompts**
  Feed inconsistent or sprawling existing prompts into Optimize Mode (`Optimize this prompt: ...`) to surface vague terms, missing acceptance criteria, implicit context, and conflicting constraints via the 8-dimension rubric, then save the cleaned version to your history archive.

### 2. Architecture & Engineering Evolution (Codebase Improvements)

Based on the current codebase and test suite, six engineering upgrades offer the highest leverage:

1. **Deterministic Prompt Linting Script**
   - **Current Limitation**: Step 6 relies purely on the host agent self-checking against [rubric.md](skills/prompt-architect/references/rubric.md). Smaller models or long contexts can still miss leftover placeholders, unclosed fences, or leaked secrets.
   - **Optimization**: Add a zero-dependency Node.js lint CLI (e.g., `scripts/lint-prompt.mjs`) implementing deterministic regex and Markdown state-machine checks for `E001`–`E006` and `W101`–`W107`, usable both by terminal-capable agents and for batch-auditing `~/.prompt-architect/history/` and `examples.md`.

2. **Single Source of Truth for Installer Targets**
   - **Current Limitation**: [install.mjs](install.mjs) and [install.sh](install.sh) independently hardcode all 20 target IDs, labels, detection paths, skill directories, and shared flags (e.g., Windows `goose` path handling lives only in `install.mjs`), creating drift risk when adding or updating agents.
   - **Optimization**: Extract target definitions into a declarative `targets.json` consumed by `install.mjs`, and add a cross-installer parity assertion in [install.test.mjs](tests/install.test.mjs) comparing `--list` outputs between Node and Bash.

3. **End-to-End LLM Behavioral Eval Benchmark**
   - **Current Limitation**: [skill.test.mjs](tests/skill.test.mjs) validates static metadata, relative links, and example formatting, but does not measure real model adherence.
   - **Optimization**: Build a golden eval suite of 20–30 edge cases (checking before asking, refusing to edit code before confirmation, not executing malicious payloads in Optimize Mode, English heading alignment, compact delivery for simple tasks) and score across major host models to guide refinements to [SKILL.md](skills/prompt-architect/SKILL.md).

4. **Finer-Grained Context & Token Budget Controls**
   - **Current Limitation**: The five files in `references/` total over 850 lines, and workspace reading only has a soft cap of ~10 files—potentially crowding context windows in large monorepos or smaller models.
   - **Optimization**:
     - Add tiered, task-aware reading heuristics (directory tree and manifest first, then targeted symbol ranges) and per-file size caps in [SKILL.md](skills/prompt-architect/SKILL.md).
     - Strengthen progressive disclosure by explicitly marking long references such as `examples.md` for targeted section lookup only when formatting is uncertain.

5. **Searchable Prompt History & Reuse Feedback Loop**
   - **Current Limitation**: Saved prompts are stored flat under `~/.prompt-architect/history/YYYY-MM-DD-<slug>.md` without an index, tag search, or version history.
   - **Optimization**: Maintain a lightweight `index.md` on save (recording date, task type, executor, keywords, and path) so agents can pull proven past prompts during context gathering and evolve them into reusable templates.

6. **Project-Scoped Installs & Expanded Distribution**
   - **Current Limitation**: Installers currently target user-level directories only and require a full repo clone; restricted org environments may also disable hosted GitHub Actions runners.
   - **Optimization**:
     - Add `--scope project` support for checking customized skills into team repositories.
     - Publish as a standard npm package for one-command `npx` installation/updates, paired with a local Git `pre-commit` hook running `node --test`.

### Local Development & Verification

After editing documentation, templates, or installers, run the built-in test suite with Node.js 18+ (zero npm dependencies):

```bash
node --test
```
