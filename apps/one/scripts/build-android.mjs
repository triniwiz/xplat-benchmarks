#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const apkOut = process.argv[2];
if (!apkOut) fail('usage: node scripts/build-android.mjs <apkOut>');

function fail(message) {
  console.error(`build-android: ${message}`);
  process.exit(1);
}

function run(cmd, args, opts = {}) {
  console.log(`$ ${cmd} ${args.join(' ')}`);
  const stdio = opts.input !== undefined ? ['pipe', 'inherit', 'inherit'] : 'inherit';
  const r = spawnSync(cmd, args, { stdio, ...opts });
  if (r.error) fail(`${cmd}: ${r.error.message}`);
  if (r.status !== 0) fail(`${cmd} exited with ${r.status}`);
}

function toWslPath(winPath) {
  const abs = resolve(winPath);
  const m = /^([A-Za-z]):[\\/](.*)$/.exec(abs);
  if (!m) fail(`cannot translate Windows path to WSL: ${winPath}`);
  return `/mnt/${m[1].toLowerCase()}/${m[2].replaceAll('\\', '/')}`;
}

function shellQuote(value) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

if (!existsSync(join(APP, 'src', 'shared', 'generate.ts'))) {
  fail('missing src/shared/generate.ts; run `npm run bench -- sync one` first');
}

mkdirSync(dirname(resolve(apkOut)), { recursive: true });
const runtimeOverride = process.env.ONE_ANDROID_RUNTIME;

if (process.platform === 'linux') {
  const localOne = join(homedir(), '.local', 'bin', 'one');
  const oneBin = existsSync(localOne) ? localOne : 'one';
  const outDir = mkdtempSync(join(APP, '.one-android-out-'));
  try {
    const args = ['build', '--target', 'android', '--outdir', outDir];
    if (runtimeOverride) args.push('--runtime', resolve(runtimeOverride));
    run(oneBin, args, { cwd: APP });
    const builtApk = join(outDir, 'app.apk');
    if (!existsSync(builtApk)) fail(`expected ${builtApk}`);
    copyFileSync(builtApk, apkOut);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
} else if (process.platform === 'win32') {
  const wslApp = toWslPath(APP);
  const wslApkOut = toWslPath(apkOut);
  const wslRuntime = runtimeOverride
    ? /^[A-Za-z]:[\\/]/.test(runtimeOverride)
      ? toWslPath(runtimeOverride)
      : runtimeOverride
    : '';
  const runtimeFlag = wslRuntime ? ` --runtime ${shellQuote(wslRuntime)}` : '';
  const script = [
    'set -euo pipefail',
    '[ -z "${JAVA_HOME:-}" ] && [ -d "$HOME/.local/jdk-17" ] && export JAVA_HOME="$HOME/.local/jdk-17"',
    '[ -z "${ANDROID_HOME:-}" ] && [ -d "$HOME/Android/Sdk" ] && export ANDROID_HOME="$HOME/Android/Sdk"',
    'export PATH="$HOME/.local/bin:${JAVA_HOME:+$JAVA_HOME/bin:}${ANDROID_HOME:+$ANDROID_HOME/build-tools/37.0.0:}$PATH"',
    'command -v one >/dev/null 2>&1 || { echo "build-android: one CLI not found in WSL2 Ubuntu ($HOME/.local/bin/one)" >&2; exit 1; }',
    'CACHE="$HOME/.cache/xplatbench-one"',
    'OUT="$HOME/.cache/xplatbench-one-build"',
    'mkdir -p "$CACHE"',
    'rm -rf "$OUT"',
    'find "$CACHE" -mindepth 1 -maxdepth 1 ! -name .one -exec rm -rf {} +',
    `tar -C ${shellQuote(wslApp)} --exclude=.one --exclude=dist --exclude=build --exclude=node_modules -cf - . | tar -C "$CACHE" -xf -`,
    'cd "$CACHE"',
    `one build --target android --outdir "$OUT"${runtimeFlag}`,
    `mkdir -p "$(dirname ${shellQuote(wslApkOut)})"`,
    `cp "$OUT/app.apk" ${shellQuote(wslApkOut)}`,
  ].join('\n');
  run('wsl', ['-d', 'Ubuntu', '--', 'bash', '-s'], { input: script });
} else {
  fail(`unsupported platform ${process.platform}; run on Linux or Windows with WSL2 Ubuntu`);
}

console.log(`build-android: ${apkOut}`);
