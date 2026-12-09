import { GridLayout } from '@nativescript/core';
import { Scroll, Text, View } from '@triniwiz/nativescript-masonkit';
import type { Chrome } from './ns-common/shell';
import { SCENARIOS, SIZES } from './shared/scenarios';

type AnyView = any;

function mkText(className: string, textContent?: string): Text {
  const t = new Text();
  t.className = className;
  if (textContent !== undefined) t.textContent = textContent;
  return t;
}

function mkView(className: string, children?: readonly AnyView[]): View {
  const v = new View();
  v.className = `mv ${className}`;
  if (children) for (const c of children) if (c) v.addChild(c);
  return v;
}

export function masonChrome(): Chrome {
  const status = mkText('status');
  const scroll = new Scroll();
  scroll.className = 'body';
  const frame = mkView('frame', [status, scroll]);
  const root = new GridLayout();
  root.className = 'root';
  (root as AnyView).androidOverflowEdge = 'none';
  root.addChild(frame as AnyView);
  let body: AnyView = scroll;

  const replaceBody = (view: AnyView) => {
    frame.removeChild(body);
    frame.addChild(view);
    body = view;
  };

  return {
    root,
    setStatus: (text) => (status.textContent = text),
    setBody(view: AnyView, placement) {
      if (placement === 'scroll') {
        if (body !== scroll) replaceBody(scroll);
        scroll.removeChildren();
        scroll.addChild(view);
      } else {
        scroll.removeChildren();
        replaceBody(view);
      }
    },
    clear() {
      if (body !== scroll) replaceBody(scroll);
      scroll.removeChildren();
    },
    home: (title, pick): AnyView =>
      mkView('home', [
        mkText('home-title', `xplat-benchmarks · ${title}`),
        ...SCENARIOS.map((s) =>
          mkView('home-row', [
            mkText('home-label', s.title),
            ...SIZES.map((size) => {
              const b = mkText('home-btn', size);
              b.on('tap', () => pick(s.id, size));
              return b;
            }),
          ]),
        ),
      ]),
  };
}
