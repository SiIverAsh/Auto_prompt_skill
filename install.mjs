#!/usr/bin/env node
import {
  constants, copyFileSync, cpSync, lstatSync, mkdirSync,
  readFileSync, readlinkSync, realpathSync, rmSync, statSync, symlinkSync, unlinkSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const skill = 'prompt-architect';
const windows = process.platform === 'win32';
// 官方文档或源码确认这些 Agent 也读取 ~/.agents/skills；再装到各自目录会让同一技能出现两次
const shared = new Set([
  'github-copilot', 'codex', 'gemini-cli', 'cursor', 'windsurf', 'qwen-code',
  'opencode', 'amp', 'roo', 'augment', 'goose',
]);
const help = `用法：node install.mjs [选项]

Windows / macOS / Linux 通用安装器，需要 Node.js 18+，无第三方依赖。
默认安装到通用目录 ~/.agents/skills（GitHub Copilot、Cursor、Codex、Gemini CLI、
OpenCode、Amp 等共用）和检测到的其他 Agent 的专用目录，并移除共用 Agent 专用目录里
本技能的旧副本，避免重复显示。

  --list               查看目标 ID、检测结果与安装状态
  --target ID[,ID...]  只安装到指定目标，可重复使用；不清理其他位置
  --all                安装到全部使用专用目录的 Agent，不论是否检测到
  --link               Windows 创建目录联接，其他平台创建符号链接
  --force              允许覆盖同名外来目录或链接
  --dry-run            预览，不修改文件
  --uninstall          从所有支持目录卸载，可配合 --target
  -h, --help           显示帮助

个人档案 ~/.prompt-architect/profile.md 首次安装时创建，更新和卸载均保留。`;

function parse(argv) {
  const options = { targets: [] };
  const switches = new Set(['list', 'all', 'link', 'force', 'dry-run', 'uninstall']);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--target' || arg.startsWith('--target=')) {
      const value = arg === '--target' ? argv[++i] : arg.slice('--target='.length);
      if (!value || value.startsWith('-')) throw new Error('--target 需要目标 ID');
      const ids = value.split(/[,\s]+/).filter(Boolean);
      if (!ids.length) throw new Error('--target 需要目标 ID');
      options.targets.push(...ids);
    } else if (arg.startsWith('--') && switches.has(arg.slice(2))) {
      options[arg.slice(2)] = true;
    } else {
      throw new Error(`未知参数：${arg}`);
    }
  }
  if (options.all && options.targets.length) throw new Error('--all 不能和 --target 同时使用');
  return options;
}

function entry(path) {
  try {
    return lstatSync(path);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function directory(path) {
  try {
    return statSync(path).isDirectory();
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

function physical(path) {
  try {
    return realpathSync(path);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR' || error.code === 'ELOOP') return null;
    throw error;
  }
}

function same(a, b) {
  return windows ? a.toLowerCase() === b.toLowerCase() : a === b;
}

function isOurs(dest) {
  try {
    return /^name:\s*prompt-architect\s*$/m.test(readFileSync(join(dest, 'SKILL.md'), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return false;
    throw error;
  }
}

function contains(parent, child) {
  const path = relative(parent, child);
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path));
}

function remove(dest, item) {
  if (item.isSymbolicLink()) unlinkSync(dest);
  else rmSync(dest, { recursive: item.isDirectory() });
}

function main(argv) {
  let options;
  try {
    options = parse(argv);
  } catch (error) {
    console.error(`错误：${error.message}\n运行 node install.mjs --help 查看用法`);
    return 2;
  }
  if (options.help) {
    console.log(help);
    return 0;
  }

  const home = resolve((windows ? process.env.USERPROFILE || process.env.HOME : process.env.HOME) || homedir());
  const config = resolve(process.env.XDG_CONFIG_HOME || join(home, '.config'));
  const claude = resolve(process.env.CLAUDE_CONFIG_DIR || join(home, '.claude'));
  const codex = resolve(process.env.CODEX_HOME || join(home, '.codex'));
  const appdata = resolve(process.env.APPDATA || join(home, 'AppData', 'Roaming'));
  const goose = windows ? join(appdata, 'Block', 'goose', 'config') : join(config, 'goose');
  const root = dirname(realpathSync(fileURLToPath(import.meta.url)));
  const source = physical(join(root, 'skills', skill));
  if (!source || !entry(join(source, 'SKILL.md'))) {
    console.error(`错误：找不到 ${join(root, 'skills', skill, 'SKILL.md')}，请在完整仓库中运行`);
    return 2;
  }
  const profile = join(home, '.prompt-architect', 'profile.md');
  const rows = [
    ['universal', '通用目录', null, join(home, '.agents', 'skills')],
    ['github-copilot', 'GitHub Copilot', null, join(home, '.copilot', 'skills')],
    ['codex', 'Codex', codex, join(codex, 'skills')],
    ['gemini-cli', 'Gemini CLI', join(home, '.gemini')],
    ['claude-code', 'Claude Code', claude, join(claude, 'skills')],
    ['cursor', 'Cursor', join(home, '.cursor')],
    ['windsurf', 'Windsurf', join(home, '.codeium', 'windsurf')],
    ['trae', 'Trae', join(home, '.trae')],
    ['trae-cn', 'Trae CN', join(home, '.trae-cn')],
    ['qoder', 'Qoder', join(home, '.qoder')],
    ['lingma', '通义灵码', join(home, '.lingma')],
    ['codebuddy', 'CodeBuddy', join(home, '.codebuddy')],
    ['qwen-code', 'Qwen Code', join(home, '.qwen')],
    ['kiro-cli', 'Kiro CLI', join(home, '.kiro')],
    ['opencode', 'OpenCode', join(config, 'opencode')],
    ['amp', 'Amp', join(config, 'amp'), join(config, 'agents', 'skills')],
    ['roo', 'Roo Code', join(home, '.roo')],
    ['augment', 'Augment', join(home, '.augment')],
    ['continue', 'Continue', join(home, '.continue')],
    ['goose', 'Goose', goose],
    ['junie', 'Junie', join(home, '.junie')],
    ['iflow-cli', 'iFlow CLI', join(home, '.iflow')],
  ].map(([id, name, detect, dir]) => ({
    id, name, detect, dir: dir || join(detect, 'skills'), shared: shared.has(id),
  }));
  const unknown = options.targets.find(id => !rows.some(row => row.id === id));
  if (unknown) {
    console.error(`错误：未知的目标：${unknown}（运行 node install.mjs --list 查看可用目标）`);
    return 2;
  }
  const pretty = path => contains(home, path) ? `~${path.slice(home.length)}` : path;
  const warn = message => console.error(`  ! ${message}`);
  const dry = options['dry-run'] ? '[dry-run] ' : '';
  // 链接指向本仓库，或是仓库移动后留下、目标名仍为本技能的失效链接，都视为本技能
  const owned = (dest, item) => {
    if (item.isSymbolicLink()) {
      const target = resolve(dirname(dest), readlinkSync(dest));
      if (same(target, source)) return true;
      if (!physical(dest)) return basename(target) === skill;
    }
    return isOurs(dest);
  };

  if (options.list) {
    console.log('ID'.padEnd(17) + 'DETECTED'.padEnd(10) + 'INSTALLED'.padEnd(11) + 'DIRECTORY  AGENT');
    for (const row of rows) {
      const dest = join(row.dir, skill);
      const item = entry(dest);
      const detected = row.shared ? 'shared' : !row.detect ? 'always' : directory(row.detect) ? 'yes' : 'no';
      const installed = !item ? '-' : item.isSymbolicLink() ? (physical(dest) ? 'link' : 'broken') :
        isOurs(dest) ? 'copy' : 'other';
      console.log(row.id.padEnd(17) + detected.padEnd(10) + installed.padEnd(11) + `${pretty(row.dir)}  ${row.name}`);
    }
    console.log('\nshared：该 Agent 读取 ~/.agents/skills，默认不再单独安装；broken：失效链接');
    return 0;
  }

  const selected = rows.filter(row => options.targets.length ? options.targets.includes(row.id) :
    options.uninstall || (!row.shared && (options.all || !row.detect || directory(row.detect))));
  const seen = new Set();
  let ok = 0;
  let failed = 0;
  let swept = 0;
  let ready = false;
  console.log(`${options.uninstall ? '卸载' : '安装'} ${skill}`);
  if (options['dry-run']) console.log('（dry-run：不会做任何改动）');
  for (const row of selected) {
    const dest = join(row.dir, skill);
    const key = windows ? dest.toLowerCase() : dest;
    if (seen.has(key)) continue;
    seen.add(key);
    try {
      const item = entry(dest);
      const link = item?.isSymbolicLink();
      if (item && !link && contains(realpathSync(dest), source)) {
        throw new Error('目标指向本仓库的源目录或其上级，不能覆盖或删除');
      }
      const ours = item && owned(dest, item);
      if (options.uninstall) {
        if (!item) continue;
        if (!ours) {
          warn(`跳过 ${row.name}：${pretty(dest)} 不是本技能，未删除`);
          continue;
        }
        if (!options['dry-run']) remove(dest, item);
        console.log(`  ${dry}- ${row.name}：${pretty(dest)}`);
      } else {
        if (item && !ours && !options.force) throw new Error('同名目标已存在且不是本技能；使用 --force 才能覆盖');
        if (!options['dry-run']) {
          mkdirSync(dirname(dest), { recursive: true });
          if (item) remove(dest, item);
          if (options.link) symlinkSync(source, dest, windows ? 'junction' : 'dir');
          else cpSync(source, dest, { recursive: true });
        }
        console.log(`  ${dry}+ ${row.name} -> ${pretty(dest)}`);
        if (row.id === 'universal') ready = true;
      }
      ok++;
    } catch (error) {
      warn(`${row.name}（${pretty(dest)}）：${error.message}`);
      failed++;
    }
  }

  // 通用目录装好后，才移除共用 Agent 专用目录里本技能的旧副本；显式 --target 时不清理
  if (ready && !options.targets.length) {
    const base = physical(rows[0].dir);
    for (const row of rows.filter(row => row.shared)) {
      const dest = join(row.dir, skill);
      try {
        const item = entry(dest);
        if (!item) continue;
        const parent = physical(row.dir);
        if (base && parent && same(base, parent)) continue;
        if (!item.isSymbolicLink() && contains(realpathSync(dest), source)) continue;
        if (!owned(dest, item)) {
          warn(`保留 ${row.name}：${pretty(dest)} 不是本技能，可能与通用目录中的技能重名`);
          continue;
        }
        if (!options['dry-run']) remove(dest, item);
        console.log(`  ${dry}- ${row.name}：移除重复副本 ${pretty(dest)}（改由 ${pretty(rows[0].dir)} 提供）`);
        swept++;
      } catch (error) {
        warn(`无法移除重复副本 ${pretty(dest)}：${error.message}`);
        failed++;
      }
    }
  }

  if (!options.uninstall && ok > 0) {
    try {
      if (entry(profile)) {
        console.log(`保留已有个人档案 ${pretty(profile)}`);
      } else if (options['dry-run']) {
        console.log(`[dry-run] 创建个人档案 ${pretty(profile)}`);
      } else {
        mkdirSync(dirname(profile), { recursive: true });
        copyFileSync(join(source, 'assets', 'profile.template.md'), profile, constants.COPYFILE_EXCL);
        console.log(`已创建个人档案 ${pretty(profile)}`);
      }
    } catch (error) {
      warn(`无法创建个人档案 ${pretty(profile)}：${error.message}`);
      failed++;
    }
  }
  console.log(`${options['dry-run'] ? 'dry-run：将' : '完成：'}${options.uninstall ? '卸载' : '安装'} ${ok} 处` +
    `${swept ? `，移除重复 ${swept} 处` : ''}，失败 ${failed} 处。`);
  if (options.uninstall) console.log(`个人档案与提示词历史已保留：${pretty(dirname(profile))}`);
  else if (ok > 0 && !options['dry-run']) console.log('重启 Agent 或新开会话，然后说“帮我写个提示词：……”');
  return failed ? 1 : 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(`错误：${error.message}`);
  process.exitCode = 1;
}
