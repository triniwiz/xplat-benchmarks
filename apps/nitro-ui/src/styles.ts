import { Application, type SharedStyleProps, type StyleProps, type ViewProps } from 'nitro-ui-renderer';
import { colors, fontSizes, palette, paletteLight } from './shared/tokens';

export type LayoutStyle = NonNullable<ViewProps['layout']>;

export const lh = fontSizes.map((size) => Math.round(size * 1.4));

export const bg: SharedStyleProps[] = palette.map((c) => ({ background: c }));
export const bgl: SharedStyleProps[] = paletteLight.map((c) => ({ background: c }));
export const tnStyle: SharedStyleProps[] = palette.map((c, i) => ({ background: paletteLight[i], borderColor: c }));
export const tnRestyledStyle: SharedStyleProps[] = paletteLight.map((c) => ({ background: c, borderColor: colors.accent }));
export const tileStyle: SharedStyleProps[] = paletteLight.map((c) => ({ background: c, cornerRadius: 8 }));
export const dotStyle: SharedStyleProps[] = palette.map((c) => ({ background: c, cornerRadius: 4 }));
export const chipStyle: SharedStyleProps[] = paletteLight.map((c) => ({ background: c, cornerRadius: 999 }));
export const v1Style: SharedStyleProps[] = palette.map((c) => ({
  cornerRadius: 16,
  maskedCorners: ['topLeft', 'bottomRight'],
  borderColor: c,
  background: colors.surface,
}));
export const avatarStyle: SharedStyleProps[] = palette.map((c) => ({ background: c, cornerRadius: 16 }));
export const thumbStyle: SharedStyleProps[] = palette.map((c) => ({ background: c, cornerRadius: 8 }));
export const badgeStyle: SharedStyleProps[] = paletteLight.map((c) => ({ background: c, cornerRadius: 4 }));
export const barLayouts: LayoutStyle[] = Array.from({ length: 41 }, (_, height) => ({
  flex: 1,
  marginHorizontal: 1,
  height,
}));

export const l = {
  root: { flex: 1 },
  status: { height: 24, paddingVertical: 4, paddingHorizontal: 8 },
  body: { flex: 1 },
  sentinel: { height: 1 },

  home: { padding: 12 },
  homeTitle: { marginBottom: 8 },
  homeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  homeLabel: { flex: 1 },
  homeBtn: { paddingVertical: 4, paddingHorizontal: 10, marginLeft: 4, overflow: 'hidden' },

  chainRoot: { flexDirection: 'row' },
  chainLevel: { flex: 1, flexDirection: 'row', marginTop: 1, marginBottom: 1, marginLeft: 1 },
  chainEdge: { width: 1 },
  chainLabel: { flex: 1, marginTop: 1, marginBottom: 1, marginLeft: 1, padding: 4 },

  treeFull: { width: '100%' },
  treeShrunk: { width: '80%' },
  tn: { padding: 1, borderWidth: 1 },
  tnRow: { padding: 1, borderWidth: 1, flexDirection: 'row' },
  tnInRow: { padding: 1, borderWidth: 1, flex: 1 },
  tnRowInRow: { padding: 1, borderWidth: 1, flexDirection: 'row', flex: 1 },
  tnRestyled: { padding: 3, borderWidth: 1 },
  tnRowRestyled: { padding: 3, borderWidth: 1, flexDirection: 'row' },
  tnInRowRestyled: { padding: 3, borderWidth: 1, flex: 1 },
  tnRowInRowRestyled: { padding: 3, borderWidth: 1, flexDirection: 'row', flex: 1 },
  leaf: { height: 12 },
  leafInRow: { height: 12, flex: 1 },

  tiles: { flexDirection: 'row', flexWrap: 'wrap', padding: 4 },
  tile: { width: 88, margin: 4, padding: 8 },

  hairlineH: { height: 1 },
  hairlineV: { width: 1 },
  dashHeader: { height: 55, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  dashTitle: { flex: 1 },
  pill: { marginLeft: 4, paddingVertical: 4, paddingHorizontal: 8, overflow: 'hidden' },
  dashBody: { flexDirection: 'row' },
  dashNav: { width: 95, paddingVertical: 8 },
  navItem: { paddingVertical: 8, paddingHorizontal: 12 },
  dashMain: { flex: 1 },
  dashStats: { padding: 4 },
  statRow: { flexDirection: 'row' },
  stat: { flex: 1, margin: 4, padding: 8, borderWidth: 1 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: 40, marginTop: 4 },
  dashTable: { paddingVertical: 4, paddingHorizontal: 8 },
  trow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  cellName: { flex: 2, flexDirection: 'row', alignItems: 'center' },
  cellNameText: { flexShrink: 1 },
  cellCol: { flex: 1 },
  dot: { width: 8, height: 8, marginRight: 6 },

  textFlow: { padding: 12 },
  para: { marginBottom: 8 },

  cards: { padding: 4 },
  card: { margin: 8 },
  cardBorder1: { margin: 8, borderWidth: 1 },
  cardBorder2: { margin: 8, borderWidth: 2 },
  cardInner: { padding: 12 },
  cardBody: { marginTop: 4 },
  chips: { flexDirection: 'row', marginTop: 8 },
  chip: { paddingVertical: 2, paddingHorizontal: 8, marginRight: 4, overflow: 'hidden' },
  v3Wrap: { margin: 8, paddingLeft: 1, paddingRight: 1, paddingBottom: 1 },
  v3Top: { height: 4 },
  v5: { margin: 8, overflow: 'hidden' },
  band: { height: 24 },

  list: { flex: 1 },
  liRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16 },
  avatar: { width: 32, height: 32, marginRight: 12 },
  thumb: { width: 56, height: 56, marginRight: 12 },
  liText: { flex: 1 },
  liMeta: { marginLeft: 8 },
  badges: { flexDirection: 'row', marginTop: 4 },
  badge: { paddingVertical: 2, paddingHorizontal: 6, marginRight: 4, overflow: 'hidden' },
  liCard: { marginVertical: 8, marginHorizontal: 12, padding: 12, borderWidth: 1 },
  liCardHead: { flexDirection: 'row', alignItems: 'center' },
  liBody: { marginTop: 8 },
} satisfies Record<string, LayoutStyle>;

export const s = {
  bg: { background: colors.bg },
  surface: { background: colors.surface },
  borderBg: { background: colors.border },
  homeBtn: { background: '#D0EBFF', cornerRadius: 4 },
  pill: { background: colors.bg, cornerRadius: 999 },
  navActive: { background: paletteLight[4] },
  stat: { cornerRadius: 8, background: colors.surface, borderColor: colors.border },
  bar: { cornerRadius: 2, background: colors.accent },
  v0: Application.supportsShadows
    ? {
        cornerRadius: 12,
        background: colors.surface,
        boxShadow: [{ offsetX: 0, offsetY: 2, blurRadius: 6, color: 'rgba(0, 0, 0, 0.2)' }],
      }
    : { cornerRadius: 12, background: colors.surface },
  v4: {
    opacity: 0.85,
    rotate: -1,
    scale: 0.98,
    cornerRadius: 8,
    borderColor: colors.border,
    background: colors.surface,
  },
  v5: { cornerRadius: 12, background: colors.surface },
  liCard: { cornerRadius: 12, background: colors.surface, borderColor: colors.border },
} satisfies Record<string, StyleProps>;
