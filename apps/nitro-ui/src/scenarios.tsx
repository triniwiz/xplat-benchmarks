import { createContext, memo, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import { Text, View, type ViewRef } from 'nitro-ui-renderer';
import { createStore, sentinelLayout, setMutator, useStore } from './bench';
import type { Card, CardsData, ChainData, DashboardData, TextFlowData, TilesData, TreeData, TreeNode as Node } from './shared/generate';
import { colors, fontSizes, palette } from './shared/tokens';
import { barLayouts, bg, bgl, chipStyle, dotStyle, l, lh, s, tileStyle, tnRestyledStyle, tnStyle, v1Style } from './styles';

function Sentinel({ gen }: { gen: number }) {
  const ref = useRef<ViewRef>(null);
  useLayoutEffect(() => {
    const frame = ref.current?.getFrame();
    if (frame && frame.width > 0 && frame.height > 0) {
      sentinelLayout();
    }
  }, [gen]);
  return <View ref={ref} layout={l.sentinel} style={s.bg} />;
}

function useMutator(fn: (name: string) => void) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useLayoutEffect(() => {
    setMutator((name) => fnRef.current(name));
    return () => setMutator(null);
  }, []);
}

function ChainLevel({ data, level }: { data: ChainData; level: number }) {
  if (level >= data.depth) {
    return (
      <Text layout={l.chainLabel} fontSize={12} color={colors.text}>
        {data.label}
      </Text>
    );
  }
  const c = level % palette.length;
  return (
    <View layout={level === 0 ? l.chainRoot : l.chainLevel} style={bgl[c]}>
      <View layout={l.chainEdge} style={bg[c]} />
      <ChainLevel data={data} level={level + 1} />
    </View>
  );
}

export function Chain({ data }: { data: ChainData }) {
  return (
    <View>
      <ChainLevel data={data} level={0} />
      <Sentinel gen={0} />
    </View>
  );
}

const Restyled = createContext(false);

function treeLayout(row: boolean, inRow: boolean, restyled: boolean) {
  if (restyled) {
    if (row) return inRow ? l.tnRowInRowRestyled : l.tnRowRestyled;
    return inRow ? l.tnInRowRestyled : l.tnRestyled;
  }
  if (row) return inRow ? l.tnRowInRow : l.tnRow;
  return inRow ? l.tnInRow : l.tn;
}

const TreeNode = memo(function TreeNode({ node, inRow }: { node: Node; inRow: boolean }) {
  const restyled = useContext(Restyled);
  if (!node.children.length) {
    return <View layout={inRow ? l.leafInRow : l.leaf} style={bg[node.color]} />;
  }
  const row = node.dir === 'row';
  return (
    <View layout={treeLayout(row, inRow, restyled)} style={(restyled ? tnRestyledStyle : tnStyle)[node.color]}>
      {node.children.map((c) => (
        <TreeNode key={c.id} node={c} inRow={row} />
      ))}
    </View>
  );
});

export function Tree({ data }: { data: TreeData }) {
  const store = useMemo(
    () => createStore<{ restyled: boolean; width: '100%' | '80%'; gen: number }>({ restyled: false, width: '100%', gen: 0 }),
    [data],
  );
  const state = useStore(store);
  useMutator((name) => {
    const prev = store.get();
    if (name === 'shrink') store.set({ ...prev, width: '80%', gen: prev.gen + 1 });
    else if (name === 'grow') store.set({ ...prev, width: '100%', gen: prev.gen + 1 });
    else if (name === 'restyle') store.set({ ...prev, restyled: true, gen: prev.gen + 1 });
    else if (name === 'restore') store.set({ ...prev, restyled: false, gen: prev.gen + 1 });
  });
  return (
    <View>
      <Restyled.Provider value={state.restyled}>
        <View layout={state.width === '80%' ? l.treeShrunk : l.treeFull}>
          <TreeNode node={data.root} inRow={false} />
          <Sentinel gen={state.gen} />
        </View>
      </Restyled.Provider>
    </View>
  );
}

export function Tiles({ data }: { data: TilesData }) {
  const store = useMemo(() => createStore<{ inserted: boolean; gen: number }>({ inserted: false, gen: 0 }), [data]);
  const state = useStore(store);
  useMutator((name) => {
    const prev = store.get();
    store.set({ inserted: name === 'insert', gen: prev.gen + 1 });
  });
  const tiles = state.inserted ? [...data.insert, ...data.tiles] : data.tiles;
  return (
    <View>
      <View layout={l.tiles}>
        {tiles.map((t) => (
          <View key={t.id} layout={l.tile} style={tileStyle[t.color]}>
            <Text fontSize={14} fontWeight="bold" color={colors.text}>
              {t.title}
            </Text>
            <Text fontSize={12} color={colors.muted}>
              {t.subtitle}
            </Text>
          </View>
        ))}
      </View>
      <Sentinel gen={state.gen} />
    </View>
  );
}

export function Dashboard({ data }: { data: DashboardData }) {
  const pairs: DashboardData['stats'][] = [];
  for (let i = 0; i < data.stats.length; i += 2) pairs.push(data.stats.slice(i, i + 2));
  return (
    <View>
      <View layout={l.dashHeader} style={s.surface}>
        <Text layout={l.dashTitle} fontSize={16} fontWeight="bold" color={colors.text}>
          {data.title}
        </Text>
        {data.pills.map((p) => (
          <Text key={p} layout={l.pill} style={s.pill} fontSize={12} color={colors.text}>
            {p}
          </Text>
        ))}
      </View>
      <View layout={l.hairlineH} style={s.borderBg} />
      <View layout={l.dashBody}>
        <View layout={l.dashNav} style={s.surface}>
          {data.nav.map((n) => (
            <Text
              key={n.id}
              layout={l.navItem}
              style={n.active ? s.navActive : undefined}
              fontSize={12}
              fontWeight={n.active ? 'bold' : 'regular'}
              color={n.active ? colors.accent : colors.muted}
            >
              {n.label}
            </Text>
          ))}
        </View>
        <View layout={l.hairlineV} style={s.borderBg} />
        <View layout={l.dashMain}>
          <View layout={l.dashStats}>
            {pairs.map((pair) => (
              <View key={pair[0].id} layout={l.statRow}>
                {pair.map((st) => (
                  <View key={st.id} layout={l.stat} style={s.stat}>
                    <Text fontSize={12} color={colors.muted}>
                      {st.label}
                    </Text>
                    <Text fontSize={20} fontWeight="bold" color={colors.text}>
                      {st.value}
                    </Text>
                    <Text fontSize={12} color={st.up ? colors.positive : colors.negative}>
                      {st.delta}
                    </Text>
                    <View layout={l.bars}>
                      {st.bars.map((h, i) => (
                        <View key={i} layout={barLayouts[h] ?? { flex: 1, marginHorizontal: 1, height: h }} style={s.bar} />
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </View>
          <View layout={l.dashTable}>
            <View layout={l.trow}>
              {data.columns.map((c, i) => (
                <View key={c} layout={i === 0 ? l.cellName : l.cellCol}>
                  <Text fontSize={12} fontWeight="bold" color={colors.text}>
                    {c}
                  </Text>
                </View>
              ))}
            </View>
            <View layout={l.hairlineH} style={s.borderBg} />
            {data.rows.map((r) => (
              <View key={r.id}>
                <View layout={l.trow}>
                  <View layout={l.cellName}>
                    <View layout={l.dot} style={dotStyle[r.color]} />
                    <Text layout={l.cellNameText} fontSize={12} color={colors.text}>
                      {r.name}
                    </Text>
                  </View>
                  {r.cells.map((c, i) => (
                    <View key={i} layout={l.cellCol}>
                      <Text fontSize={12} color={colors.text}>
                        {c}
                      </Text>
                    </View>
                  ))}
                </View>
                <View layout={l.hairlineH} style={s.borderBg} />
              </View>
            ))}
          </View>
        </View>
      </View>
      <Sentinel gen={0} />
    </View>
  );
}

export function TextFlow({ data }: { data: TextFlowData }) {
  return (
    <View>
      <View layout={l.textFlow}>
        {data.paragraphs.map((p) => (
          <Text
            key={p.id}
            layout={l.para}
            fontSize={fontSizes[p.size]}
            lineHeight={lh[p.size]}
            fontWeight={p.bold ? 'bold' : 'regular'}
            color={colors.text}
            numberOfLines={p.clamp ? 2 : 0}
            ellipsizeMode="tail"
          >
            {p.text}
          </Text>
        ))}
      </View>
      <Sentinel gen={0} />
    </View>
  );
}

function CardView({ c }: { c: Card }) {
  const onGradient = c.variant === 2;
  const inner = (
    <View layout={l.cardInner}>
      <Text fontSize={16} fontWeight="bold" color={onGradient ? '#FFFFFF' : colors.text}>
        {c.title}
      </Text>
      <Text layout={l.cardBody} fontSize={14} lineHeight={20} color={onGradient ? '#FFFFFF' : colors.muted}>
        {c.body}
      </Text>
      <View layout={l.chips}>
        {c.chips.map((x, i) => (
          <Text key={i} layout={l.chip} style={chipStyle[c.color]} fontSize={12} color={colors.text}>
            {x}
          </Text>
        ))}
      </View>
    </View>
  );

  switch (c.variant) {
    case 0:
      return (
        <View layout={l.card} style={s.v0}>
          {inner}
        </View>
      );
    case 1:
      return (
        <View layout={l.cardBorder2} style={v1Style[c.color]}>
          {inner}
        </View>
      );
    case 2:
      return (
        <View
          layout={l.card}
          style={{
            cornerRadius: 8,
            background: {
              type: 'linear-gradient',
              colors: [palette[c.color], palette[c.color2]],
              start: { x: 0, y: 0 },
              end: { x: 1, y: 1 },
            },
          }}
        >
          {inner}
        </View>
      );
    case 3:
      return (
        <View layout={l.v3Wrap} style={s.borderBg}>
          <View layout={l.v3Top} style={bg[c.color]} />
          <View style={s.surface}>{inner}</View>
        </View>
      );
    case 4:
      return (
        <View layout={l.cardBorder1} style={s.v4}>
          {inner}
        </View>
      );
    case 5:
      return (
        <View layout={l.v5} style={s.v5}>
          <View layout={l.band} style={bg[c.color]} />
          {inner}
        </View>
      );
  }
}

export function Cards({ data }: { data: CardsData }) {
  return (
    <View>
      <View layout={l.cards}>
        {data.cards.map((c) => (
          <CardView key={c.id} c={c} />
        ))}
      </View>
      <Sentinel gen={0} />
    </View>
  );
}
