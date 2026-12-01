#!/usr/bin/env node
import { readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `用法：node lint-prompt.mjs [选项] [文件路径 | -]

对照 rubric.md 检查清单（E001–E006 / W101–W107）对提示词执行零依赖确定性质检。
未传文件路径或传入 - 时从标准输入读取；支持直接检查提示词正文、四反引号包裹块或带 YAML 头部的历史归档文件。

选项：
  --unstructured  按图像/视频等非结构化短指令检查（跳过 E003、E005、W103 及最小字数检查）
  --strict        将 WARN 也视为未通过（退出码返回 1）
  --json          输出 JSON 结构化结果
  -h, --help      显示帮助`;

const SECRET_RULES = [
  [/-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/, 'PEM 私钥头'],
  [/\bsk-(?:proj-|ant-|live-|test-)?[A-Za-z0-9_-]{20,}\b/, 'API 密钥 (sk-*)'],
  [/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{25,}\b|\bgithub_pat_[A-Za-z0-9_]{30,}\b/, 'GitHub 访问令牌'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'AWS Access Key ID'],
  [/\bxox[baprs]-[A-Za-z0-9-]{20,}\b/, 'Slack 令牌'],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, 'Google API 密钥'],
  [
    /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^/\s:@]+:[^/\s@*<>${}]{4,}@[^/\s]+/i,
    '含明文密码的连接串',
  ],
  [
    /\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|auth[_-]?token|private[_-]?key|password|passwd)\s*[:=]\s*['"](?!\*{2,}|<|\$\{?[A-Za-z_]|process\.env|os\.environ|os\.getenv|YOUR_|your_|example|placeholder|changeme|null|undefined)[^'"\s]{10,}['"]/i,
    '硬编码密钥或口令字面量',
  ],
];

const ANGLE_PLACEHOLDER = /<[^<>\n]*(?:[\u4e00-\u9fff…]|\.{3}|your-[a-z0-9_-]*|insert\s+[^<>\n]*)[^<>\n]*>/i;
const MUSTACHE_PLACEHOLDER = /(?<!\$)\{\{[^{}\n]+\}\}/;
const BRACKET_PLACEHOLDER = /【待补充】|\[待定\]|\[TBD\]/i;
const BARE_TBD = /(?<!\[)\bTBD\b(?!\])/;
const VAGUE_ZH = /(?:一些|适当|尽量|尽可能|等等|更好|合理|优化一下)/;
const VAGUE_EN = /\b(?:some|appropriate|try to|as much as possible|better|clean(?!\s+(?:up|install|room|slate)\b)|properly|optimize|as needed)\b|\betc\.(?!\w)/i;
const CONTEXT_DEP_ZH = /(?:如上所述|按刚才讨论的|刚才说的|按之前说的|上面提到的|前面讨论的)/;
const CONTEXT_DEP_EN = /\b(?:as mentioned above|as discussed|like before|the previous approach)\b/i;
const PERSONA_ZH = /(?:世界顶级|最顶尖的专家|宇宙最强|殿堂级专家)/;
const PERSONA_EN = /\b(?:world-class|10x engineer|best-in-class expert|top\s*1%\s*expert)\b/i;
const SUSPECT_PLACEHOLDER = /\b(?:TODO|FIXME)\b|\?{3,}|\bxxx+\b|\bpath\/to\//i;

function stripInlineCode(line) {
  return line.replace(/(`+)(?:(?!\1).)+?\1/g, match => ' '.repeat(match.length));
}

function stripQuotes(line) {
  return line
    .replace(/"[^"\n]*"/g, match => ' '.repeat(match.length))
    .replace(/“[^”\n]*”|‘[^’\n]*’|「[^」\n]*」|『[^』\n]*』/g, match => ' '.repeat(match.length))
    .replace(/(?<![A-Za-z0-9])'[^'\n]+'(?![A-Za-z0-9])/g, match => ' '.repeat(match.length));
}

function maskSecret(sample) {
  if (sample.length <= 10) return '***';
  return `${sample.slice(0, 4)}***${sample.slice(-3)}`;
}

function unwrapInput(raw) {
  let text = String(raw ?? '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  let offset = 0;

  // 支持直接检查 history/ 下带 YAML 元数据的归档文件
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (fm && /^(?:created|task_type|target|original_request):/m.test(fm[1])) {
    offset += fm[0].split('\n').length - 1;
    text = text.slice(fm[0].length);
  }

  // 支持直接传入单个四反引号包裹的交付块
  const leadTrimmed = text.replace(/^\n+/, '');
  const leadLines = text.length - leadTrimmed.length;
  const outer = /^(`{4,})(?:markdown|md|text)?[ \t]*\n([\s\S]*?)\n\1[ \t]*\s*$/.exec(leadTrimmed);
  if (outer && !new RegExp(`^ {0,3}${outer[1]}`, 'm').test(outer[2])) {
    offset += leadLines + 1;
    text = outer[2];
  }

  return { body: text, offset };
}

export function lintPrompt(raw, options = {}) {
  const unstructured = Boolean(options.unstructured);
  const { body, offset } = unwrapInput(raw);
  const issues = [];
  const add = (code, severity, message, line = null) => {
    issues.push(line ? { code, severity, message, line } : { code, severity, message });
  };

  if (!body.trim()) {
    add('E001', 'ERROR', '提示词内容为空');
    return summarize(issues);
  }

  const lines = body.split('\n');
  let openFence = null;
  const parsed = lines.map((rawLine, index) => {
    const lineNo = index + 1 + offset;
    if (!openFence) {
      const open = /^ {0,3}(`{3,}|~{3,})([^\n]*)$/.exec(rawLine);
      if (open && !(open[1][0] === '`' && open[2].includes('`'))) {
        openFence = { char: open[1][0], length: open[1].length, line: lineNo };
        return { rawLine, lineNo, inCode: true };
      }
      return { rawLine, lineNo, inCode: false };
    }
    const close = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(rawLine);
    if (close && close[1][0] === openFence.char && close[1].length >= openFence.length) {
      openFence = null;
    }
    return { rawLine, lineNo, inCode: true };
  });

  if (openFence) {
    add('E004', 'ERROR', `代码块围栏没有闭合（起始于第 ${openFence.line} 行）`, openFence.line);
  }

  const seenPerRuleLine = new Set();
  const once = (code, severity, message, lineNo, token = message) => {
    const key = `${code}:${lineNo}:${token}`;
    if (seenPerRuleLine.has(key)) return;
    seenPerRuleLine.add(key);
    add(code, severity, message, lineNo);
  };

  for (const { rawLine, lineNo, inCode } of parsed) {
    for (const angle of rawLine.matchAll(new RegExp(ANGLE_PLACEHOLDER.source, 'gi'))) {
      once('E002', 'ERROR', `残留占位符：${angle[0]}`, lineNo, angle[0]);
    }

    for (const [pattern, label] of SECRET_RULES) {
      const hit = pattern.exec(rawLine);
      if (hit) {
        once('E006', 'ERROR', `检测到疑似敏感值（${label}：${maskSecret(hit[0])}），请改写为环境变量或配置读取方式`, lineNo, label);
      }
    }

    if (inCode) continue;

    const noCode = stripInlineCode(rawLine);
    for (const mustache of noCode.matchAll(new RegExp(MUSTACHE_PLACEHOLDER.source, 'g'))) {
      once('E002', 'ERROR', `残留占位符：${mustache[0]}`, lineNo, mustache[0]);
    }

    for (const bracket of noCode.matchAll(new RegExp(BRACKET_PLACEHOLDER.source, 'gi'))) {
      once('E002', 'ERROR', `残留占位符：${bracket[0]}`, lineNo, bracket[0].toUpperCase());
    }

    const prose = stripQuotes(noCode);
    if (BARE_TBD.test(prose)) once('E002', 'ERROR', '残留占位符：TBD', lineNo, 'TBD');

    const vague = VAGUE_ZH.exec(prose) || VAGUE_EN.exec(prose);
    if (vague) once('W101', 'WARN', `包含模糊词“${vague[0]}”，建议改为可核对的数字、范围或命令`, lineNo);

    const ctxDep = CONTEXT_DEP_ZH.exec(prose) || CONTEXT_DEP_EN.exec(prose);
    if (ctxDep) once('W102', 'WARN', `依赖对话上下文的表述“${ctxDep[0]}”，提示词应保持自包含`, lineNo);

    const persona = PERSONA_ZH.exec(prose) || PERSONA_EN.exec(prose);
    if (persona) once('W105', 'WARN', `包含夸张人设“${persona[0]}”，建议改为具体职责与约束`, lineNo);

    const suspect = SUSPECT_PLACEHOLDER.exec(prose);
    if (suspect) once('W107', 'WARN', `疑似未替换占位符“${suspect[0]}”`, lineNo);
  }

  const headings = [];
  parsed.forEach((item, idx) => {
    if (item.inCode) return;
    const m = /^(#{1,6})\s+(.+?)\s*$/.exec(item.rawLine);
    if (m) headings.push({ level: m[1].length, title: m[2].trim(), idx, lineNo: item.lineNo });
  });

  if (!unstructured) {
    const hasGoal = headings.some(h => h.level === 2 && /^(?:目标|Goal)$/i.test(h.title));
    const acceptance = headings.find(h => h.level === 2 && /^(?:验收标准|Acceptance Criteria)$/i.test(h.title));
    if (!hasGoal || !acceptance) {
      const missing = [
        !hasGoal ? '「目标 / Goal」' : null,
        !acceptance ? '「验收标准 / Acceptance Criteria」' : null,
      ].filter(Boolean).join(' 和 ');
      add('E003', 'ERROR', `结构化提示词缺少 ${missing} 章节`);
    }

    if (acceptance) {
      const nextH2 = headings.find(h => h.idx > acceptance.idx && h.level <= 2);
      const endIdx = nextH2 ? nextH2.idx : parsed.length;
      let itemCount = 0;
      for (let i = acceptance.idx + 1; i < endIdx; i++) {
        if (parsed[i].inCode) continue;
        if (/^\s*(?:[-*+]|\d+\.)\s+\S/.test(parsed[i].rawLine)) itemCount++;
      }
      if (itemCount === 0) {
        add('E005', 'ERROR', `「${acceptance.title}」一节没有任何验收条目`, acceptance.lineNo);
      } else if (itemCount === 1) {
        add('W103', 'WARN', `「${acceptance.title}」只有 1 条，建议至少提供 2 条可检查项`, acceptance.lineNo);
      }
    }
  }

  for (let i = 0; i < headings.length; i++) {
    const current = headings[i];
    if (current.level < 2) continue;
    const nextBoundary = headings.slice(i + 1).find(h => h.level <= current.level);
    const endIdx = nextBoundary ? nextBoundary.idx : parsed.length;
    let hasBody = false;
    for (let lineIdx = current.idx + 1; lineIdx < endIdx; lineIdx++) {
      const item = parsed[lineIdx];
      if (!item.inCode && /^#{1,6}\s+/.test(item.rawLine)) continue;
      if (item.rawLine.trim().length > 0) {
        hasBody = true;
        break;
      }
    }
    if (!hasBody) {
      add('W104', 'WARN', `空章节：「${current.title}」`, current.lineNo);
    }
  }

  if (body.length > 12000) {
    add('W106', 'WARN', `提示词过长（${body.length} 字符 > 12000），建议精简背景或拆分任务`);
  } else if (!unstructured) {
    const cjkCount = (body.match(/[\u4e00-\u9fff]/g) || []).length;
    if (cjkCount >= 10) {
      const asciiWords = (body.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_./-]+/g) || []).length;
      const unitCount = cjkCount + asciiWords;
      if (unitCount < 80) {
        add('W106', 'WARN', `结构化中文提示词过短（${unitCount} 字/词 < 80）`);
      }
    } else {
      const words = body.trim().split(/\s+/).filter(Boolean).length;
      if (words < 40) {
        add('W106', 'WARN', `结构化英文提示词过短（${words} 词 < 40 词）`);
      }
    }
  }

  return summarize(issues);
}

function summarize(issues) {
  const errors = issues.filter(item => item.severity === 'ERROR');
  const warnings = issues.filter(item => item.severity === 'WARN');
  return {
    ok: errors.length === 0,
    errorCount: errors.length,
    warningCount: warnings.length,
    issues,
  };
}

function parseArgs(argv) {
  const options = { unstructured: false, strict: false, json: false, help: false, file: null };
  for (const arg of argv) {
    if (arg === '-h' || arg === '--help') options.help = true;
    else if (arg === '--unstructured') options.unstructured = true;
    else if (arg === '--strict') options.strict = true;
    else if (arg === '--json') options.json = true;
    else if (arg !== '-' && arg.startsWith('-')) throw new Error(`未知参数：${arg}`);
    else if (options.file === null) options.file = arg;
    else throw new Error(`多余的文件参数：${arg}`);
  }
  return options;
}

function main(argv) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`错误：${error.message}\n运行 node lint-prompt.mjs --help 查看用法`);
    return 2;
  }
  if (options.help) {
    console.log(HELP);
    return 0;
  }
  if (!options.file && process.stdin.isTTY) {
    console.error('错误：请指定提示词文件路径，或通过标准输入传入内容（运行 --help 查看用法）');
    return 2;
  }

  let input;
  try {
    input = !options.file || options.file === '-'
      ? readFileSync(0, 'utf8')
      : readFileSync(resolve(options.file), 'utf8');
  } catch (error) {
    console.error(`错误：无法读取输入：${error.message}`);
    return 2;
  }

  const result = lintPrompt(input, { unstructured: options.unstructured });
  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
  } else if (result.issues.length === 0) {
    console.log('通过：0 个错误，0 个警告。');
  } else {
    for (const issue of result.issues) {
      const loc = issue.line ? `第 ${issue.line} 行 ` : '';
      console.log(`[${issue.severity}] ${issue.code} ${loc}${issue.message}`);
    }
    console.log(`\n汇总：${result.errorCount} 个错误，${result.warningCount} 个警告。`);
  }

  if (result.errorCount > 0 || (options.strict && result.warningCount > 0)) return 1;
  return 0;
}

const isMain = process.argv[1] && (() => {
  try {
    return realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) {
  process.exitCode = main(process.argv.slice(2));
}
