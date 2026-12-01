#!/usr/bin/env bash
# Prompt Architect 安装脚本（macOS / Linux / WSL / Git Bash）
# 把 skills/prompt-architect 安装到各 AI Agent 的用户级技能目录。运行 ./install.sh --help 查看用法。
set -u

SKILL=prompt-architect
ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P) || exit 2
SRC="$ROOT/skills/$SKILL"
CONFIG_HOME=${XDG_CONFIG_HOME:-$HOME/.config}
CLAUDE_HOME=${CLAUDE_CONFIG_DIR:-$HOME/.claude}
CODEX_DIR=${CODEX_HOME:-$HOME/.codex}
case $(uname -s 2>/dev/null) in
  MINGW* | MSYS* | CYGWIN*)
    if [ -n "${APPDATA:-}" ] && command -v cygpath >/dev/null 2>&1; then
      APPDATA_DIR=$(cygpath -u "$APPDATA")
    else
      APPDATA_DIR=${APPDATA:-$HOME/AppData/Roaming}
    fi
    GOOSE_DIR="$APPDATA_DIR/Block/goose/config"
    ;;
  *)
    GOOSE_DIR="$CONFIG_HOME/goose"
    ;;
esac
PROFILE="$HOME/.prompt-architect/profile.md"

usage() {
  cat <<'EOF'
用法：./install.sh [选项]

把 prompt-architect 技能安装到各 AI Agent 的用户级技能目录。
默认安装到通用目录 ~/.agents/skills（GitHub Copilot、Cursor、Codex、Gemini CLI、
OpenCode、Amp 等共用）和检测到的其他 Agent 的专用目录（Claude Code、Trae 等），
并移除共用 Agent 专用目录里本技能的旧副本，避免重复显示。

选项：
  --list               列出支持的 Agent、检测结果和安装状态
  --target ID[,ID...]  只安装到指定的 Agent（ID 见 --list），可重复使用；不清理其他位置
  --all                安装到全部使用专用目录的 Agent，不论是否检测到
  --link               创建符号链接而不是复制，git pull 后自动生效
  --force              覆盖目标位置上不是本技能的同名目录或链接
  --dry-run            只显示将要执行的操作，不做任何改动
  --uninstall          卸载（默认从所有目录卸载，可配合 --target）
  -h, --help           显示本帮助

个人档案 ~/.prompt-architect/profile.md 在首次安装时创建，之后不会被覆盖或删除。
EOF
}

# 每行：ID|名称|检测目录|技能目录。检测目录为 - 表示总是安装；
# 为 = 表示该 Agent 读取 ~/.agents/skills，默认不单独安装
targets() {
  cat <<EOF
universal|通用目录|-|$HOME/.agents/skills
github-copilot|GitHub Copilot|=|$HOME/.copilot/skills
codex|Codex|=|$CODEX_DIR/skills
gemini-cli|Gemini CLI|=|$HOME/.gemini/skills
claude-code|Claude Code|$CLAUDE_HOME|$CLAUDE_HOME/skills
cursor|Cursor|=|$HOME/.cursor/skills
windsurf|Windsurf|=|$HOME/.codeium/windsurf/skills
trae|Trae|$HOME/.trae|$HOME/.trae/skills
trae-cn|Trae CN|$HOME/.trae-cn|$HOME/.trae-cn/skills
qoder|Qoder|$HOME/.qoder|$HOME/.qoder/skills
lingma|通义灵码|$HOME/.lingma|$HOME/.lingma/skills
codebuddy|CodeBuddy|$HOME/.codebuddy|$HOME/.codebuddy/skills
qwen-code|Qwen Code|=|$HOME/.qwen/skills
kiro-cli|Kiro CLI|$HOME/.kiro|$HOME/.kiro/skills
opencode|OpenCode|=|$CONFIG_HOME/opencode/skills
amp|Amp|=|$CONFIG_HOME/agents/skills
roo|Roo Code|=|$HOME/.roo/skills
augment|Augment|=|$HOME/.augment/skills
continue|Continue|$HOME/.continue|$HOME/.continue/skills
goose|Goose|=|$GOOSE_DIR/skills
junie|Junie|$HOME/.junie|$HOME/.junie/skills
iflow-cli|iFlow CLI|$HOME/.iflow|$HOME/.iflow/skills
EOF
}

say() { printf '%s\n' "$*"; }
warn() { printf '  ! %s\n' "$*" >&2; }
die() {
  printf '错误：%s\n' "$*" >&2
  exit 2
}
pretty() {
  case $1 in
    "$HOME"/*) printf '~%s' "${1#"$HOME"}" ;;
    *) printf '%s' "$1" ;;
  esac
}
physical() { (cd "$1" 2>/dev/null && pwd -P); }

is_ours() {
  [ -f "$1/SKILL.md" ] && grep -qE "^name:[[:space:]]*$SKILL[[:space:]]*\$" "$1/SKILL.md"
}

# 链接指向本仓库，或是仓库移动后留下、目标名仍为本技能的失效链接，都视为本技能
owns() {
  is_ours "$1" && return 0
  [ -L "$1" ] || return 1
  [ "$(readlink "$1")" = "$SRC" ] && return 0
  [ ! -e "$1" ] && [ "$(basename "$(readlink "$1")")" = "$SKILL" ]
}

# 目标路径（解析符号链接后）就是本仓库的技能目录或其上级目录时，删除它会删掉源文件
holds_source() {
  local p
  p=$(physical "$1")
  [ -n "$p" ] || return 1
  case "$SRC/" in
    "$p"/*) return 0 ;;
  esac
  return 1
}

LIST=0 ALL=0 LINK=0 FORCE=0 DRY=0 UNINSTALL=0 TARGET_GIVEN=0
WANT=""
while [ $# -gt 0 ]; do
  case $1 in
    --list) LIST=1 ;;
    --all) ALL=1 ;;
    --link) LINK=1 ;;
    --force) FORCE=1 ;;
    --dry-run) DRY=1 ;;
    --uninstall) UNINSTALL=1 ;;
    --target)
      [ $# -ge 2 ] || die "--target 需要参数"
      TARGET_GIVEN=1
      WANT="$WANT $2"
      shift
      ;;
    --target=*)
      TARGET_GIVEN=1
      WANT="$WANT ${1#--target=}"
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    *) die "未知参数：$1（运行 ./install.sh --help 查看用法）" ;;
  esac
  shift
done

KNOWN=$(targets | cut -d'|' -f1 | tr '\n' ' ')
KNOWN=${KNOWN% }
WANT=$(printf '%s' "$WANT" | tr ',' ' ')
set -f
WANT_IDS=""
for id in $WANT; do
  case " $KNOWN " in
    *" $id "*) WANT_IDS="$WANT_IDS $id" ;;
    *) die "未知的目标：${id}（可用：${KNOWN}）" ;;
  esac
done
set +f
[ $TARGET_GIVEN -eq 1 ] && [ -z "$WANT_IDS" ] && die "--target 需要参数"
[ -n "$WANT_IDS" ] && [ $ALL -eq 1 ] && die "--all 不能和 --target 同时使用"
[ -f "$SRC/SKILL.md" ] || die "找不到 $SRC/SKILL.md，请确认仓库完整"

if [ $LIST -eq 1 ]; then
  printf '%-16s %-9s %-10s %s\n' ID DETECTED INSTALLED 'DIRECTORY  AGENT'
  targets | while IFS='|' read -r id name detect dir; do
    case $detect in
      -) det=always ;;
      =) det=shared ;;
      *) if [ -d "$detect" ]; then det=yes; else det=no; fi ;;
    esac
    dest="$dir/$SKILL"
    if [ -L "$dest" ]; then
      if [ -e "$dest" ]; then st=link; else st=broken; fi
    elif is_ours "$dest"; then st=copy; elif [ -e "$dest" ]; then st=other; else st=-; fi
    printf '%-16s %-9s %-10s %s  %s\n' "$id" "$det" "$st" "$(pretty "$dir")" "$name"
  done
  say ""
  say "shared：该 Agent 读取 ~/.agents/skills，默认不再单独安装；broken：失效链接"
  exit 0
fi

selected() {
  targets | while IFS='|' read -r id name detect dir; do
    if [ -n "$WANT_IDS" ]; then
      case " $WANT_IDS " in *" $id "*) ;; *) continue ;; esac
    elif [ $UNINSTALL -eq 0 ]; then
      [ "$detect" = "=" ] && continue
      [ $ALL -eq 0 ] && [ "$detect" != "-" ] && [ ! -d "$detect" ] && continue
    fi
    printf '%s|%s|%s|%s\n' "$id" "$name" "$detect" "$dir"
  done
}

MODE=复制
[ $LINK -eq 1 ] && MODE=符号链接

install_one() {
  local name=$1 dest=$2
  if [ -e "$dest" ] || [ -L "$dest" ]; then
    if [ ! -L "$dest" ] && holds_source "$dest"; then
      warn "跳过 ${name}：$(pretty "$dest") 指向本仓库，不能覆盖"
      return 1
    fi
    if ! owns "$dest" && [ $FORCE -eq 0 ]; then
      warn "跳过 ${name}：$(pretty "$dest") 已存在且不是本技能（加 --force 覆盖）"
      return 1
    fi
  fi
  if [ $DRY -eq 1 ]; then
    say "  [dry-run] $name -> $(pretty "$dest")（${MODE}）"
    return 0
  fi
  if ! mkdir -p "$(dirname "$dest")"; then
    warn "无法创建目录 $(pretty "$(dirname "$dest")")"
    return 1
  fi
  if [ -L "$dest" ] || [ -f "$dest" ]; then
    rm -f "$dest"
  elif [ -e "$dest" ]; then
    rm -rf "$dest"
  fi
  if [ -e "$dest" ] || [ -L "$dest" ]; then
    warn "无法删除旧版本 $(pretty "$dest")"
    return 1
  fi
  if [ $LINK -eq 1 ]; then
    ln -s "$SRC" "$dest"
  else
    cp -R "$SRC" "$dest"
  fi || {
    warn "安装到 $(pretty "$dest") 失败"
    return 1
  }
  say "  + $name -> $(pretty "$dest")"
}

# 返回 3 表示该位置没有安装
uninstall_one() {
  local name=$1 dest=$2
  if [ -L "$dest" ]; then
    if ! owns "$dest"; then
      warn "跳过 ${name}：$(pretty "$dest") 不是本技能的链接，未删除"
      return 3
    fi
    if [ $DRY -eq 1 ]; then
      say "  [dry-run] 删除链接 $(pretty "$dest")"
      return 0
    fi
    rm -f "$dest" || {
      warn "无法删除链接 $(pretty "$dest")"
      return 1
    }
    say "  - ${name}：已删除链接 $(pretty "$dest")"
    return 0
  fi
  [ -e "$dest" ] || return 3
  if holds_source "$dest"; then
    warn "跳过 ${name}：$(pretty "$dest") 指向本仓库，未删除"
    return 1
  fi
  if ! is_ours "$dest"; then
    warn "跳过 ${name}：$(pretty "$dest") 不是本技能，未删除"
    return 3
  fi
  if [ $DRY -eq 1 ]; then
    say "  [dry-run] 删除 $(pretty "$dest")"
    return 0
  fi
  rm -rf "$dest" || {
    warn "无法删除 $(pretty "$dest")"
    return 1
  }
  say "  - ${name}：已删除 $(pretty "$dest")"
}

case $(uname -s 2>/dev/null) in
  MINGW* | MSYS* | CYGWIN*)
    [ $LINK -eq 1 ] && [ $UNINSTALL -eq 0 ] && warn "Git Bash 的 ln -s 默认会复制文件而不是创建链接；需要链接请运行 node install.mjs --link"
    ;;
esac

if [ $UNINSTALL -eq 1 ]; then
  say "卸载 $SKILL"
else
  say "安装 ${SKILL}（${MODE}）"
  say "来源：$SRC"
fi
DONE=完成：
if [ $DRY -eq 1 ]; then
  say "（dry-run：不会做任何改动）"
  DONE=dry-run：将
fi

rows=$(selected)
seen="|"
ok=0
failed=0
swept=0
ready=0
while IFS='|' read -r id name detect dir; do
  [ -n "$id" ] || continue
  dest="$dir/$SKILL"
  case $seen in *"|$dest|"*) continue ;; esac
  seen="$seen$dest|"
  if [ $UNINSTALL -eq 1 ]; then
    uninstall_one "$name" "$dest"
  else
    install_one "$name" "$dest"
  fi
  case $? in
    0)
      ok=$((ok + 1))
      [ "$id" = universal ] && ready=1
      ;;
    3) ;;
    *) failed=$((failed + 1)) ;;
  esac
done <<EOF
$rows
EOF

# 通用目录装好后，才移除共用 Agent 专用目录里本技能的旧副本；显式 --target 时不清理
if [ $UNINSTALL -eq 0 ] && [ $TARGET_GIVEN -eq 0 ] && [ $ready -eq 1 ]; then
  base=$(physical "$HOME/.agents/skills")
  while IFS='|' read -r id name detect dir; do
    [ "$detect" = "=" ] || continue
    dest="$dir/$SKILL"
    [ -e "$dest" ] || [ -L "$dest" ] || continue
    [ -n "$base" ] && [ "$(physical "$dir")" = "$base" ] && continue
    if [ ! -L "$dest" ] && holds_source "$dest"; then continue; fi
    if ! owns "$dest"; then
      warn "保留 ${name}：$(pretty "$dest") 不是本技能，可能与通用目录中的技能重名"
      continue
    fi
    if [ $DRY -eq 1 ]; then
      say "  [dry-run] 移除重复副本 $(pretty "$dest")"
    else
      if [ -L "$dest" ]; then rm -f "$dest"; else rm -rf "$dest"; fi
      if [ -e "$dest" ] || [ -L "$dest" ]; then
        warn "无法移除重复副本 $(pretty "$dest")"
        failed=$((failed + 1))
        continue
      fi
      say "  - ${name}：移除重复副本 $(pretty "$dest")（改由 ~/.agents/skills 提供）"
    fi
    swept=$((swept + 1))
  done <<EOF
$(targets)
EOF
fi

if [ $UNINSTALL -eq 1 ]; then
  if [ $ok -eq 0 ] && [ $failed -eq 0 ]; then
    say "没有找到已安装的 ${SKILL}。"
  else
    say "${DONE}卸载 $ok 处，失败 $failed 处。个人档案 $(pretty "$PROFILE") 已保留。"
  fi
else
  if [ $ok -gt 0 ]; then
    if [ -e "$PROFILE" ]; then
      say "保留已有个人档案 $(pretty "$PROFILE")"
    elif [ $DRY -eq 1 ]; then
      say "  [dry-run] 创建个人档案 $(pretty "$PROFILE")"
    elif mkdir -p "$(dirname "$PROFILE")" && cp "$SRC/assets/profile.template.md" "$PROFILE"; then
      say "已创建个人档案 $(pretty "$PROFILE")（可选填写：常用语言、技术栈、知识库路径等）"
    else
      warn "无法创建个人档案 $(pretty "$PROFILE")"
      failed=$((failed + 1))
    fi
  fi
  extra=""
  [ $swept -gt 0 ] && extra="，移除重复 $swept 处"
  say "${DONE}安装 $ok 处${extra}，失败 $failed 处。"
  [ $ok -gt 0 ] && [ $DRY -eq 0 ] && say "下一步：重启 Agent 或新开会话，然后说\"帮我写个提示词：……\"。"
fi

[ $failed -eq 0 ] || exit 1
exit 0
