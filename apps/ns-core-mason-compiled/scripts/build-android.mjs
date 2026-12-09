#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(APP, 'platforms', 'compiled', 'android');
const APK_DIR = join(OUT, 'build', 'outputs', 'apk', 'release');
const COMPILER_BIN = join(APP, 'node_modules', '@nstudio', 'nativescript-compiler', 'bin', 'ns-compiled.js');

function fail(message) {
  console.error(`build-android: ${message}`);
  process.exit(1);
}

const apkOutArg = process.argv[2];
if (!apkOutArg) fail('usage: node scripts/build-android.mjs <apkOut>');
const apkOut = resolve(apkOutArg);

if (!existsSync(join(APP, 'app', 'shared', 'generate.ts')) || !existsSync(join(APP, 'app', 'ns-common', 'shell.ts'))) {
  fail('missing synced app/shared or app/ns-common; run `npm run bench -- sync ns-core-mason-compiled` first');
}
if (!existsSync(COMPILER_BIN)) {
  fail('missing @nstudio/nativescript-compiler; run `npm install` in apps/ns-core-mason-compiled first');
}

const args = [
  COMPILER_BIN,
  '.',
  '--platform', 'android',
  '--out', 'platforms/compiled/android',
  '--bundle', 'org.xplatbench.nscoremasoncompiled',
  '--build',
];

const debugKeystore = join(homedir(), '.android', 'debug.keystore');
if (existsSync(debugKeystore)) {
  args.push(
    '--key-store-path', debugKeystore,
    '--key-store-password', 'android',
    '--key-store-alias', 'androiddebugkey',
    '--key-store-alias-password', 'android',
  );
}

console.log(`$ ${process.execPath} ${args.join(' ')}`);
const r = spawnSync(process.execPath, args, { cwd: APP, stdio: 'inherit' });
if (r.error) fail(`${process.execPath}: ${r.error.message}`);
if (r.status !== 0) fail(`ns-compiled exited with ${r.status}`);

const apkName = existsSync(APK_DIR)
  ? readdirSync(APK_DIR).sort().find((f) => f.endsWith('-release.apk'))
  : undefined;
if (!apkName) fail(`no *-release.apk found in ${APK_DIR}`);

mkdirSync(dirname(apkOut), { recursive: true });
copyFileSync(join(APK_DIR, apkName), apkOut);
console.log(`build-android: ${apkOut}`);
