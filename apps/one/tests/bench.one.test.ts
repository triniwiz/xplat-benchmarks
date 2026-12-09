import { expect, open, test } from 'one/test';
import { fixtureFor, generateFixture } from '../src/shared/generate';
import type { BenchAdapter } from '../src/shared/runner';
import { getScenario, SCENARIOS, SIZES, type ScenarioId } from '../src/shared/scenarios';
import { withListScrollHeadlessShim } from './listPolicy.spec.mjs';

function isBenchAdapter(value: unknown): value is BenchAdapter {
  return (
    typeof value === 'object' &&
    value !== null &&
    'app' in value &&
    'info' in value &&
    'mount' in value &&
    'mutate' in value &&
    'unmount' in value &&
    typeof value.info === 'function' &&
    typeof value.mount === 'function' &&
    typeof value.mutate === 'function' &&
    typeof value.unmount === 'function'
  );
}

function getLiveAdapter(): BenchAdapter {
  const live = Reflect.get(globalThis, '__xplatBenchOneAdapter');
  if (!isBenchAdapter(live)) {
    throw new Error('Expected live BenchAdapter on globalThis after opening app');
  }
  return live;
}

function requireBody(): HTMLElement {
  if (!document.body) {
    throw new Error('Expected rendered document.body');
  }
  return document.body;
}

function getTreeFrame(): Element {
  const frame = requireBody().querySelector('.tree-frame');
  if (!frame) {
    throw new Error('Expected .tree-frame element in rendered DOM');
  }
  return frame;
}

function bodyText(): string {
  return requireBody().textContent ?? '';
}

function countElementsByText(selector: string, text: string): number {
  let matches = 0;
  for (const el of requireBody().querySelectorAll(selector)) {
    if (el.textContent === text) matches += 1;
  }
  return matches;
}

test('home screen renders status bar and all scenario buttons', async () => {
  const app = await open('/');
  await app.clock.settle();

  await expect(app.getByTestId('status')).toHaveText('one · ready');
  expect(bodyText().includes('xplat-benchmarks · One')).toBe(true);

  for (const sc of SCENARIOS) {
    for (const size of SIZES) {
      await expect(app.getByTestId(`${sc.id}-${size}`)).toExist();
    }
  }
});

test('deep link route /run renders app shell without 404', async () => {
  const app = await open('/run?host=127.0.0.1:9797&run=r1');
  await app.clock.settle();
  await expect(app.getByTestId('status')).toHaveText('one · ready');
  expect(bodyText().includes('xplat-benchmarks · One')).toBe(true);
});

test('deep link route /show renders app shell without 404', async () => {
  const app = await open('/show?scenario=nested-chain&size=S');
  await app.clock.settle();
  await expect(app.getByTestId('status')).toHaveText('one · ready');
  expect(bodyText().includes('xplat-benchmarks · One')).toBe(true);
});

const MOUNT_CASES: readonly {
  scenario: ScenarioId;
  expectedText?: string;
}[] = [
  { scenario: 'nested-chain', expectedText: 'depth 32' },
  { scenario: 'tree-fanout' },
  {
    scenario: 'flex-wrap-tiles',
    expectedText: generateFixture('flex-wrap-tiles', 'S', getScenario('flex-wrap-tiles').sizes.S).tiles[0].title,
  },
  { scenario: 'grid-dashboard', expectedText: 'Layout dashboard' },
  {
    scenario: 'text-flow',
    expectedText: generateFixture('text-flow', 'S', getScenario('text-flow').sizes.S).paragraphs[0].text,
  },
  {
    scenario: 'styled-cards',
    expectedText: generateFixture('styled-cards', 'S', getScenario('styled-cards').sizes.S).cards[0].title,
  },
  {
    scenario: 'scroll-plain',
    expectedText: generateFixture('scroll-plain', 'S', getScenario('scroll-plain').sizes.S).cards[0].title,
  },
];

for (const { scenario, expectedText } of MOUNT_CASES) {
  test(`tapping ${scenario} S mounts scenario and reports elapsed ms`, async () => {
    const app = await open('/');
    await app.clock.settle();

    await app.getByTestId(`${scenario}-S`).tap();
    await app.clock.settle();

    const statusText = await app.getByTestId('status').text();
    expect(statusText.includes(`one · ${scenario}/S ·`)).toBe(true);
    expect(statusText.includes('ms')).toBe(true);

    if (expectedText) {
      expect(bodyText().includes(expectedText)).toBe(true);
    }
  });
}

test('relayout-resize shrink and grow mutations complete cleanly through adapter', async () => {
  const app = await open('/');
  await app.clock.settle();

  const live = getLiveAdapter();
  expect(live.app).toBe('one');
  expect(live.info().framework).toEqual({ one: '3.2.1' });

  const fixture = fixtureFor('relayout-resize', 'S');
  const mountPromise = live.mount(fixture);
  await app.clock.settle();
  const mountTiming = await mountPromise;
  expect(typeof mountTiming?.marks?.layout).toBe('number');

  const frame = getTreeFrame();
  const fullWidth = frame.getBoundingClientRect().width;
  expect(fullWidth > 0).toBe(true);

  const shrinkPromise = live.mutate(fixture, 'shrink');
  await app.clock.settle();
  const shrinkTiming = await shrinkPromise;
  expect(typeof shrinkTiming?.marks?.layout).toBe('number');
  expect(frame.className.includes('shrunk')).toBe(true);
  expect(frame.getBoundingClientRect().width < fullWidth).toBe(true);

  const growPromise = live.mutate(fixture, 'grow');
  await app.clock.settle();
  const growTiming = await growPromise;
  expect(typeof growTiming?.marks?.layout).toBe('number');
  expect(frame.className.includes('shrunk')).toBe(false);
  expect(frame.getBoundingClientRect().width).toBe(fullWidth);

  const unmountPromise = live.unmount();
  await app.clock.settle();
  await unmountPromise;
}, { targets: ['headless'] });

test('relayout-style restyle and restore mutations complete cleanly through adapter', async () => {
  const app = await open('/');
  await app.clock.settle();

  const live = getLiveAdapter();
  const fixture = fixtureFor('relayout-style', 'S');

  const mountPromise = live.mount(fixture);
  await app.clock.settle();
  await mountPromise;

  const frame = getTreeFrame();

  const restylePromise = live.mutate(fixture, 'restyle');
  await app.clock.settle();
  const restyleTiming = await restylePromise;
  expect(typeof restyleTiming?.marks?.layout).toBe('number');
  expect(frame.className.includes('restyled')).toBe(true);

  const restorePromise = live.mutate(fixture, 'restore');
  await app.clock.settle();
  const restoreTiming = await restorePromise;
  expect(typeof restoreTiming?.marks?.layout).toBe('number');
  expect(frame.className.includes('restyled')).toBe(false);

  const unmountPromise = live.unmount();
  await app.clock.settle();
  await unmountPromise;
}, { targets: ['headless'] });

test('insert-remove insert and remove mutations complete cleanly through adapter', async () => {
  const app = await open('/');
  await app.clock.settle();

  const live = getLiveAdapter();
  const fixture = fixtureFor('insert-remove', 'S');
  const data = generateFixture('flex-wrap-tiles', 'S', getScenario('insert-remove').sizes.S);
  const insertedTileTitle = data.insert[0].title;

  const mountPromise = live.mount(fixture);
  await app.clock.settle();
  await mountPromise;

  expect(requireBody().querySelectorAll('.tile').length).toBe(data.tiles.length);
  const countBefore = countElementsByText('.tile-title', insertedTileTitle);

  const insertPromise = live.mutate(fixture, 'insert');
  await app.clock.settle();
  const insertTiming = await insertPromise;
  expect(typeof insertTiming?.marks?.layout).toBe('number');
  expect(requireBody().querySelectorAll('.tile').length).toBe(data.tiles.length + data.insert.length);
  expect(countElementsByText('.tile-title', insertedTileTitle) > countBefore).toBe(true);

  const removePromise = live.mutate(fixture, 'remove');
  await app.clock.settle();
  const removeTiming = await removePromise;
  expect(typeof removeTiming?.marks?.layout).toBe('number');
  expect(requireBody().querySelectorAll('.tile').length).toBe(data.tiles.length);
  expect(countElementsByText('.tile-title', insertedTileTitle)).toBe(countBefore);

  const unmountPromise = live.unmount();
  await app.clock.settle();
  await unmountPromise;
}, { targets: ['headless'] });

test('tapping list-scroll S mounts virtual list and reports elapsed ms', async () => {
  const firstTitle = generateFixture('list-scroll', 'S', getScenario('list-scroll').sizes.S).items[0].title;
  await withListScrollHeadlessShim(
    () => open('/'),
    async (app) => {
      await app.clock.settle();
      await app.getByTestId('list-scroll-S').tap();
      await app.clock.settle();

      const statusText = await app.getByTestId('status').text();
      expect(statusText.includes('one · list-scroll/S ·')).toBe(true);
      expect(statusText.includes('ms')).toBe(true);
      expect(bodyText().includes(firstTitle)).toBe(true);
    },
  );
});
