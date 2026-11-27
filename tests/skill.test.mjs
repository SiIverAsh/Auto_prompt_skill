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
  assert.ok(match[2].split('\n').length < 500);
});

test('all relative documentation links resolve', () => {
  const files = [
    join(root, 'README.md'), join(skill, 'SKILL.md'),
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

test('prompt examples have balanced fences and structured acceptance criteria', () => {
  const examples = read(join(skill, 'references', 'examples.md'));
  assert.doesNotMatch(examples, /\*\*质量自评\*\*/);
  assert.match(examples, /中文.*轻量交付|轻量交付.*中文/);
  const blocks = [...examples.matchAll(/^````(markdown|text)\r?\n([\s\S]*?)^````\s*$/gm)];
  assert.equal(blocks.length, 6);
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
