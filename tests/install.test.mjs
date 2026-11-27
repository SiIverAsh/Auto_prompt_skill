import test from 'node:test';
import assert from 'node:assert/strict';
import {
  copyFileSync, existsSync, lstatSync, mkdtempSync, mkdirSync, readFileSync,
  realpathSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'skills', 'prompt-architect');
const windows = process.platform === 'win32';
const runners = windows ? ['node'] : ['node', 'bash'];
const present = path => Boolean(lstatSync(path, { throwIfNoEntry: false }));

function link(target, path) {
  mkdirSync(dirname(path), { recursive: true });
  symlinkSync(target, path, windows ? 'junction' : 'dir');
}

function fixture(t, runner) {
  const home = mkdtempSync(join(tmpdir(), 'prompt-architect-test-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^(HOME|USERPROFILE|XDG_CONFIG_HOME|CLAUDE_CONFIG_DIR)$/i.test(key)) delete env[key];
  }
  Object.assign(env, { HOME: home, USERPROFILE: home });
  const run = (options = {}, expected = 0, overrides = {}) => {
    const args = runner === 'bash' ? [join(root, 'install.sh')] :
      [join(root, 'install.mjs')];
    for (const [key, value] of Object.entries(options)) {
      args.push(`--${key}`);
      if (value !== true) args.push(value);
    }
    const command = runner === 'node' ? process.execPath : runner;
    const result = spawnSync(command, args, { env: { ...env, ...overrides }, encoding: 'utf8', timeout: 60000 });
    assert.ifError(result.error);
    assert.equal(result.status, expected, `${runner} ${args.join(' ')}\n${result.stdout}\n${result.stderr}`);
    return result.stdout;
  };
  const dest = agent => join(home, agent, 'skills', 'prompt-architect');
  return { home, env, run, dest, profile: join(home, '.prompt-architect', 'profile.md') };
}

test('node: repeated target syntax and execution outside the repository', t => {
  const { home, env } = fixture(t, 'node');
  const result = spawnSync(process.execPath, [
    join(root, 'install.mjs'), '--target=cursor', '--target', 'claude-code', '--target=cursor',
  ], {
    cwd: home, env, encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(join(home, '.cursor', 'skills', 'prompt-architect', 'SKILL.md')));
  assert.ok(existsSync(join(home, '.claude', 'skills', 'prompt-architect', 'SKILL.md')));
  assert.equal((result.stdout.match(/\+ Cursor/g) || []).length, 1);
});

test('node: help and invalid command line arguments do not install anything', t => {
  const { home, env, run } = fixture(t, 'node');
  assert.match(run({ help: true }), /node install\.mjs/);
  for (const args of [['--target'], ['--target='], ['--target', '--all'], ['--unknown']]) {
    const result = spawnSync(process.execPath, [join(root, 'install.mjs'), ...args], {
      cwd: home, env, encoding: 'utf8',
    });
    assert.equal(result.status, 2, result.stderr);
    assert.equal(existsSync(join(home, '.agents')), false);
  }
});

test('node: installer copied without the skill directory exits with a clear error', t => {
  const { home, env } = fixture(t, 'node');
  copyFileSync(join(root, 'install.mjs'), join(home, 'install.mjs'));
  const result = spawnSync(process.execPath, [join(home, 'install.mjs')], { cwd: home, env, encoding: 'utf8' });
  assert.equal(result.status, 2, result.stderr);
  assert.match(result.stderr, /SKILL\.md/);
  assert.equal(existsSync(join(home, '.agents')), false);
});

test('node: migrate an existing copied skill to a link and back', t => {
  const { run, dest, profile } = fixture(t, 'node');
  run({ target: 'universal' });
  writeFileSync(profile, 'preserve during migration');
  run({ target: 'universal', link: true });
  assert.ok(lstatSync(dest('.agents')).isSymbolicLink());
  run({ target: 'universal' });
  assert.equal(lstatSync(dest('.agents')).isSymbolicLink(), false);
  assert.equal(readFileSync(join(dest('.agents'), 'SKILL.md'), 'utf8'),
    readFileSync(join(source, 'SKILL.md'), 'utf8'));
  assert.equal(readFileSync(profile, 'utf8'), 'preserve during migration');
});

for (const runner of runners) {
  test(`${runner}: default detection, repeated install, profile preservation and listing`, t => {
    const { home, run, dest, profile } = fixture(t, runner);
    mkdirSync(join(home, '.claude'));
    mkdirSync(join(home, '.cursor'));
    run();
    for (const agent of ['.agents', '.claude']) {
      assert.equal(readFileSync(join(dest(agent), 'SKILL.md'), 'utf8'),
        readFileSync(join(source, 'SKILL.md'), 'utf8'));
    }
    for (const agent of ['.copilot', '.cursor']) assert.equal(present(dest(agent)), false);
    assert.ok(existsSync(profile));
    writeFileSync(profile, 'custom preferences');
    run();
    assert.equal(readFileSync(profile, 'utf8'), 'custom preferences');
    const list = run({ list: true });
    assert.match(list, /universal\s+always\s+copy/);
    assert.match(list, /github-copilot\s+shared\s+-/);
    run({ uninstall: true });
    assert.equal(present(dest('.agents')), false);
    assert.equal(present(dest('.claude')), false);
    assert.equal(readFileSync(profile, 'utf8'), 'custom preferences');
  });

  test(`${runner}: explicit comma-separated targets and dry-run`, t => {
    const { home, run, dest, profile } = fixture(t, runner);
    run({ target: 'cursor,claude-code', 'dry-run': true });
    assert.equal(existsSync(profile), false);
    assert.equal(existsSync(join(home, '.cursor')), false);
    run({ target: 'cursor,claude-code' });
    assert.ok(existsSync(join(dest('.cursor'), 'SKILL.md')));
    assert.ok(existsSync(join(dest('.claude'), 'SKILL.md')));
    assert.equal(existsSync(dest('.copilot')), false);
    run({ uninstall: true, target: 'cursor', 'dry-run': true });
    assert.ok(existsSync(dest('.cursor')));
    run({ uninstall: true, target: 'cursor' });
    assert.equal(existsSync(dest('.cursor')), false);
    assert.ok(existsSync(dest('.claude')));
  });

  test(`${runner}: link, repeat, uninstall and source survival`, t => {
    const { run, dest, profile } = fixture(t, runner);
    for (let i = 0; i < 2; i++) {
      run({ target: 'universal', link: true });
      assert.ok(lstatSync(dest('.agents')).isSymbolicLink());
      assert.equal(realpathSync(dest('.agents')), realpathSync(source));
    }
    run({ uninstall: true });
    assert.equal(existsSync(dest('.agents')), false);
    assert.ok(existsSync(join(source, 'SKILL.md')));
    assert.ok(existsSync(profile));
    run({ uninstall: true });
  });

  test(`${runner}: foreign directory protection and explicit overwrite`, t => {
    const { run, dest } = fixture(t, runner);
    mkdirSync(dest('.cursor'), { recursive: true });
    writeFileSync(join(dest('.cursor'), 'keep.txt'), 'foreign');
    run({ target: 'cursor' }, 1);
    run({ uninstall: true });
    assert.equal(readFileSync(join(dest('.cursor'), 'keep.txt'), 'utf8'), 'foreign');
    run({ target: 'cursor', force: true });
    assert.equal(existsSync(join(dest('.cursor'), 'keep.txt')), false);
    assert.ok(existsSync(join(dest('.cursor'), 'SKILL.md')));
  });

  test(`${runner}: reject invalid selections`, t => {
    const { run } = fixture(t, runner);
    run({ target: 'nonexistent' }, 2);
    run({ target: ',' }, 2);
    run({ target: 'cursor', all: true }, 2);
  });

  test(`${runner}: profile creation failure produces a failing exit code`, t => {
    const { home, run } = fixture(t, runner);
    writeFileSync(join(home, '.prompt-architect'), 'not a directory');
    run({ target: 'universal' }, 1);
  });

  test(`${runner}: respect custom Claude and XDG directories, install all`, t => {
    const { home, run, dest } = fixture(t, runner);
    const config = join(home, 'custom config');
    const claude = join(home, 'custom claude');
    const opencode = join(config, 'opencode', 'skills', 'prompt-architect');
    const env = { CLAUDE_CONFIG_DIR: claude, XDG_CONFIG_HOME: config };
    mkdirSync(claude);
    run({ target: 'opencode' }, 0, env);
    assert.ok(existsSync(join(opencode, 'SKILL.md')));
    run({}, 0, env);
    assert.ok(existsSync(join(claude, 'skills', 'prompt-architect', 'SKILL.md')));
    assert.equal(present(opencode), false);
    assert.equal(existsSync(dest('.claude')), false);
    run({ all: true });
    assert.ok(existsSync(join(dest('.trae-cn'), 'SKILL.md')));
    assert.ok(existsSync(join(dest('.junie'), 'SKILL.md')));
    assert.equal(present(dest('.cursor')), false);
    assert.equal(present(dest('.qwen')), false);
  });

  test(`${runner}: default install removes this skill's copies from shared directories`, t => {
    const { home, run, dest } = fixture(t, runner);
    run({ target: 'github-copilot,cursor' });
    const foreign = join(home, '.config', 'opencode', 'skills', 'prompt-architect');
    mkdirSync(foreign, { recursive: true });
    writeFileSync(join(foreign, 'keep.txt'), 'foreign');
    mkdirSync(dest('.agents'), { recursive: true });
    run({}, 1);
    assert.ok(existsSync(join(dest('.copilot'), 'SKILL.md')));
    rmSync(dest('.agents'), { recursive: true });
    run({ 'dry-run': true });
    assert.ok(existsSync(join(dest('.copilot'), 'SKILL.md')));
    assert.match(run(), /移除重复 2 处/);
    assert.ok(existsSync(join(dest('.agents'), 'SKILL.md')));
    assert.equal(present(dest('.copilot')), false);
    assert.equal(present(dest('.cursor')), false);
    assert.equal(readFileSync(join(foreign, 'keep.txt'), 'utf8'), 'foreign');
    run({ target: 'github-copilot' });
    run({ target: 'universal' });
    assert.ok(existsSync(join(dest('.copilot'), 'SKILL.md')));
  });

  test(`${runner}: shared directory linked to the universal directory is not swept`, t => {
    const { home, run, dest } = fixture(t, runner);
    mkdirSync(join(home, '.agents', 'skills'), { recursive: true });
    link(join(home, '.agents', 'skills'), join(home, '.copilot', 'skills'));
    for (let i = 0; i < 2; i++) {
      assert.doesNotMatch(run(), /移除重复/);
      assert.ok(existsSync(join(dest('.agents'), 'SKILL.md')));
    }
  });

  test(`${runner}: stale links from a moved repository are replaced, foreign ones are kept`, t => {
    const { home, run, dest } = fixture(t, runner);
    const moved = join(home, 'moved', 'skills');
    link(join(moved, 'prompt-architect'), dest('.agents'));
    run({ target: 'universal' });
    assert.equal(lstatSync(dest('.agents')).isSymbolicLink(), false);
    assert.ok(existsSync(join(dest('.agents'), 'SKILL.md')));
    link(join(moved, 'prompt-architect'), dest('.claude'));
    link(join(moved, 'other-skill'), dest('.cursor'));
    run({ target: 'cursor' }, 1);
    run({ uninstall: true });
    assert.equal(present(dest('.agents')), false);
    assert.equal(present(dest('.claude')), false);
    assert.ok(lstatSync(dest('.cursor')).isSymbolicLink());
  });

  test(`${runner}: source reached through linked parent is never removed`, t => {
    const { home, run, dest } = fixture(t, runner);
    const parent = join(home, '.agents');
    mkdirSync(parent);
    symlinkSync(join(root, 'skills'), join(parent, 'skills'), windows ? 'junction' : 'dir');
    run({ target: 'universal', force: true }, 1);
    run({ uninstall: true, target: 'universal' }, 1);
    assert.ok(existsSync(join(source, 'SKILL.md')));
    assert.equal(realpathSync(dest('.agents')), realpathSync(source));
  });

  test(`${runner}: foreign symlinks are kept unless --force, and their files survive`, t => {
    const { home, run, dest } = fixture(t, runner);
    const other = join(home, 'foreign');
    mkdirSync(other);
    writeFileSync(join(other, 'keep.txt'), 'foreign');
    link(other, dest('.cursor'));
    run({ uninstall: true });
    assert.ok(lstatSync(dest('.cursor')).isSymbolicLink());
    run({ target: 'cursor' }, 1);
    assert.ok(lstatSync(dest('.cursor')).isSymbolicLink());
    run({ target: 'cursor', force: true });
    assert.equal(lstatSync(dest('.cursor')).isSymbolicLink(), false);
    assert.ok(existsSync(join(dest('.cursor'), 'SKILL.md')));
    assert.equal(readFileSync(join(other, 'keep.txt'), 'utf8'), 'foreign');
  });
}
