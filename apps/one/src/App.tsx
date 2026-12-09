import * as UI from 'one/ui';
import { useEffect } from 'react';
import { current, listenForLaunchUrls, show, started, status, useStore } from './bench';
import { List } from './List';
import { Cards, Chain, Dashboard, TextFlow, Tiles, Tree } from './scenarios';
import type { ScenarioFixture } from './shared/generate';
import { SCENARIOS, SIZES } from './shared/scenarios';
import { colors } from './shared/tokens';

const ROOT_STYLE: One.CSSProperties = {
  flex: 1,
  backgroundColor: colors.bg,
};

const SCROLL_STYLE: One.CSSProperties = {
  flex: 1,
};

function renderScenario(fixture: ScenarioFixture, gen: number) {
  const { fixture: kind, data } = fixture;
  switch (kind) {
    case 'nested-chain':
      return 'depth' in data ? <Chain data={data} gen={gen} /> : null;
    case 'tree-fanout':
      return 'root' in data ? <Tree data={data} /> : null;
    case 'flex-wrap-tiles':
      return 'tiles' in data ? <Tiles data={data} /> : null;
    case 'grid-dashboard':
      return 'stats' in data ? <Dashboard data={data} gen={gen} /> : null;
    case 'text-flow':
      return 'paragraphs' in data ? <TextFlow data={data} gen={gen} /> : null;
    case 'styled-cards':
    case 'scroll-plain':
      return 'cards' in data ? <Cards data={data} gen={gen} /> : null;
    case 'list-scroll':
      return 'items' in data ? <List data={data} gen={gen} /> : null;
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

function Status() {
  return (
    <div className="status" data-testid="status">
      {useStore(status)}
    </div>
  );
}

function Home() {
  return (
    <div className="home">
      <span className="home-title">xplat-benchmarks · One</span>
      {SCENARIOS.map((sc) => (
        <div key={sc.id} className="home-row">
          <span className="home-label">{sc.title}</span>
          {SIZES.map((size) => (
            <button
              key={size}
              type="button"
              className="home-btn"
              data-testid={`${sc.id}-${size}`}
              aria-label={`${sc.title} ${size}`}
              onClick={() => void show(sc.id, size)}
            >
              {size}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function Body() {
  const mounted = useStore(current);
  const isStarted = useStore(started);
  if (mounted && mounted.fixture.fixture === 'list-scroll') {
    return <div key={mounted.gen} className="body">{renderScenario(mounted.fixture, mounted.gen)}</div>;
  }
  return (
    <UI.Scroll style={SCROLL_STYLE}>
      {mounted ? (
        <div key={mounted.gen} className="body">
          {renderScenario(mounted.fixture, mounted.gen)}
        </div>
      ) : !isStarted ? (
        <Home />
      ) : null}
    </UI.Scroll>
  );
}

export function App() {
  useEffect(listenForLaunchUrls, []);
  return (
    <UI.SafeArea.View className="root" style={ROOT_STYLE}>
      <Status />
      <Body />
    </UI.SafeArea.View>
  );
}
