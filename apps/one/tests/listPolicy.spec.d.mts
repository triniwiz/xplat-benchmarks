import type { TestApp } from 'one/test';

export function withListScrollHeadlessShim(
  openHome: () => Promise<TestApp>,
  run: (app: TestApp) => Promise<void>,
): Promise<void>;
