import { BenchBridge } from 'app-benchbridge';
import { Platform } from 'nitro-ui-core';
import corePkg from 'nitro-ui-core/package.json';
import rendererPkg from 'nitro-ui-renderer/package.json';
import { useSyncExternalStore, version as reactVersion } from 'react';
import { fixtureFor, type ScenarioFixture } from './shared/generate';
import { parseLaunchUrl } from './shared/protocol';
import { runPlan, type BenchAdapter, type PaintTiming } from './shared/runner';
import type { ScenarioId, Size } from './shared/scenarios';

const APP = 'nitro-ui';

export function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}
export type Store<T> = ReturnType<typeof createStore<T>>;

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get);
}

export interface MountedScenario {
  fixture: ScenarioFixture;
  gen: number;
}

export const current = createStore<MountedScenario | null>(null);
export const status = createStore(`${APP} · ready`);
export const started = createStore(false);

const now = () => performance.now();
const nextFrames = (n: number) =>
  new Promise<void>((resolve) => {
    const tick = () => (--n <= 0 ? resolve() : requestAnimationFrame(tick));
    requestAnimationFrame(tick);
  });

let pending: ((t: PaintTiming) => void) | null = null;
let mutator: ((name: string) => void) | null = null;
let mountGen = 0;
const expectPaint = () => new Promise<PaintTiming>((resolve) => (pending = resolve));

export function sentinelLayout() {
  const resolve = pending;
  if (!resolve) return;
  pending = null;
  const layout = now();
  nextFrames(1).then(() => resolve({ marks: { layout } }));
}

export function setMutator(fn: ((name: string) => void) | null) {
  mutator = fn;
}

const versions = {
  'nitro-ui-renderer': rendererPkg.version,
  'nitro-ui-core': corePkg.version,
  react: reactVersion,
};

export const adapter: BenchAdapter = {
  app: APP,
  now,
  info: () => {
    const dev = BenchBridge.getDeviceInfo();
    return {
      platform: Platform.OS,
      osVersion: dev.osVersion,
      deviceModel: dev.deviceModel,
      framework: versions,
      screenWidth: dev.screenWidth,
    };
  },
  gc: () => {
    (globalThis as { gc?: () => void }).gc?.();
    BenchBridge.gc();
  },
  align: () => nextFrames(1),
  mount(f) {
    const painted = expectPaint();
    started.set(true);
    current.set({ fixture: f, gen: ++mountGen });
    return painted;
  },
  mutate(_f, name) {
    const painted = expectPaint();
    mutator!(name);
    return painted;
  },
  async unmount() {
    pending = null;
    current.set(null);
    await nextFrames(2);
  },
};

export function show(scenario: ScenarioId, size: Size) {
  status.set(`${APP} · ${scenario}/${size}`);
  const t0 = now();
  adapter.mount(fixtureFor(scenario, size)).then(() => {
    status.set(`${APP} · ${scenario}/${size} · ${(now() - t0).toFixed(1)} ms`);
  });
}

function handleUrl(url: string | null | undefined) {
  const cmd = parseLaunchUrl(url);
  if (!cmd) return;
  if (cmd.mode === 'show') return show(cmd.scenario, cmd.size);
  runPlan(adapter, cmd.host, cmd.runId, (s) => {
    if (s.iteration === 0) status.set(`${APP} · ${s.phase} ${s.caseIndex + 1}/${s.caseCount} ${s.label}`);
  });
}

let listening = false;
export function listenForLaunchUrls() {
  if (listening) return;
  listening = true;
  BenchBridge.setUrlListener(handleUrl);
  handleUrl(BenchBridge.getInitialUrl());
}
