import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { lintPrompt } from '../skills/prompt-architect/scripts/lint-prompt.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const linterPath = join(root, 'skills', 'prompt-architect', 'scripts', 'lint-prompt.mjs');

const VALID_PROMPT = `# 任务：为用户导出接口增加速率限制

## 目标
对 \`POST /api/export\` 接口增加基于用户 ID 的滑动窗口限流：每名登录用户每 10 分钟最多触发 3 次导出，超限时返回 HTTP 429 与剩余等待秒数。

## 背景
- 运行时：Node.js 22 + Fastify 5 + Redis 7（来源：\`package.json\`）
- 现有路由：\`src/routes/export.ts\`

## 需求
1. 使用现有的 \`src/lib/redis.ts\` 客户端记录用户请求时间戳，不引入额外限流依赖
2. 超限时返回状态码 \`429\`、响应头 \`Retry-After\` 及 JSON \`{"error": "rate_limited", "retryAfter": 120}\`

## 非目标
- 不修改导出文件的生成格式，不限制管理员后台的批量导出脚本

## 验收标准
- [ ] \`npm test\` 全部通过，新增测试覆盖前 3 次放行、第 4 次返回 429 及窗口过期恢复
- [ ] Redis 连接不可用时记录告警日志并降级放行，不阻塞正常导出请求
`;

test('all 7 official prompt examples pass lint-prompt with zero errors and zero warnings', () => {
  const examples = readFileSync(join(root, 'skills', 'prompt-architect', 'references', 'examples.md'), 'utf8');
  const blocks = [...examples.matchAll(/^````(markdown|text)\r?\n([\s\S]*?)^````\s*$/gm)];
  assert.equal(blocks.length, 7);
  blocks.forEach(([, kind, body], index) => {
    const res = lintPrompt(body, { unstructured: kind === 'text' });
    assert.deepEqual(res.issues, [], `Example #${index + 1} produced unexpected lint issues`);
    assert.equal(res.ok, true);
  });
});

test('detects ERROR rules E001 through E006 accurately', () => {
  assert.deepEqual(lintPrompt('   \n  ').issues.map(i => i.code), ['E001']);

  const e002 = lintPrompt(`${VALID_PROMPT}\n## 假设\n- 部署分支为 <待填分支>，负责人 {{owner}}，上线时间 [TBD]\n`);
  assert.equal(e002.ok, false);
  assert.equal(e002.issues.filter(i => i.code === 'E002').length, 3);

  const e003 = lintPrompt('# 只有标题没有标准章节\n\n请把首页按钮改成蓝色，字体调成 14px，并保持移动端布局不变，完成后运行构建检查确保没有样式回归问题。');
  assert.ok(e003.issues.some(i => i.code === 'E003'));

  const e004 = lintPrompt(`${VALID_PROMPT}\n\`\`\`ts\nconst broken = true;\n`);
  assert.ok(e004.issues.some(i => i.code === 'E004'));

  const e005 = lintPrompt('# 任务：清理过期会话\n\n## 目标\n每天凌晨清理超过 30 天未活跃的会话记录，释放存储空间并保持近 30 天内会话不受影响。\n\n## 验收标准\n所有检查均应满足线上标准。\n');
  assert.ok(e005.issues.some(i => i.code === 'E005'));

  const fakeGithubToken = `ghp_${'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6'}`;
  const e006 = lintPrompt(`${VALID_PROMPT}\n- 鉴权令牌：${fakeGithubToken}\n`);
  const secretIssue = e006.issues.find(i => i.code === 'E006');
  assert.ok(secretIssue, 'expected E006 for hardcoded GitHub token');
  assert.ok(!secretIssue.message.includes(fakeGithubToken), 'diagnostic output must mask raw secret');
});

test('detects WARN rules W101 through W107 and skips quoted or code literals', () => {
  // Quoted user words and inline code should NOT trigger W101/W105/W107
  const cleanWithQuotes = `${VALID_PROMPT}\n## 假设\n- 用户原话提到“优化一下速度”，但本次只限制导出接口频率，不改 \`TODO\` 注释与 \`path/to/mock\` 字面量\n`;
  assert.deepEqual(lintPrompt(cleanWithQuotes).issues, []);

  // Unquoted anti-patterns trigger W101, W102, W103, W104, W105, W106, W107
  const warnPrompt = `# 任务：接口改造

## 目标
你是世界顶级的后端架构专家，请按刚才讨论的方案尽量把接口改得更好，路径放在 path/to/service.ts。

## 空章节

## 验收标准
- [ ] npm test 通过
`;
  const codes = new Set(lintPrompt(warnPrompt).issues.map(i => i.code));
  for (const expected of ['W101', 'W102', 'W103', 'W104', 'W105', 'W106', 'W107']) {
    assert.ok(codes.has(expected), `expected ${expected} in [${[...codes].join(', ')}]`);
  }
});

test('CLI supports file input, stdin, YAML history frontmatter, --strict and --json', t => {
  const dir = mkdtempSync(join(tmpdir(), 'prompt-lint-cli-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const archived = join(dir, '2026-12-01-rate-limit.md');
  writeFileSync(archived, `---\ncreated: 2026-12-01\ntask_type: 编码-新功能\ntarget: 当前 Agent\noriginal_request: "优化一下导出接口"\n---\n${VALID_PROMPT}`);

  const okRun = spawnSync(process.execPath, [linterPath, '--json', archived], { encoding: 'utf8' });
  assert.equal(okRun.status, 0, okRun.stderr);
  const parsed = JSON.parse(okRun.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.warningCount, 0);

  const warnInput = `${VALID_PROMPT}\n- 补充要求：适当增加一些日志\n`;
  const nonStrict = spawnSync(process.execPath, [linterPath, '-'], { input: warnInput, encoding: 'utf8' });
  assert.equal(nonStrict.status, 0);
  assert.match(nonStrict.stdout, /W101/);

  const strict = spawnSync(process.execPath, [linterPath, '--strict', '-'], { input: warnInput, encoding: 'utf8' });
  assert.equal(strict.status, 1);

  const badArg = spawnSync(process.execPath, [linterPath, '--unknown'], { encoding: 'utf8' });
  assert.equal(badArg.status, 2);
});
