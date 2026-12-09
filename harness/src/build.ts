import { spawn } from 'node:child_process';
import { copyFileSync, createWriteStream, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { AppDef } from './apps';
import type { Platform } from './devices/types';
import { ROOT } from './paths';

export const BUILD_DIR = join(ROOT, 'build');

const ANDROID_HOME =
  process.env.ANDROID_HOME ??
  process.env.ANDROID_SDK_ROOT ??
  (process.platform === 'win32'
    ? join(homedir(), 'AppData', 'Local', 'Android', 'Sdk')
    : process.platform === 'linux'
      ? join(homedir(), 'Android', 'Sdk')
      : join(homedir(), 'Library', 'Android', 'sdk'));

const DEBUG_KEYSTORE = [
  '--key-store-path', join(homedir(), '.android', 'debug.keystore'),
  '--key-store-password', 'android',
  '--key-store-alias', 'androiddebugkey',
  '--key-store-alias-password', 'android',
];

interface Step {
  cwd: string;
  cmd: string;
  args: string[];
}

function steps(app: AppDef, platform: Platform, apkOut: string): { steps: Step[]; artifact?: string } {
  const dir = join(ROOT, app.dir);
  if (platform !== 'android') throw new Error('bench build: only --platform android is implemented so far');
  if (app.id === 'ns-core-compiled' || app.id === 'ns-core-mason-compiled') {
    return {
      steps: [{ cwd: dir, cmd: 'node', args: ['scripts/build-android.mjs', apkOut] }],
    };
  }
  if (app.id.startsWith('ns-')) {
    return {
      steps: [{ cwd: dir, cmd: 'ns', args: ['build', 'android', '--release', ...DEBUG_KEYSTORE, '--copy-to', apkOut] }],
    };
  }
  if (app.id === 'react-native') {
    return {
      steps: [{ cwd: join(dir, 'android'), cmd: './gradlew', args: ['assembleRelease', '-PreactNativeArchitectures=arm64-v8a', '--console=plain', '-q'] }],
      artifact: join(dir, 'android/app/build/outputs/apk/release/app-release.apk'),
    };
  }
  if (app.id === 'lynx') {
    return {
      steps: [
        { cwd: join(dir, 'bundle'), cmd: 'npm', args: ['run', 'build'] },
        { cwd: join(dir, 'hosts/android'), cmd: './gradlew', args: ['assembleRelease', '--console=plain', '-q'] },
      ],
      artifact: join(dir, 'hosts/android/app/build/outputs/apk/release/app-release.apk'),
    };
  }
  if (app.id === 'nsh') {
    return {
      steps: [
        { cwd: dir, cmd: 'node', args: ['scripts/prepare-android.mjs'] },
        { cwd: join(dir, 'hosts/android'), cmd: './gradlew', args: ['assembleRelease', '--console=plain', '-q'] },
      ],
      artifact: join(dir, 'hosts/android/app/build/outputs/apk/release/app-release.apk'),
    };
  }
  if (app.id === 'native-android' || app.id === 'native-android-mason' || app.id === 'native-android-compose') {
    return {
      steps: [{ cwd: dir, cmd: './gradlew', args: ['assembleRelease', '--console=plain', '-q'] }],
      artifact: join(dir, 'app/build/outputs/apk/release/app-release.apk'),
    };
  }
  if (app.id === 'dartnative') {
    return {
      steps: [{ cwd: dir, cmd: 'scripts/build-android.sh', args: [apkOut] }],
    };
  }
  if (app.id === 'whisker') {
    return {
      steps: [{ cwd: dir, cmd: 'node', args: ['scripts/build-android.mjs', apkOut] }],
    };
  }
  if (app.id === 'nitro-ui') {
    return {
      steps: [{ cwd: dir, cmd: 'node', args: ['scripts/build-android.mjs', apkOut] }],
    };
  }
  throw new Error(`No build recipe for ${app.id}`);
}

function exec(step: Step, logPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const log = createWriteStream(logPath, { flags: 'a' });
    log.write(`\n$ (cd ${step.cwd} && ${step.cmd} ${step.args.join(' ')})\n`);
    const child = spawn(step.cmd, step.args, {
      cwd: step.cwd,
      shell: process.platform === 'win32' && step.cmd !== 'node',
      env: { ...process.env, ANDROID_HOME },
    });
    child.stdout.pipe(log, { end: false });
    child.stderr.pipe(log, { end: false });
    child.on('error', reject);
    child.on('close', (code) => {
      log.end();
      code === 0 ? resolve() : reject(new Error(`${step.cmd} exited ${code}; see ${logPath}`));
    });
  });
}

export async function buildApp(app: AppDef, platform: Platform): Promise<string> {
  const outDir = join(BUILD_DIR, platform);
  const logDir = join(BUILD_DIR, 'logs');
  mkdirSync(outDir, { recursive: true });
  mkdirSync(logDir, { recursive: true });
  const apkOut = join(outDir, `${app.id}.apk`);
  const logPath = join(logDir, `${app.id}-${platform}.log`);
  const plan = steps(app, platform, apkOut);
  for (const step of plan.steps) await exec(step, logPath);
  if (plan.artifact) copyFileSync(plan.artifact, apkOut);
  if (!existsSync(apkOut)) throw new Error(`${app.id}: build finished but ${apkOut} is missing; see ${logPath}`);
  return apkOut;
}
