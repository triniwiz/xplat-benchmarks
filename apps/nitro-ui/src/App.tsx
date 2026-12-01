import { useEffect, useMemo, type ReactNode } from 'react';
import { ScrollView, ScrollViewContent, TapGestureRecognizer, Text, View, useSafeAreaInsets } from 'nitro-ui-renderer';
import { current, listenForLaunchUrls, show, started, status, useStore } from './bench';
import { List } from './List';
import { Cards, Chain, Dashboard, TextFlow, Tiles, Tree } from './scenarios';
import type {
  CardsData,
  ChainData,
  DashboardData,
  ListData,
  ScenarioFixture,
  TextFlowData,
  TilesData,
  TreeData,
} from './shared/generate';
import { SCENARIOS, SIZES, type ScenarioId, type Size } from './shared/scenarios';
import { colors } from './shared/tokens';
import { l, s } from './styles';

function Status() {
  return (
    <Text layout={l.status} style={s.surface} fontSize={11} color={colors.muted}>
      {useStore(status)}
    </Text>
  );
}

function SizeButton({ scenario, size }: { scenario: ScenarioId; size: Size }) {
  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer();
    tap.onTap = () => show(scenario, size);
    return [tap];
  }, [scenario, size]);

  return (
    <Text layout={l.homeBtn} style={s.homeBtn} fontSize={12} color={colors.text} gestureRecognizers={gestures}>
      {size}
    </Text>
  );
}

function Home() {
  return (
    <View layout={l.home}>
      <Text layout={l.homeTitle} fontSize={16} fontWeight="bold" color={colors.text}>
        xplat-benchmarks · NitroUI
      </Text>
      {SCENARIOS.map((sc) => (
        <View key={sc.id} layout={l.homeRow}>
          <Text layout={l.homeLabel} fontSize={13} color={colors.text}>
            {sc.title}
          </Text>
          {SIZES.map((size) => (
            <SizeButton key={size} scenario={sc.id} size={size} />
          ))}
        </View>
      ))}
    </View>
  );
}

function renderScrollScenario(f: ScenarioFixture, gen: number): ReactNode {
  switch (f.fixture) {
    case 'nested-chain':
      return <Chain key={gen} data={f.data as ChainData} />;
    case 'tree-fanout':
      return <Tree key={gen} data={f.data as TreeData} />;
    case 'flex-wrap-tiles':
      return <Tiles key={gen} data={f.data as TilesData} />;
    case 'grid-dashboard':
      return <Dashboard key={gen} data={f.data as DashboardData} />;
    case 'text-flow':
      return <TextFlow key={gen} data={f.data as TextFlowData} />;
    case 'styled-cards':
    case 'scroll-plain':
      return <Cards key={gen} data={f.data as CardsData} />;
    case 'list-scroll':
      return null;
  }
}

function Body() {
  const mounted = useStore(current);
  const isStarted = useStore(started);
  if (mounted?.fixture.fixture === 'list-scroll') {
    return <List key={mounted.gen} data={mounted.fixture.data as ListData} />;
  }
  return (
    <ScrollView layout={l.body} showsVerticalScrollIndicator={false}>
      <ScrollViewContent>
        {mounted ? renderScrollScenario(mounted.fixture, mounted.gen) : !isStarted ? <Home /> : null}
      </ScrollViewContent>
    </ScrollView>
  );
}

export function App() {
  const insets = useSafeAreaInsets();
  useEffect(() => listenForLaunchUrls(), []);
  return (
    <View
      layout={{
        flex: 1,
        paddingTop: insets.top,
        paddingRight: insets.right,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
      }}
      style={s.bg}
    >
      <Status />
      <Body />
    </View>
  );
}
