import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  List as NitroList,
  Text,
  View,
  createListDataSource,
  type ListItem as NitroListItem,
  type ListRenderers,
  type ViewRef,
} from 'nitro-ui-renderer';
import { sentinelLayout } from './bench';
import type { ListData, ListItem as BenchListItem } from './shared/generate';
import { colors } from './shared/tokens';
import { avatarStyle, badgeStyle, l, s, thumbStyle } from './styles';

type RowTypes = {
  a: BenchListItem;
  b: BenchListItem;
  c: BenchListItem;
};

function Badges({ item }: { item: BenchListItem }) {
  return (
    <View layout={l.badges}>
      {item.badges.map((b, i) => (
        <Text key={i} layout={l.badge} style={badgeStyle[item.color]} fontSize={10} color={colors.text}>
          {b}
        </Text>
      ))}
    </View>
  );
}

function TextCol({ item, badges }: { item: BenchListItem; badges: boolean }) {
  return (
    <View layout={l.liText}>
      <Text fontSize={14} fontWeight="bold" color={colors.text}>
        {item.title}
      </Text>
      <Text fontSize={12} color={colors.muted}>
        {item.subtitle}
      </Text>
      {badges ? <Badges item={item} /> : null}
    </View>
  );
}

function RowItem({ item, media }: { item: BenchListItem; media: boolean }) {
  return (
    <View>
      <View layout={l.liRow} style={s.surface}>
        <View layout={media ? l.thumb : l.avatar} style={(media ? thumbStyle : avatarStyle)[item.color]} />
        <TextCol item={item} badges={media} />
        <Text layout={l.liMeta} fontSize={12} color={colors.muted}>
          {item.meta}
        </Text>
      </View>
      <View layout={l.hairlineH} style={s.borderBg} />
    </View>
  );
}

function CardItem({ item }: { item: BenchListItem }) {
  return (
    <View layout={l.liCard} style={s.liCard}>
      <View layout={l.liCardHead}>
        <View layout={l.avatar} style={avatarStyle[item.color]} />
        <TextCol item={item} badges={false} />
        <Text layout={l.liMeta} fontSize={12} color={colors.muted}>
          {item.meta}
        </Text>
      </View>
      <Text layout={l.liBody} fontSize={14} lineHeight={20} color={colors.text}>
        {item.body}
      </Text>
      <Badges item={item} />
    </View>
  );
}

const renderers: ListRenderers<RowTypes> = {
  a: ({ item }) => <RowItem item={item.data} media={false} />,
  b: ({ item }) => <RowItem item={item.data} media />,
  c: ({ item }) => <CardItem item={item.data} />,
};

export function List({ data }: { data: ListData }) {
  const ref = useRef<ViewRef>(null);
  const dataSource = useMemo(() => {
    const source = createListDataSource<RowTypes>();
    const entries: NitroListItem<RowTypes>[] = data.items.map((item) => ({
      key: String(item.id),
      type: item.type,
      data: item,
    }));
    source.replaceData(entries);
    return source;
  }, [data]);

  useEffect(() => () => dataSource.release(), [dataSource]);

  useLayoutEffect(() => {
    const frame = ref.current?.getFrame();
    if (frame && frame.width > 0 && frame.height > 0) {
      sentinelLayout();
    }
  }, [data]);

  return (
    <View ref={ref} layout={l.list} style={s.bg}>
      <NitroList dataSource={dataSource} renderers={renderers} />
    </View>
  );
}
