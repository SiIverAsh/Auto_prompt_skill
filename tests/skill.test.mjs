import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, 'skills', 'prompt-architect');
const read = path => readFileSync(path, 'utf8').replace(/^\uFEFF/, '');

test('skill metadata meets the portable Agent Skills constraints', () => {
  const text = read(join(skill, 'SKILL.md'));
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  assert.ok(match, 'YAML frontmatter required');
  const keys = [...match[1].matchAll(/^([a-z-]+):/gm)].map(m => m[1]);
  const allowed = ['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'];
  assert.ok(keys.every(key => allowed.includes(key)));
  assert.equal(new Set(keys).size, keys.length);
  const name = /^name: ([^\r\n]+)$/m.exec(match[1])?.[1];
  assert.equal(name, 'prompt-architect');
  assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(name.length <= 64);
  const description = /^description: >-\r?\n((?:  [^\r\n]*\r?\n?)+)/m.exec(match[1])?.[1]
    .split(/\r?\n/).map(line => line.trim()).join(' ').trim();
  assert.ok(description && description.length <= 1024, `Description length: ${description?.length}`);
  assert.match(description, /system prompt/i);
  assert.match(description, /系统提示词/);
  const version = /^  version:\s*"([^"]+)"$/m.exec(match[1])?.[1];
  assert.match(version || '', /^\d+\.\d+\.\d+$/);
  assert.equal(/^license:\s*([^\r\n]+)$/m.exec(match[1])?.[1], 'MIT');
  assert.ok(existsSync(join(root, 'LICENSE')), 'LICENSE file required');
  assert.match(read(join(root, 'README.md')), new RegExp(`\`v${version.replaceAll('.', '\\.')}\``));
  assert.match(read(join(root, 'README.en.md')), new RegExp(`\`v${version.replaceAll('.', '\\.')}\``));
  assert.match(match[2], /index\.md/);
  assert.ok(match[2].split('\n').length < 500);
});

test('all relative documentation links resolve', () => {
  const files = [
    join(root, 'README.md'), join(root, 'README.en.md'), join(skill, 'SKILL.md'),
    ...readdirSync(join(skill, 'references')).filter(f => f.endsWith('.md')).map(f => join(skill, 'references', f)),
    join(skill, 'assets', 'profile.template.md'),
  ];
  for (const file of files) {
    for (const match of read(file).matchAll(/\[[^\]\n]*\]\(([^)\s]+)\)/g)) {
      const link = match[1];
      if (/^(?:https?:|#)/.test(link)) continue;
      assert.ok(existsSync(resolve(dirname(file), link.split('#')[0])), `${file}: broken link ${link}`);
    }
  }
});

test('template catalogs have synced section indexes, balanced fences and required headings', () => {
  const specs = [
    {
      file: 'templates-coding.md',
      blockCount: 10,
      unstructuredIndex: -1,
      requiredHeadings: [
        '编码-新功能', '编码-修复', '编码-重构', '测试补齐', '性能优化',
        '前端 UI / 交互改版', '架构设计 / 技术方案（PRD / RFC）',
        '构建 Agent / 智能体工作流', '数据采集 / 批处理流水线', '代码审查',
      ],
    },
    {
      file: 'templates-general.md',
      blockCount: 10,
      unstructuredIndex: 7, // 图像 / 视频生成
      requiredHeadings: [
        '通用', '系统提示词 / Agent 规范', '结构化抽取 / 分类打标',
        '调研分析', '写作', '汇报总结 / 复盘沉淀',
        '数据分析', '图像 / 视频生成', '游戏设计 / 玩法原型', '学习讲解',
      ],
    },
  ];

  for (const spec of specs) {
    const text = read(join(skill, 'references', spec.file));
    const headings = [...text.matchAll(/^## ([^\r\n]+)$/gm)].map(m => m[1].trim());
    for (const expected of spec.requiredHeadings) {
      assert.ok(headings.includes(expected), `${spec.file}: missing heading "## ${expected}"`);
    }
    const indexLine = /^\*\*目录速查\*\*[\s\S]*?\r?\n([^\r\n]+)$/m.exec(text)?.[1] || '';
    const indexed = [...indexLine.matchAll(/`([^`]+)`/g)].map(m => m[1]);
    assert.ok(indexed.length >= spec.requiredHeadings.length, `${spec.file}: incomplete section index`);
    for (const item of indexed) {
      assert.ok(headings.includes(item), `${spec.file}: index item "${item}" has no matching ## heading`);
    }
    const blocks = [...text.matchAll(/^````markdown\r?\n([\s\S]*?)^````\s*$/gm)].map(m => m[1]);
    assert.equal(blocks.length, spec.blockCount, `${spec.file}: unexpected template block count`);
    blocks.forEach((body, idx) => {
      assert.equal((body.match(/^```[^\r\n]*$/gm) || []).length % 2, 0, `${spec.file} block #${idx + 1}: unbalanced inner fence`);
      if (idx === spec.unstructuredIndex) return;
      assert.match(body, /^## 目标$/m, `${spec.file} block #${idx + 1}: missing ## 目标`);
      assert.match(body, /^## 验收标准$/m, `${spec.file} block #${idx + 1}: missing ## 验收标准`);
      const criteria = body.split(/^## 验收标准\r?\n/m)[1].split(/^## /m)[0];
      assert.ok(criteria.match(/^- \[ \]/gm)?.length >= 2, `${spec.file} block #${idx + 1}: needs >= 2 acceptance checkboxes`);
    });
  }
});

test('prompt examples have balanced fences and structured acceptance criteria', () => {
  const examples = read(join(skill, 'references', 'examples.md'));
  assert.doesNotMatch(examples, /\*\*质量自评\*\*/);
  assert.match(examples, /中文.*轻量交付|轻量交付.*中文/);
  assert.match(examples, /构建 Agent/);
  const headings = [...examples.matchAll(/^## ([^\r\n]+)$/gm)].map(m => m[1].trim());
  const indexLine = /^\*\*目录速查\*\*：([^\r\n]+)$/m.exec(examples)?.[1] || '';
  const indexed = [...indexLine.matchAll(/`([^`]+)`/g)].map(m => m[1]);
  assert.equal(indexed.length, 7);
  for (const item of indexed) {
    const prefix = item.split('：')[0];
    assert.ok(headings.some(h => h.startsWith(prefix)), `examples.md: missing heading for ${item}`);
  }
  const blocks = [...examples.matchAll(/^````(markdown|text)\r?\n([\s\S]*?)^````\s*$/gm)];
  assert.equal(blocks.length, 7);
  let chineseCount = 0;
  let englishCount = 0;
  for (const [, kind, body] of blocks) {
    assert.doesNotMatch(body, /<[^<>\n]*(?:[\u4e00-\u9fff…]|your-|insert\s)[^<>\n]*>|\{\{[^}\n]+\}\}/i);
    if (kind === 'text') continue;
    assert.match(body, /^## (?:目标|Goal)$/m);
    assert.match(body, /^## (?:验收标准|Acceptance Criteria)$/m);
    if (/^## 目标$/m.test(body)) chineseCount += 1;
    if (/^## Goal$/m.test(body)) englishCount += 1;
    const items = body.split(/^## (?:验收标准|Acceptance Criteria)\r?\n/m)[1].split(/^## /m)[0];
    assert.ok(items.match(/^- \[ \]/gm)?.length >= 2);
    assert.equal((body.match(/^```[a-z]*$/gm) || []).length % 2, 0);
  }
  assert.ok(chineseCount >= 1, 'at least one Chinese structured prompt example is required');
  assert.ok(englishCount >= 1, 'at least one English structured prompt example is required');
});
