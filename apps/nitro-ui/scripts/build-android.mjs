#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ANDROID = join(APP, 'android');

const apkOutArg = process.argv[2];
if (!apkOutArg) fail('usage: node scripts/build-android.mjs <apkOut>');
const apkOut = resolve(apkOutArg);
const abis = (process.env.NITRO_UI_ABIS || 'arm64-v8a').trim() || 'arm64-v8a';

function fail(message) {
  console.error(`build-android: ${message}`);
  process.exit(1);
}

function run(cmd, args, opts = {}) {
  console.log(`$ ${cmd} ${args.join(' ')}`);
  const stdio = opts.input !== undefined ? ['pipe', 'inherit', 'inherit'] : 'inherit';
  const r = spawnSync(cmd, args, { stdio, ...opts, env: { ...process.env, ...opts.env } });
  if (r.error) fail(`${cmd}: ${r.error.message}`);
  if (r.status !== 0) fail(`${cmd} exited with ${r.status}`);
}

if (!existsSync(join(APP, 'src', 'shared', 'generate.ts'))) {
  fail('missing src/shared; run `npm run bench -- sync nitro-ui` first');
}

mkdirSync(dirname(apkOut), { recursive: true });

if (process.platform === 'win32') {
  const script = [
    'export JAVA_HOME="$HOME/.local/jdk-17"',
    'export ANDROID_HOME="$HOME/Android/Sdk"',
    'export PATH="$HOME/.bun/bin:$JAVA_HOME/bin:$PATH"',
    'set -euo pipefail',
    'WIN_APP=$(wslpath -u "$1")',
    'WIN_OUT=$(wslpath -u "$2")',
    'ABIS="$3"',
    'CACHE="$HOME/.cache/xplatbench-nitro-ui"',
    'mkdir -p "$CACHE" "$(dirname "$WIN_OUT")"',
    'rsync -rt --delete --chmod=Du+rwx,Fu+rw \\',
    '  --exclude=node_modules \\',
    '  --exclude=.nitro \\',
    '  --exclude=android/.gradle \\',
    '  --exclude=android/build \\',
    '  --exclude=android/app/build \\',
    '  --exclude=android/local.properties \\',
    '  --filter="P Modules/*/nitrogen" \\',
    '  --exclude=Modules/*/nitrogen/generated \\',
    '  "$WIN_APP/" "$CACHE/"',
    'sed -i "s/\\r$//" "$CACHE/android/gradlew"',
    'chmod +x "$CACHE/android/gradlew"',
    'cd "$CACHE"',
    'PKG_HASH=$(sha256sum package.json | awk \'{print $1}\')',
    'if [ "$(cat "$CACHE/.nitro-pkg-hash" 2>/dev/null || true)" != "$PKG_HASH" ]; then',
    '  rm -rf "$CACHE/.nitro" "$CACHE/android/build" "$CACHE/android/app/build"',
    '  printf "%s" "$PKG_HASH" > "$CACHE/.nitro-pkg-hash"',
    'fi',
    'bun install',
    'bun run nitro-ui prepare',
    'cd "$CACHE/android"',
    './gradlew :app:assembleRelease -PnitroUIAbis="$ABIS" --no-daemon --console=plain -q',
    'cp "$CACHE/android/app/build/outputs/apk/release/app-release.apk" "$WIN_OUT"',
    '',
  ].join('\n');
  run('wsl', ['-d', 'Ubuntu', '--', 'bash', '-ls', '--', APP.replaceAll('\\', '/'), apkOut.replaceAll('\\', '/'), abis], {
    cwd: APP,
    input: script,
  });
  console.log(`build-android: ${apkOut}`);
} else {
  run('bun', ['install'], { cwd: APP });
  run('bun', ['run', 'nitro-ui', 'prepare'], { cwd: APP });
  run(
    join(ANDROID, 'gradlew'),
    [':app:assembleRelease', `-PnitroUIAbis=${abis}`, '--no-daemon', '--console=plain', '-q'],
    { cwd: ANDROID },
  );
  copyFileSync(join(ANDROID, 'app/build/outputs/apk/release/app-release.apk'), apkOut);
  console.log(`build-android: ${apkOut}`);
}
