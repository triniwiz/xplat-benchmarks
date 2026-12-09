import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function findListPolicyWasm() {
  const tmp = tmpdir();
  const candidates = [];
  for (const dir of readdirSync(tmp)) {
    if (!dir.startsWith('one-test-')) continue;
    const cDir = join(tmp, dir, 'c');
    if (!existsSync(cDir)) continue;
    let wasmName;
    try {
      wasmName = readdirSync(cDir).find((file) => file.endsWith('-list-policy.wasm'));
    } catch {
      continue;
    }
    if (!wasmName) continue;
    const fullPath = join(cDir, wasmName);
    try {
      candidates.push({ path: fullPath, mtimeMs: statSync(fullPath).mtimeMs });
    } catch {
      continue;
    }
  }
  candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);
  const latest = candidates[0];
  if (!latest) return null;
  const buf = readFileSync(latest.path);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

/**
 * Work around two One 3.2.1 headless test runner gaps for UI.VirtualList:
 * serve the built list-policy.wasm asset through fetch and close its MessageChannel on exit.
 */
export async function withListScrollHeadlessShim(openHome, run) {
  const channels = [];
  const OrigMessageChannel = globalThis.MessageChannel;
  Reflect.set(
    globalThis,
    'MessageChannel',
    class TrackedMessageChannel extends OrigMessageChannel {
      constructor() {
        super();
        channels.push(this);
      }
    },
  );

  const app = await openHome();
  const origFetch = globalThis.fetch;
  const wasmBytes = findListPolicyWasm();
  if (wasmBytes) {
    Reflect.set(globalThis, 'fetch', async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith('-list-policy.wasm')) {
        return new Response(wasmBytes, {
          status: 200,
          headers: { 'Content-Type': 'application/wasm' },
        });
      }
      return origFetch(input, init);
    });
  }

  try {
    await run(app);
  } finally {
    Reflect.set(globalThis, 'fetch', origFetch);
    Reflect.set(globalThis, 'MessageChannel', OrigMessageChannel);
    for (const ch of channels) {
      ch.port1.close();
      ch.port2.close();
    }
  }
}
