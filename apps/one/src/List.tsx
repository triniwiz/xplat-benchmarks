import * as UI from 'one/ui';
import { useLayoutEffect, useRef } from 'react';
import { sentinelLayout } from './bench';
import type { ListData, ListItem } from './shared/generate';
import { colors } from './shared/tokens';

const LIST_STYLE: One.CSSProperties = {
  flex: 1,
  backgroundColor: colors.bg,
};

function Badges({ item }: { item: ListItem }) {
  if (!item.badges.length) return null;
  return (
    <div className="badges">
      {item.badges.map((badge, idx) => (
        <span key={idx} className={`badge bgl-${item.color}`}>
          {badge}
        </span>
      ))}
    </div>
  );
}

function TextCol({ item, showBadges }: { item: ListItem; showBadges: boolean }) {
  return (
    <div className="li-text">
      <span className="li-title">{item.title}</span>
      <span className="li-sub">{item.subtitle}</span>
      {showBadges ? <Badges item={item} /> : null}
    </div>
  );
}

function Row({ item }: { item: ListItem }) {
  if (item.type !== 'c') {
    return (
      <div className="li-row">
        <div className={`${item.type === 'b' ? 'thumb' : 'avatar'} bg-${item.color}`} />
        <TextCol item={item} showBadges={item.type === 'b'} />
        <span className="li-meta">{item.meta}</span>
      </div>
    );
  }
  return (
    <div className="li-card">
      <div className="li-card-head">
        <div className={`avatar bg-${item.color}`} />
        <TextCol item={item} showBadges={false} />
        <span className="li-meta">{item.meta}</span>
      </div>
      <span className="li-body">{item.body}</span>
      <Badges item={item} />
    </div>
  );
}

export function List({ data, gen }: { data: ListData; gen: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    sentinelLayout(ref.current);
  }, [gen]);
  return (
    <div ref={ref} className="body">
      <UI.VirtualList
        items={data.items}
        itemKey={(item) => String(item.id)}
        estimatedRowHeight={72}
        style={LIST_STYLE}
        renderItem={(item) => <Row item={item} />}
      />
    </div>
  );
}
