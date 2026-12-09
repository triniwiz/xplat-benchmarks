# xplat-benchmarks

This repo benchmarks layout performance and CSS support on deep and heavy layouts across cross-platform frameworks, on iOS and Android. NativeScript is the main subject and is tested in three variants. React Native, Lynx and DartNative are the comparison stacks.

| App | Stack | Status |
|---|---|---|
| `ns-core` | NativeScript Core with plain layouts (StackLayout, GridLayout, FlexboxLayout) and core CSS | running |
| `ns-core-compiled` | NativeScript Core compiled to native Kotlin/Swift with [`@nstudio/nativescript-compiler`](https://www.npmjs.com/package/@nstudio/nativescript-compiler) (no JS runtime) | running |
| `ns-core-mason` | NativeScript Core with [`@triniwiz/nativescript-masonkit`](https://github.com/triniwiz/nativescript-mason), Mason-native (Mason root, Scroll, Ul) | running |
| `ns-core-mason-compiled` | NativeScript Core + Mason compiled to native Kotlin/Swift with [`@nstudio/nativescript-compiler`](https://www.npmjs.com/package/@nstudio/nativescript-compiler) (no JS runtime) | running |
| `ns-angular-mason` | NativeScript Angular 22 (zoneless, OnPush) + Mason | running |
| `ns-vue-mason` | nativescript-vue 3 + Mason | running |
| `ns-react-mason` | NativeScript React 19 (`@nativescript-community/react`, dominative) + Mason | running |
| `ns-svelte-mason` | svelte-native 1.0 (Svelte 4) + Mason | running |
| `ns-solid-mason` | `@nativescript-community/solid-js` (dominative) + Mason | running |
| `react-native` | React Native 0.87.1 bare CLI, Fabric, Hermes, FlashList v2 | running |
| `lynx` | ReactLynx (rspeedy) bundle in a minimal native host on Lynx SDK 4.1.0 | running |
| `nsh` | [Native Shell](https://nsh.dev) 0.4.0: a TSX bundle on QuickJS in a minimal native host that embeds `nsh.aar` | running (Android) |
| `ng-native` | Angular Native (Expo host) | running (iOS) |
| `dartnative` | [DartNative](https://dartnative.com) 1.2: Flutter-style widgets in AOT Dart, rendered to UIKit / Android views with Yoga. Needs a licence key; see [apps/dartnative/README.md](apps/dartnative/README.md) | running (Android; iOS on a device only) |
| `whisker` | [Whisker](https://whisker.rs) 0.18 (pre-alpha): Rust UI with signals and typed CSS, laid out by Taffy in Rust and rendered to Android views. Rust ports of the generator, hash and runner (`cargo test` checks the hashes) | running (Android) |
| `nitro-ui` | [NitroUI](https://github.com/margelo/nitro-ui) 0.2.0: React 19.3 with React Compiler on Static Hermes (`shermes`), C++ Starlight layout and native UIKit / Android views | running (Android; iOS untested) |
| `ns-core-mason-perf` | `ns-core-mason` on a local masonkit build (`rebuild-mason.sh`), for A/B work on Mason itself | running |

Native baselines, no framework and no JS. Each one ports the seeded generator, data hash and runner to Swift or Kotlin and builds every scenario by hand:

| App | Stack |
|---|---|
| `native-ios` | Swift + UIKit, Auto Layout with nested `UIStackView`s |
| `native-ios-swiftui` | SwiftUI in a `UIHostingController` (custom `Layout`s for wrap and weighted rows, `LazyVStack` for the list) |
| `native-ios-mason` | Swift + Mason's Swift API (`MasonUIView`, `MasonText`), UIKit scroll host |
| `native-android` | Kotlin + Android Views (`FlexboxLayout`, `RecyclerView`) |
| `native-android-compose` | Jetpack Compose (`FlowRow`, `LazyColumn`), foundation only |
| `native-android-mason` | Kotlin + Mason's Kotlin API, all-Mason frame like the NS Mason apps |

The Android baselines share their fixtures, hash and runner through `apps/native-android-common`.

`ns-core` and `ns-core-mason` are a controlled pair. They build identical trees with the same imperative helper; only the element classes and the CSS differ. Comparing them isolates the layout engine. Every `ns-*-mason` app shares one stylesheet and the same element structure, so comparing any of them with `ns-core-mason` isolates the cost of that framework.

The Mason apps share these pieces:
- **Frame:** Mason end to end (Mason root, status `Text`, Mason `Scroll` host, Mason `Ul`). The window root is a core `GridLayout` whose only job is to apply the Android edge-to-edge insets.
- **Controller:** declarative frameworks drive the same controller, [apps/ns-common/controller.ts](apps/ns-common/controller.ts).
- **List cells:** each framework has a small bridge that renders `Ul` item templates with its own components.
- **Deviations:** known deviations are listed in every report (see `notes` in [harness/src/apps.ts](harness/src/apps.ts)).

## What is measured

| Metric | How | Where |
|---|---|---|
| Mount / first layout | In-app runner: from `t0` to the moment the tree is "painted" (see below). Median and p90 over 20 iterations × 3 rounds. | in-app, all stacks |
| Relayout / update | In-app runner: a named mutation on a mounted tree (resize, restyle every node, insert/remove 100), timed to "painted". | in-app, all stacks |
| Scroll FPS / jank | Real fling gestures injected by the OS test framework. On Android: Macrobenchmark `FrameTimingMetric`. On iOS: XCUITest `XCTOSSignpostMetric.scrollingAndDecelerationMetric` (hitch ratio). | external drivers (phase 4) |
| Cold start | Android: Macrobenchmark `StartupTimingMetric`. iOS: `XCTApplicationLaunchMetric`. | external drivers (phase 4) |
| Memory | Android: `MemoryUsageMetric`. iOS: `XCTMemoryMetric`. Measured on the heavy scenarios, opened via deep link. | external drivers (phase 4) |
| CSS support | About 30 single-feature probes, screenshotted and pixel-diffed against headless Chromium. Output is a pass / partial / fail matrix. | `bench css` (phase 5) |

The scenarios are described in [scenarios/spec.md](scenarios/spec.md): nested-chain, tree-fanout, flex-wrap-tiles, grid-dashboard, text-flow, styled-cards, relayout-resize, relayout-style, insert-remove, list-scroll and scroll-plain. Each comes in three sizes, S, M and L, so the results show how a stack scales, not a single data point.

### "Painted"

Each scenario root ends with a 1 dp sentinel view. Mount or mutation time runs from `t0` (just before the framework is told to render) until the sentinel's layout callback has fired and one more frame has run:

| Stack | End of measurement |
|---|---|
| NativeScript (all three) | Sentinel `layoutChanged`, then one `CADisplayLink` or Choreographer frame (core's `FPSCallback`). Before 2026-10-17 this was core's `requestAnimationFrame`, which, called outside a frame callback, runs as the next macrotask without waiting for a frame, so NativeScript samples ended at layout, up to a frame before the other stacks'. |
| React Native | Sentinel `onLayout` (Fabric), then `requestAnimationFrame`. Checked from the native side: Fabric's single mount transaction always finishes before `onLayout`, and on text-heavy scenes the main thread then spends up to ~190 ms drawing before it can run a frame; the end lands after that, so the measurement includes it. |
| Lynx | Sentinel `bindlayoutchange`, then `requestAnimationFrame`. Checked against Lynx's own `PipelineEntry.paintEnd` for the same updates: this end always lands 1 to 14 ms after `paintEnd`, so it includes the main-thread UI work that follows Lynx's off-thread layout. |
| Native Shell | Sentinel `onLayout`, then a second `requestAnimationFrame`, both on NSH's engine thread. NSH drives rAF from a Choreographer callback on the main thread, so the first one fires as the main thread starts drawing the commit and the second only after that draw. Checked on the emulator with a main-thread message trace and `dumpsys gfxinfo framestats`: the end landed after the main thread's draw in 154 of 154 samples (styled-cards M medians: first rAF 28 ms after layout, draw done 46 ms, end 63 ms). |
| Whisker | Sentinel layout observer (after the Rust Taffy pass), then Whisker's frame-applied callback (the Android views were updated in the same Choreographer callback), then the next Choreographer frame. Checked against `dumpsys gfxinfo` framestats: the end always lands after the UI thread finished drawing that commit (`SyncQueued`). |
| NitroUI | Sentinel `useLayoutEffect` after `resetAfterCommit` runs Starlight layout synchronously (`getFrame()` verified), then one `requestAnimationFrame` (`CADisplayLink` or Choreographer). Both mounts and mutations drive `useSyncExternalStore` inside `align`'s animation callback so layout runs before that frame's traversal and the next frame lands after draw (checked on Pixel 7: `styled-cards` M +64 ms after layout, `insert-remove` M +31 ms after layout). |

The native baselines take the same marks: a sentinel's layout callback (UIKit `layoutSubviews`, SwiftUI a tiny `UIViewRepresentable`, Android an `OnLayoutChangeListener`, Compose `onGloballyPositioned`), then one `CADisplayLink` or Choreographer frame. The iOS baselines lay the window out right away (`layoutIfNeeded`) after a mount or mutation, like every other stack does, instead of waiting for UIKit's next update; before 2026-10-02 they waited, which added up to a frame to every native iOS sample.

Every app runs the same runner, [scenarios/src/runner.ts](scenarios/src/runner.ts), which handles warmup, iterations, unmount, GC hints and reporting. Each app only implements `mount`, `mutate` and `unmount`.

### Fairness rules

- **Same data everywhere.** Fixtures are generated inside each app from a seeded PRNG ([scenarios/src/generate.ts](scenarios/src/generate.ts)), so no JSON is bundled and none is parsed at startup. Each app reports the hash of the data it generated, and `bench report` flags any mismatch against [scenarios/fixtures/manifest.json](scenarios/fixtures/manifest.json).
- **Same look everywhere.** Every app is checked against the browser reference in `scenarios/reference/` before its numbers count.
- **Release builds.** Published numbers come from real devices. Simulator and emulator runs are smoke tests, and the report marks them.
- **Randomized order.** App order is shuffled each round, apps cool down in between, and thermal status is recorded (Android).
- **Idiomatic code.** Each stack uses its own conventions: GridLayout in NS core, Angular signals with `@for` and OnPush, RN `StyleSheet`, and the recycling lists each ecosystem recommends (ListView / Mason `Ul` / FlashList / `<list>`). RN's view flattening stays on; the report notes it where it matters.

## Running

Requirements:
- Node 22 or later, Xcode with an iOS simulator, the Android SDK and a JDK 17.
- The NativeScript CLI (`ns`) for the NativeScript apps, CocoaPods for React Native and Lynx on iOS. `ns-core-compiled` builds with its local `@nstudio/nativescript-compiler` (`ns-compiled`) dependency (plus JDK 17 + Android SDK for Android, or Xcode for iOS).
- The Native Shell CLI (`nsh`, [install](https://nsh.dev)) for `nsh`. Its build finds the install through `nsh` on `PATH`, or `NSH_HOME`.
- The DartNative CLI (`dn`) and a licence key for `dartnative` ([setup](apps/dartnative/README.md#setup)).
- For `whisker`: Rust with the `aarch64-linux-android` target, the Whisker CLI (`cargo install whisker-cli --version 0.18.0`), and NDK 27.1 (or another NDK whisker-build 0.18 accepts) in the Android SDK. On Windows also `cargo-ndk`, because the build script compiles the Rust library itself there (`whisker build-android` 0.18 cannot find the NDK tools on Windows). The app needs Android 12 or later.
- For `nitro-ui`: [Bun](https://bun.sh) (plus Xcode on macOS for iOS, or WSL2 Ubuntu on Windows for Android release builds via `apps/nitro-ui/scripts/build-android.mjs`).
- The UIKit + Mason app (`native-ios-mason`) copies `Mason.xcframework` from a [nativescript-mason](https://github.com/triniwiz/nativescript-mason) checkout next to this repo (or set `MASON_REPO`); the Views + Mason app ships its masonkit AAR in `app/libs`.

```bash
npm install
npm run fixtures            # regenerate fixtures, the manifest and the browser reference
npm test                    # determinism, protocol end-to-end, stats
npm run bench -- devices    # list connected targets

# Build and install. Android: release APKs to build/android/, installed and compiled ahead of time.
npm run bench -- build --platform android --install --device <serial>
# iOS: release simulator builds to build/ios/, installed on the simulator.
scripts/build-ios.sh <simulator-udid>                  # every app with an iOS build
scripts/build-ios.sh <simulator-udid> native-ios lynx  # or just some
# iOS device: release builds signed with your team, to build/ios-device/, installed with devicectl.
TEAM=<team-id> scripts/build-ios.sh <device-coredevice-id> dartnative native-ios

# Run the in-app layout suite against what is installed:
npm run bench -- run --platform ios --device <udid> --rounds 3 --sizes S,M
npm run bench -- run --platform android --device <serial> --apps native-android,ns-core-mason --rounds 3

# Open one scenario on screen, e.g. to check visual parity:
npm run bench -- show --platform ios --device <udid> --app ns-core-mason --scenario grid-dashboard --size S --screenshot /tmp/dash.png

npm run bench -- report results/<folder>
```

- **What `run` uses.** It launches whatever is installed. On iOS nothing is installed for you, so rebuild and reinstall (`scripts/build-ios.sh`) after every change.
- **Testing a local Mason build.** `apps/ns-core-mason-perf/rebuild-mason.sh [--ios] [path/to/nativescript-mason]` packs a local masonkit into `ns-core-mason-perf`; then rebuild that app. Compare two builds with interleaved rounds rather than back-to-back runs.
- **How the app reaches the harness.**
  - The harness serves plans and collects results on port 9797.
  - Android reaches it through `adb reverse`.
  - Physical iOS devices reach the Mac's LAN IP over Wi-Fi (link-local 169.254.* interfaces, such as a cabled device's, are skipped); pass `--host ip:port` to override it.
  - On a device, each app asks once for Local Network access; tap Allow, and keep the device unlocked (Auto-Lock: Never) for the whole run.
- **Launching.** Apps are launched cold with `xplatbench://run?host=…&run=…`. `xplatbench://show?scenario=…&size=…` mounts one scenario and leaves it on screen.
- **Output.** Results go to `results/<date>-<device>-<platform>/`: one JSON file per round and app, plus `REPORT.md`.

### Device hygiene

For numbers you intend to publish:
- Charge the device, turn on airplane mode, and set a fixed brightness.
- Close background apps.
- Let the device cool down between suites; the harness waits `--app-cooldown` seconds, 20 by default, between apps.
- Test at least one mid-range Android phone, not only flagships.

On an emulator:
- **Compile every app ahead of time after each install.** A fresh `adb install` leaves an app at dexopt `verify` (interpreted, then JIT), which runs about 9x slower and drifts run to run: `adb shell cmd package compile -m speed -f <package>`.
- **Give the AVD enough RAM** (8 GB). With several large APKs installed, 4 GB swaps during a run and stalls whole scenarios.
- **Sanity-check before trusting a run**: native-android flex-wrap M should take about 100 ms. A busy host (load above its core count) starves the emulator the same way.
- Prefer a real device for anything you publish.

## Results

Curated runs live in `results/` (committed with `-f`). The latest ones:

**iOS, iPad (A16), iOS 26.7, 2026-10-17** ([report](results/2026-10-17-ipad-a16-beta118/REPORT.md)), a real device: masonkit 1.0.0-beta.118 (NativeScript and UIKit + Mason), @nativescript/ios 9.1.0-next.2026-10-13, @nativescript/core 9.1.3-next.2, 3 rounds. Geometric mean of painted times against UIKit, lower is faster.

| | mount S | mount M | mutate S | mutate M |
|---|---:|---:|---:|---:|
| UIKit | 1.00 | 1.00 | 1.00 | 1.00 |
| SwiftUI | 0.79 | 0.75 | 1.15 | 3.21 |
| UIKit + Mason | **0.69** | **0.54** | **0.88** | **0.80** |
| NativeScript Core + Mason | 1.47 | 1.51 | 1.11 | 1.36 |
| NativeScript Core | 1.42 | 1.50 | 1.48 | 3.86 |
| React Native | 1.19 | 0.97 | 1.98 | 3.49 |
| Lynx | 1.17 | 0.91 | 1.01 | 1.02 |
| DartNative | 1.39 | 1.07 | 1.79 | 2.54 |

Size M mount, median ms:

| | nested-chain | tree-fanout | tiles | dashboard | text-flow | styled-cards |
|---|---:|---:|---:|---:|---:|---:|
| UIKit | 38.0 | 66.8 | 414.8 | 181.5 | 75.1 | 184.6 |
| SwiftUI | 23.9 | 158.0 | 138.1 | 64.5 | 50.0 | 70.3 |
| UIKit + Mason | 17.6 | 64.5 | 137.4 | 66.6 | 45.8 | 69.8 |
| NativeScript Core + Mason | 66.7 | 149.9 | 539.0 | 166.7 | 83.4 | 250.0 |
| NativeScript Core | 50.0 | 150.0 | 567.4 | 150.0 | 133.4 | 200.0 |
| React Native | 33.3 | 66.7 | 533.4 | 83.4 | 183.3 | 116.7 |
| Lynx | 66.0 | 83.0 | 217.0 | 100.0 | 100.0 | 117.0 |
| DartNative | 30.2 | 98.8 | 329.1 | 127.9 | 144.7 | 158.9 |

**iOS, iPhone 17 Pro Max simulator, iOS 26.4.1, 2026-10-17** ([report](results/2026-10-17-iphone17promax-sim-beta118/REPORT.md)), same builds, 3 rounds. DartNative has no simulator release build.

| | mount S | mount M | mutate S | mutate M |
|---|---:|---:|---:|---:|
| UIKit | 1.00 | 1.00 | 1.00 | 1.00 |
| SwiftUI | 0.88 | 0.73 | 1.01 | 3.50 |
| UIKit + Mason | **0.64** | **0.47** | 0.74 | 1.02 |
| NativeScript Core + Mason | 1.74 | 1.46 | 0.87 | 1.33 |
| NativeScript Core | 1.73 | 1.51 | 1.26 | 4.04 |
| React Native | 1.12 | 0.91 | 1.16 | 3.08 |
| Lynx | 1.13 | 0.88 | **0.71** | **0.86** |

Every stack ends on a 60 Hz frame, so small values are frame steps. Runs before 2026-10-17 ended the NativeScript samples at layout instead (see "Painted"), up to a frame early.

**Android, Pixel 9 Pro emulator** ([report](results/2026-10-01-pixel9pro-emu-native-compose/REPORT.md)), size M mount, median ms. An emulator run, so only the ratios mean much. It predates the masonkit fixes in [nativescript-mason#76](https://github.com/triniwiz/nativescript-mason/pull/76), which cut native + Mason mutations from about 18 ms to 1 to 4 ms until laid out, and the NativeScript frame fix, so its NativeScript numbers are up to a frame low.

| Size M | tree-fanout | tiles | dashboard | text-flow | styled-cards |
|---|---:|---:|---:|---:|---:|
| Views | 19.0 | 104.4 | 29.3 | 32.9 | 31.0 |
| Compose | 47.4 | 104.2 | 38.8 | 50.7 | 51.4 |
| Views + Mason | 23.9 | 147.7 | 40.7 | 46.7 | 56.2 |
| NativeScript Core | 69.4 | 338.0 | 95.6 | 50.2 | 114.1 |
| NativeScript Core + Mason | 83.0 | 273.3 | 88.2 | 54.4 | 112.6 |
| React Native | 73.5 | 361.5 | 84.2 | 67.1 | 99.7 |

## Layout

```
scenarios/   shared source of truth: spec, tokens, seeded generator, runner and protocol, browser reference
harness/     Node CLI: devices, sync, run (HTTP plan/result server + deep links), show, report
apps/        one independent project per stack (no workspace hoisting across stacks)
drivers/     Android Macrobenchmark module and iOS XCUITest project (phase 4)
scripts/     build-ios.sh: release-build and install the iOS apps on a simulator
results/     raw results (git-ignored; commit curated runs with -f)
```
