import { memo, useLayoutEffect, useRef } from 'react';
import { mutations, sentinelLayout, useStore } from './bench';
import type {
  Card,
  CardsData,
  ChainData,
  DashboardData,
  TextFlowData,
  TilesData,
  TreeData,
  TreeNode as Node,
} from './shared/generate';
import { palette } from './shared/tokens';

function Sentinel({ gen }: { gen: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    sentinelLayout(ref.current);
  }, [gen]);
  return <div className="sentinel" ref={ref} />;
}

function ChainLevel({ data, level }: { data: ChainData; level: number }) {
  if (level >= data.depth) {
    return <span className="chain-label">{data.label}</span>;
  }
  const c = level % palette.length;
  return (
    <div className={`chain bgl-${c} bc-${c}`}>
      <ChainLevel data={data} level={level + 1} />
    </div>
  );
}

export function Chain({ data, gen }: { data: ChainData; gen: number }) {
  return (
    <div className="host">
      <ChainLevel data={data} level={0} />
      <Sentinel gen={gen} />
    </div>
  );
}

const TreeNode = memo(function TreeNode({ node, inRow }: { node: Node; inRow: boolean }) {
  const r = inRow ? ' in-row' : '';
  if (!node.children.length) {
    return <div className={`leaf bg-${node.color}${r}`} />;
  }
  const row = node.dir === 'row';
  return (
    <div className={`tn ${row ? 'row' : 'col'} bgl-${node.color} bc-${node.color}${r}`}>
      {node.children.map((child) => (
        <TreeNode key={child.id} node={child} inRow={row} />
      ))}
    </div>
  );
});

export function Tree({ data }: { data: TreeData }) {
  const { shrunk, restyled, gen } = useStore(mutations);
  const cls = `tree-frame${shrunk ? ' shrunk' : ''}${restyled ? ' restyled' : ''}`;
  return (
    <div className="host">
      <div className={cls}>
        <TreeNode node={data.root} inRow={false} />
        <Sentinel gen={gen} />
      </div>
    </div>
  );
}

export function Tiles({ data }: { data: TilesData }) {
  const { inserted, gen } = useStore(mutations);
  const tiles = inserted ? [...data.insert, ...data.tiles] : data.tiles;
  return (
    <div className="host">
      <div className="tiles">
        {tiles.map((t) => (
          <div key={t.id} className={`tile bgl-${t.color}`}>
            <span className="tile-title">{t.title}</span>
            <span className="tile-sub">{t.subtitle}</span>
          </div>
        ))}
      </div>
      <Sentinel gen={gen} />
    </div>
  );
}

export function Dashboard({ data, gen }: { data: DashboardData; gen: number }) {
  return (
    <div className="host">
      <div className="dash">
        <div className="dash-header">
          <span className="dash-title">{data.title}</span>
          {data.pills.map((pill) => (
            <span key={pill} className="pill">
              {pill}
            </span>
          ))}
        </div>
        <div className="dash-nav">
          {data.nav.map((item) => (
            <span key={item.id} className={item.active ? 'nav-item active' : 'nav-item'}>
              {item.label}
            </span>
          ))}
        </div>
        <div className="dash-stats">
          {data.stats.map((stat) => (
            <div key={stat.id} className="stat">
              <span className="stat-label">{stat.label}</span>
              <span className="stat-value">{stat.value}</span>
              <span className={`stat-delta ${stat.up ? 'up' : 'down'}`}>{stat.delta}</span>
              <div className="bars">
                {stat.bars.map((height, idx) => (
                  <div key={idx} className="bar" style={{ height }} />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="dash-table">
          <div className="trow thead">
            {data.columns.map((col) => (
              <span key={col} className="cell">
                {col}
              </span>
            ))}
          </div>
          {data.rows.map((row) => (
            <div key={row.id} className="trow">
              <div className="cell-name">
                <div className={`dot bg-${row.color}`} />
                <span className="cell">{row.name}</span>
              </div>
              {row.cells.map((cell, idx) => (
                <span key={idx} className="cell">
                  {cell}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <Sentinel gen={gen} />
    </div>
  );
}

export function TextFlow({ data, gen }: { data: TextFlowData; gen: number }) {
  return (
    <div className="host">
      <div className="text-flow">
        {data.paragraphs.map((p) => {
          const cls = `para fs-${p.size}${p.bold ? ' bold' : ''}${p.spacing ? ' ls' : ''}${p.clamp ? ' clamp' : ''}`;
          return (
            <p key={p.id} className={cls}>
              {p.text}
            </p>
          );
        })}
      </div>
      <Sentinel gen={gen} />
    </div>
  );
}

function cardStyle(c: Card): One.CSSProperties | undefined {
  if (c.variant === 2) {
    return {
      backgroundImage: `linear-gradient(135deg, ${palette[c.color]}, ${palette[c.color2]})`,
    };
  }
  if (c.variant === 3) {
    return { borderTopColor: palette[c.color] };
  }
  return undefined;
}

function CardView({ c }: { c: Card }) {
  const cls = c.variant === 1 ? `card v1 bc-${c.color}` : `card v${c.variant}`;
  return (
    <div className={cls} style={cardStyle(c)}>
      {c.variant === 5 ? <div className={`band bg-${c.color}`} /> : null}
      <div className="card-inner">
        <span className="card-title">{c.title}</span>
        <span className="card-body">{c.body}</span>
        <div className="chips">
          {c.chips.map((chip, idx) => (
            <span key={idx} className={`chip bgl-${c.color}`}>
              {chip}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Cards({ data, gen }: { data: CardsData; gen: number }) {
  return (
    <div className="host">
      <div className="cards">
        {data.cards.map((c) => (
          <CardView key={c.id} c={c} />
        ))}
      </div>
      <Sentinel gen={gen} />
    </div>
  );
}
