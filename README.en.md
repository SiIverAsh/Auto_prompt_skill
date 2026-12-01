# Prompt Architect

[简体中文](README.md) | **English**

**Prompt Architect** is an open-source skill (`v1.4.0`, MIT License) that helps AI understand what you actually want.

When talking to AI, we usually start with a rough idea, like:

> "Add comments to my blog" / "Build an agent that triages bug issues" / "The parry feels clunky, help me improve it"

If you hand a vague request straight to an AI, it often guesses wrong and changes things you never asked for. With **Prompt Architect**, the AI helps you think things through first—**it reads your project files, asks only a few quick multiple-choice questions, and hands you a clear, well-scoped prompt with concrete checks**.

The skill is just plain Markdown—**no server, no extra API key, and no vendor lock-in**. Install it once and use it across GitHub Copilot, Claude Code, Cursor, Windsurf, Codex, Gemini CLI, Trae, and other AI coding tools.

---

## 1. Project Features

### 1. How Does It Help You? (Core Workflow)

Just describe your idea in plain words. Prompt Architect handles the rest in 4 simple steps:

1. **Checks Your Project First, Asks Less, Saves Context**
   It takes a selective read-only look at your repo files (like `README`, dependency manifests, and relevant code) plus your personal preferences. On large repos, it searches first and reads targeted line ranges instead of swallowing whole files—and automatically skips `.env`, passwords, and private keys.
2. **Asks Only What Matters (Quick Multiple-Choice)**
   For missing details that actually change the outcome, it bundles **at most 5 multiple-choice questions** in one go, each with a recommended option and a short reason. You can reply with shorthand like `1A 2 default`.
3. **Builds from Proven Templates + Deterministic Linting**
   It picks the right structure for your task—spelling out the goal, context, constraints, **what NOT to touch**, and **how to verify it works**. Before handing it over, it validates against the rubric and a built-in zero-dependency linter (`lint-prompt.mjs`) to catch missing acceptance criteria, vague filler words ("make it better"), leftover placeholders, or accidental secrets.
4. **Hands It Over First—Never Edits Code Behind Your Back**
   You get a ready-to-copy prompt plus 4 clear options:
   - `1 Run`: Happy with it? Start executing the prompt right away.
   - `2 Save`: Store it in your prompt library for future reuse.
   - `3 Adjust`: Tell it what to tweak and get an updated version.
   - `4 Rewrite`: Translate to another language, turn into a GitHub Issue, or adapt for tools like Midjourney.

### 2. Four Modes for Different Situations

| Mode | When to Use It | What You Say | What It Does |
|---|---|---|---|
| **Standard (Default)** | Everyday features & tasks | "Write a prompt: add comments to my blog" | Checks context first, asks one quick round of key questions, then delivers |
| **Quick** | Simple tasks or in a hurry | "Quick prompt, no questions: cyberpunk avatar for Midjourney" | Skips questions, fills in sensible defaults under Assumptions, delivers fast |
| **Deep** | New projects, big refactors | "Deep mode: plan this new architecture and write a prompt" | Digs deeper (up to 2 rounds) to align on scope, trade-offs, and risks |
| **Optimize** | Fixing an existing weak prompt | "Optimize this prompt: ..." | Never runs your draft; scores it first, explains what's missing, and rewrites it cleanly |

> In non-interactive environments (cloud agents, GitHub Issues, one-shot CLI runs), it automatically skips questions, picks the recommended defaults, and labels them `(to confirm)`.

### 3. What Kinds of Prompts Can It Write?

Far more than basic coding—it includes **20 built-in task types** (see [7 full examples](skills/prompt-architect/references/examples.md)):

- **Engineering & Architecture**: New features, bug fixes, refactoring, test suites (unit / integration / E2E), performance optimization, frontend UI / interaction redesigns, architecture / technical specs (PRD / RFC), data collection & batch pipelines, code reviews, and GitHub Issue / cloud-agent task briefs
- **Building AI & Rules**: End-to-end Agent / multi-agent workflows (tool permissions, memory strategy, and loop guardrails), system prompts, and structured information extraction / classification
- **Everyday & Creative**: Research, writing & emails, executive status reports & retrospectives, data analysis, image/video generation (Midjourney, Stable Diffusion, GPT-image, Jimeng, Kling, etc.), game mechanics design, and study guides

Whether the prompt is for **your current coding agent** or for a **web chat model that can't see your files** (like ChatGPT or Claude web), it formats the context accordingly—in English or Chinese.

### 4. Learns Your Habits: Profile & Knowledge Base

- **Personal Profile (`~/.prompt-architect/profile.md`)**: Created automatically on first install. Jot down your usual tech stack, OS/IDE, and standing rules (like "always include test commands") so you never have to repeat yourself.
- **Note / Vault Lookup**: If you keep notes in Obsidian or a local Markdown folder, point your profile to the index page. It only reads notes relevant to your current task—never scanning your whole vault.
- **Prompt Archive & Auto-Index**: Choosing `Save` stores prompts cleanly under `~/.prompt-architect/history/` (or `<workspace>/.prompt-architect/` if your tool restricts home-directory access), automatically maintains a searchable `history/index.md` catalog for reuse, and masks secrets in saved requests.

### 5. One-Command Install Across 21 AI Tools (22 Targets)

The repo comes with both **Node.js** and **Bash** installers—zero third-party npm packages required:

- **Where It Installs**: Always installs to the shared universal folder `~/.agents/skills` (read by GitHub Copilot, Codex, Gemini CLI, Cursor, Windsurf, etc.), plus any detected dedicated-folder tools on your machine (like Claude Code, Trae, Lingma, Qoder, etc.).
- **No Duplicate Entries**: For tools like Copilot, Codex, Gemini CLI, and Cursor that already read `~/.agents/skills`, the installer automatically removes old copies from their dedicated folders so the skill doesn't show up twice.
- **Safe by Default**: Never overwrites unrelated folders with the same name, protects your repo source files, and always keeps your personal profile and saved history during updates or uninstalls.

**Get Started in 2 Commands:**

```sh
# 1. Clone the repository
gh repo clone SiIverAsh/Auto_prompt_skill
cd Auto_prompt_skill

# 2. Install (works on Windows / macOS / Linux; macOS / Linux can also run: bash ./install.sh)
node install.mjs

# Want to edit templates and see changes live? Use link mode:
# node install.mjs --link
```

Other handy commands:

```sh
node install.mjs --list                       # See which tools were detected and where the skill is installed
node install.mjs --dry-run                    # Preview what would happen without touching any files
node install.mjs --target cursor,claude-code  # Install only for specific tools
node install.mjs --all                        # Install to every supported dedicated tool folder
node install.mjs --uninstall                  # Uninstall the skill (keeps your profile & saved prompts)
```

> You can also install via GitHub CLI: `gh skill install SiIverAsh/Auto_prompt_skill prompt-architect --agent github-copilot --scope user` (Copilot only; pick either method).

Restart your AI tool or open a fresh chat, then say `Use prompt-architect to write a prompt for...` to get going.

---

## 2. File Structure

### 1. What's Inside the Repo?

The project is intentionally lightweight: **one main guide + five reference sheets + one prompt linter + two installers + tests**:

```text
Auto_prompt_skill/
├── LICENSE                                    # MIT open-source license
├── README.md                                  # Simplified Chinese documentation
├── README.en.md                               # English documentation (you are here)
├── install.mjs                                # Cross-platform installer (Node.js 18+)
├── install.sh                                 # macOS / Linux / WSL / Git Bash installer (no Node required)
├── .github/
│   └── workflows/
│       └── ci.yml                             # Automated CI tests across Linux, Windows & macOS
├── skills/
│   └── prompt-architect/                      # The skill bundle itself (copied or linked on install)
│       ├── SKILL.md                           # The brain: tells the AI how to check, ask, and deliver
│       ├── assets/
│       │   └── profile.template.md            # Blank starter template for your personal profile
│       ├── scripts/
│       │   └── lint-prompt.mjs                # Zero-dependency prompt linter (placeholders, fences, secrets)
│       └── references/                        # 5 reference guides loaded selectively by section
│           ├── dimensions.md                  # Questioning guide: 12 checkpoints & 20 task checklists
│           ├── templates-coding.md            # 10 engineering templates (Tests, Agent, PRD, UI, Perf, etc.) + Issue variant
│           ├── templates-general.md           # 10 general/AI templates (extraction, retro, writing, images, etc.)
│           ├── rubric.md                      # Quality checklist: 8-item scorecard + common pitfalls
│           └── examples.md                    # 7 end-to-end sample walkthroughs
└── tests/
    ├── skill.test.mjs                         # Checks skill metadata, license, links, version sync & templates
    ├── lint-prompt.test.mjs                   # Tests E001-E006 / W101-W107 rules and CLI behavior
    └── install.test.mjs                       # Tests both installers across edge cases & 22-target parity
```

### 2. What Does Each File Do?

| File | In Plain English |
|---|---|
| [SKILL.md](skills/prompt-architect/SKILL.md) | The skill's "brain": defines the 7-step flow, large-repo token efficiency, safety guardrails, and output format |
| [lint-prompt.mjs](skills/prompt-architect/scripts/lint-prompt.mjs) | Zero-dependency static prompt linter catching empty sections, placeholders, unclosed fences, secrets, and vague wording |
| [dimensions.md](skills/prompt-architect/references/dimensions.md) | Teaches the AI which 12 areas to check across all 20 task types, what's worth asking, and what to skip |
| [templates-coding.md](skills/prompt-architect/references/templates-coding.md) | Ready-made outlines for features, bug fixes, refactors, test suites, perf tuning, UI redesigns, PRDs/RFCs, building Agents, batch pipelines, code reviews, and GitHub Issues |
| [templates-general.md](skills/prompt-architect/references/templates-general.md) | Outlines for system prompts, structured extraction/classification, research, writing, status reports/retros, data analysis, images/video, games, and learning |
| [rubric.md](skills/prompt-architect/references/rubric.md) | Pre-delivery quality check: 8 scores (minimum 4/5 each), 13 rule checks, and full Chinese-English heading mappings |
| [examples.md](skills/prompt-architect/references/examples.md) | 7 full worked examples (Chinese & English, simple & complex, building Agents, coding, images, and prompt rewrites) |
| [profile.template.md](skills/prompt-architect/assets/profile.template.md) | Starter file copied to `~/.prompt-architect/profile.md` on your first install |
| [install.mjs](install.mjs) / [install.sh](install.sh) | One-command install, update, uninstall, and duplicate-cleanup scripts |
| [skill.test.mjs](tests/skill.test.mjs) / [lint-prompt.test.mjs](tests/lint-prompt.test.mjs) / [install.test.mjs](tests/install.test.mjs) | Automated test suite keeping metadata, links, linter checks, and cross-platform installer behavior rock-solid |
| [ci.yml](.github/workflows/ci.yml) | Runs tests automatically on Linux, Windows, and macOS on every push |

### 3. Where Do Files Live After Installation?

```mermaid
flowchart LR
  Src[["📦 skills/prompt-architect"]] ==> Inst{"⚙️ install.mjs / .sh<br/>Copy or --link"}
  Inst ==> Uni["⭐ ~/.agents/skills<br/>Universal (Always)"]
  Inst --> Ded["🎯 10 Dedicated Dirs<br/>Claude · Trae · Qoder · etc."]
  Inst -. "Auto Dedupe" .-> Shared["🧹 11 Shared Dirs<br/>Clean Copilot / Codex / Cursor copies"]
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

Your local folders at a glance (uninstalling never deletes your profile or saved prompts):

```text
~/.agents/skills/prompt-architect/        # Universal folder shared by most AI tools
~/.<agent>/skills/prompt-architect/       # Dedicated tool folder (e.g. ~/.claude/skills/)
~/.prompt-architect/
├── profile.md                            # Your personal preferences
└── history/                              # Saved prompt library + auto-maintained index.md catalog
<your-project>/.prompt-architect/         # Automatic fallback if your tool blocks home-dir access
```

---

## 3. How to Optimize

### 1. Getting More Out of It Today (Quick Wins)

- **Spend 2 Minutes on Your Profile to Cut Questions in Half**
  Open `~/.prompt-architect/profile.md` and list your main tech stack, OS/IDE, and standing rules (e.g., "don't add new dependencies", "always include test commands"). The more it knows upfront, the fewer questions it needs to ask.
- **Want Custom Templates? Use `--link` Mode**
  Install with `node install.mjs --link`, then edit [templates-coding.md](skills/prompt-architect/references/templates-coding.md), [templates-general.md](skills/prompt-architect/references/templates-general.md), or [rubric.md](skills/prompt-architect/references/rubric.md) right in the repo (for example, adding your team's PR review checklist). Every linked AI tool picks up your edits immediately—no reinstall needed.
- **Seeing Duplicate Skills in Your Editor?**
  VS Code and Cursor scan `~/.claude/skills` in addition to `~/.agents/skills`, and Junie/Qoder CLIs do something similar. Run `node install.mjs --list` to spot the duplicate, remove the extra copy with `node install.mjs --uninstall --target claude-code` (using whichever ID is duplicated), and update with `node install.mjs --target universal` going forward.
- **Revamp or Lint Existing Prompts**
  Have an old prompt that keeps giving inconsistent results? Paste it in with `Optimize this prompt: ...` for a full rewrite, or run `node skills/prompt-architect/scripts/lint-prompt.mjs your-prompt.md` locally for an instant static check.

### 2. Improving the Project Itself (Ideas for Contributors)

Looking at the current codebase, here are 3 high-impact ways to take the project further:

1. **Build a Real-World AI Test Suite (Evals)**
   Automated tests now cover links, templates, the static prompt linter, and 22-target parity across both installers, but don't yet benchmark live LLM behavior. A set of 20–30 realistic test cases (e.g., does it refrain from editing code before approval? does it resist prompt injection in Optimize Mode?) would let us measure real adherence across models.
2. **Support Project-Level Installs & `npx`**
   Today's installers target user-level folders and require cloning the repo first. Adding a `--scope project` flag would let teams share customized prompt standards inside a repo, and publishing an npm package would enable one-line `npx` installs.
3. **Extract a Single Declarative Target Manifest**
   `install.mjs` and `install.sh` are now verified by automated tests to keep all 22 targets, modes, and paths in lockstep; if the supported tool catalog grows much larger, extracting a single declarative manifest file will simplify adding new agents.

### Verifying Your Changes

After editing docs, templates, or installers, run all built-in automated tests from the repo root (requires Node.js 18+, no `npm install` needed):

```bash
node --test
```
