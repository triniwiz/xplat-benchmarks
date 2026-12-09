import { One } from 'one';
import { useSyncExternalStore } from 'react';
import { readLaunchEnvUrl } from './launchEnv';
import { fixtureFor, type ScenarioFixture } from './shared/generate';
import { parseLaunchUrl } from './shared/protocol';
import { runPlan, type BenchAdapter, type PaintTiming } from './shared/runner';
import type { ScenarioId, Size } from './shared/scenarios';

export const APP = 'one' as const;
const ONE_VERSION = '3.2.1';
const ADAPTER_GLOBAL_KEY = '__xplatBenchOneAdapter';

export interface MutationState {
  readonly shrunk: boolean;
  readonly restyled: boolean;
  readonly inserted: boolean;
  readonly gen: number;
}

export interface MountedScenario {
  readonly fixture: ScenarioFixture;
  readonly gen: number;
}

export type MutationName = 'shrink' | 'grow' | 'restyle' | 'restore' | 'insert' | 'remove';

const INITIAL_MUTATIONS: MutationState = {
  shrunk: false,
  restyled: false,
  inserted: false,
  gen: 0,
};

export function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type Store<T> = ReturnType<typeof createStore<T>>;

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

export const current = createStore<MountedScenario | null>(null);
export const mutations = createStore<MutationState>(INITIAL_MUTATIONS);
export const status = createStore(`${APP} · ready`);
export const started = createStore(false);

const MUTATIONS: Record<MutationName, () => void> = {
  shrink: () => mutations.set({ ...mutations.get(), shrunk: true, gen: ++gen }),
  grow: () => mutations.set({ ...mutations.get(), shrunk: false, gen: ++gen }),
  restyle: () => mutations.set({ ...mutations.get(), restyled: true, gen: ++gen }),
  restore: () => mutations.set({ ...mutations.get(), restyled: false, gen: ++gen }),
  insert: () => mutations.set({ ...mutations.get(), inserted: true, gen: ++gen }),
  remove: () => mutations.set({ ...mutations.get(), inserted: false, gen: ++gen }),
};

function isMutationName(name: string): name is MutationName {
  return Object.hasOwn(MUTATIONS, name);
}

const now = () => performance.now();

function nextFrames(count: number): Promise<void> {
  return new Promise((resolve) => {
    let remaining = count;
    const tick = () => {
      if (--remaining <= 0) {
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

let gen = 0;
let pending: ((timing: PaintTiming) => void) | null = null;
const expectPaint = () => new Promise<PaintTiming>((resolve) => {
  pending = resolve;
});

/** Flushes synchronous C++ layout via getBoundingClientRect and resolves after the next frame. */
export function sentinelLayout(el: HTMLDivElement | null): void {
  const resolve = pending;
  if (!resolve) return;
  pending = null;
  el?.getBoundingClientRect();
  const layout = now();
  void nextFrames(1).then(() => resolve({ marks: { layout } }));
}

let deviceSnapshot: { osVersion?: string; deviceModel?: string } = {};

async function refreshDeviceInfo(): Promise<void> {
  try {
    const info = await One.Device.getInfo();
    deviceSnapshot = {
      osVersion: info.systemVersion || undefined,
      deviceModel: info.model || undefined,
    };
  } catch {
    // One.Device is absent on Android.
  }
}

function readScreenWidth(): number | undefined {
  try {
    if (typeof window !== 'undefined' && typeof window.innerWidth === 'number' && window.innerWidth > 0) {
      return window.innerWidth;
    }
  } catch {
    // Ignore when window is unavailable.
  }
  return undefined;
}

export const adapter: BenchAdapter = {
  app: APP,
  now,
  info: () => ({
    platform: One.platform === 'android' ? 'android' : 'ios',
    osVersion: deviceSnapshot.osVersion,
    deviceModel: deviceSnapshot.deviceModel,
    framework: { one: ONE_VERSION },
    screenWidth: readScreenWidth(),
  }),
  align: () => nextFrames(1),
  mount(fixture) {
    const painted = expectPaint();
    const nextGen = ++gen;
    mutations.set({ ...INITIAL_MUTATIONS, gen: nextGen });
    started.set(true);
    current.set({ fixture, gen: nextGen });
    return painted;
  },
  mutate(_fixture, name) {
    if (!isMutationName(name)) {
      throw new Error(`Unknown mutation: ${name}`);
    }
    const painted = expectPaint();
    MUTATIONS[name]();
    return painted;
  },
  async unmount() {
    pending = null;
    current.set(null);
    mutations.set(INITIAL_MUTATIONS);
    await nextFrames(2);
  },
};

export function show(scenario: ScenarioId, size: Size): Promise<void> {
  status.set(`${APP} · ${scenario}/${size}`);
  const t0 = now();
  return adapter.mount(fixtureFor(scenario, size)).then(() => {
    status.set(`${APP} · ${scenario}/${size} · ${(now() - t0).toFixed(1)} ms`);
  });
}

const seenUrls = new Set<string>();
let listening = false;

async function handleLaunchUrl(url: string | null | undefined): Promise<void> {
  if (!url || seenUrls.has(url)) return;
  const cmd = parseLaunchUrl(url);
  if (!cmd) return;
  seenUrls.add(url);
  if (cmd.mode === 'show') {
    await show(cmd.scenario, cmd.size);
    return;
  }
  await refreshDeviceInfo();
  await runPlan(adapter, cmd.host, cmd.runId, (s) => {
    if (s.iteration === 0) {
      status.set(`${APP} · ${s.phase} ${s.caseIndex + 1}/${s.caseCount} ${s.label}`);
    }
  });
}

export function listenForLaunchUrls(): () => void {
  Reflect.set(globalThis, ADAPTER_GLOBAL_KEY, adapter);
  if (listening) return () => {};
  listening = true;
  void refreshDeviceInfo();
  void readLaunchEnvUrl().then((url) => void handleLaunchUrl(url), () => {});
  void One.Linking.initialURL().then((url) => void handleLaunchUrl(url), () => {});
  const unsubscribe = One.Linking.subscribe((url) => void handleLaunchUrl(url));
  return () => {
    listening = false;
    unsubscribe();
  };
}
