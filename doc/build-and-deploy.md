# Build & deploy gotchas

Non-obvious traps in the production build and the nginx serving layer. Consult before changing `rspack.config.ts`, the CSS pipeline, or the nginx vhosts.

## Production build is selected by `DEPLOYMENT`, not `--mode`

`rspack.config.ts` derives its `prod` flag from an env var, not the CLI flag:

```ts
const prod = 'DEPLOYMENT' in process.env && process.env['DEPLOYMENT'] !== 'dev';
const config = { mode: prod ? 'production' : 'development', /* … */ };
```

So `npx rspack build --mode production` does **not** produce a production build — `prod` stays `false`, `mode` is forced back to `development`, and you get dev `localIdentName` (`[path][name]__[local]`), unminified output, etc.

**To test real production output, set the env var:** `DEPLOYMENT=prod npx rspack build` (any value other than `dev`). Symptom of getting this wrong: CSS-module classes come out as readable `path-name__local` instead of opaque hashes, and you chase phantom config bugs.

## The map's lazy chunk is preloaded by the page

`src/index.ejs` writes `<link rel="preload">` for every file of the `maplibre-map` chunk group (the `webpackChunkName` of `mapViewFactory` in `Main.tsx`), production only, so the map downloads beside `main` instead of after it has run. Renaming the chunk fails the build.

## Native CSS nesting must be downleveled

Plain `.css` / `.module.css` files in `src/` use native CSS nesting (`&`). The rspack pipeline runs them through `css-loader` only — **no PostCSS/autoprefixer** — so nesting ships verbatim unless lowered. Browsers without nesting support (Firefox < 117 incl. **ESR 115**, Chrome < 112, Safari < 16.5) then drop those rules → broken layout (e.g. `&>*{pointer-events:auto}` on toolbars and `[data-bs-theme=dark] &` theming vanish).

CSS minification therefore uses `rspack.LightningCssMinimizerRspackPlugin` with the `browserTargets` browserslist array (`'firefox >= 115'`, …) in `rspack.config.ts`, **not** cssnano (`css-minimizer-webpack-plugin`), which does not downlevel nesting. LightningCSS flattens nesting and adds prefixes for those targets.

**Don't** revert to cssnano or remove `browserTargets`. Lowering only runs in the prod minifier, so dev (style-loader, modern browser) is unaffected — verify real output with `DEPLOYMENT=prod npx rspack build`, then grep `dist/*.css` for stray `&` (should be 0).

## JS built-ins are polyfilled per use

The `builtin:swc-loader` rule sets `env: { targets: browserTargets, mode: 'usage', coreJs }`, so app code may use recent built-ins (`toSorted`, `findLast`, Set methods, …): SWC injects the core-js module for each one the targets lack, and lowers syntax only as far as they need. Without `env` SWC lowers everything to its default ES5-era target, a much larger bundle.

- Only `src/` is covered — `node_modules` is excluded from the rule, so a dependency using a newer built-in is not polyfilled.
- `maplibre-gl` (its worker included), its style-spec and `three` get a rule of their own that lowers syntax only, with Safari 14 as the target so that no class fields remain (Safari 15 mis-scopes their initializers): they ship class static blocks, a syntax error before Safari 16.4. A dependency that starts doing the same must be added there — grep `dist/*.js` for `static{`.
- Detection is by method name, with one exception: SWC does not detect calls to the ES2025 Set methods (`union`, `difference`, `isSubsetOf`, …). They are polyfilled because any `new Set(` in `src/` injects all of them, and `main` and `sw` both construct Sets. A Set method called only on a Set some dependency created would not be covered.
- Web-platform APIs are not core-js's: `AbortSignal.timeout` and `AbortSignal.any` are missing in still-targeted browsers, so callers feature-test them. Going without a time bound is acceptable there; losing a caller's cancellation is not.
- Keep the `coreJs` version in step with the installed `core-js`; an older value omits newer polyfills.

## A stylesheet reached only from lazy chunks is emitted into every one of them

There is no `splitChunks` CSS grouping, so a `.module.css` imported **only** by
lazily-loaded components is duplicated into each of their chunk stylesheets.
Loading the second such component appends that copy _after_ the first
component's own CSS, and any pair of rules that disagree at equal specificity —
one class each — silently swaps winner.

That is what made the panorama's move grip revert to Bootstrap's muted style the
moment the toposcope was opened: both panels use
`shared/components/FloatingWindow.module.css`, whose `.move-handle` sets a
colour, and the panorama's own `.grip` overrides it — until a second copy of
`.move-handle` arrived after it.

**Dev cannot show this.** One bundle, one copy, nothing inserted afterwards; it
only appears in a real production build.

The fix is to give the shared stylesheet an eager importer — `Main.tsx` carries
a bare `import '@shared/components/FloatingWindow.module.css'` for exactly this
— which puts it in `main.css`: emitted once, and ahead of every feature
stylesheet, which is the order a shared base wants regardless.

`SingleCopyCssPlugin` in `rspack.config.ts` **warns** for every stylesheet under
`src/shared/` that reaches more than one chunk, naming them. Treat the warning as
"check whether anything overrides these rules", because the duplication only
bites when a feature stylesheet overrides a shared one **at equal specificity** —
one class each.

**Load order will not settle it for you.** The chunk-CSS runtime inserts a
stylesheet _relative to an existing link_ — `n.parentNode.insertBefore(l,
n.nextSibling)`, not `head.appendChild` — so a lazily-loaded feature sheet can
land **ahead of `main.css`** and lose a tie it looks like it should win. Reading
the emitted CSS and reasoning "this one is fetched later, so it wins" is how the
panorama's grips were declared fixed twice while still being black in
production.

So give every shared stylesheet that the check names an eager importer, whether
its users are lazy components themselves or share a component that brings it
along. Where a feature must override a shared rule, raise the overriding rule's
specificity as well, so that load order doesn't matter at all.

**Such a stylesheet comes before Bootstrap in `main.css`**, as `index.tsx` imports
`Main.tsx` ahead of `index.scss`. A one-class rule of it loses a tie with
Bootstrap (`.form-control`), so double the class there (`.text.text`).

Feature-local CSS reaching several chunks is not flagged: a message that renders
a component pulls it into all nine of that feature's language chunks, and only
one language is ever loaded, so those copies never meet.

## Typed CSS modules need the `.d.css.ts` naming

`*.module.css` files get a precise per-file declaration so `import classes from './x.module.css'` is typed with the actual class names instead of the loose `Record<string, string>` ambient fallback. The wiring (all in `rspack.config.ts` + `tsconfig.json` + `typings/global.d.ts`):

- **`cssModulesDtsLoader.js`** (a repo-root custom loader, à la `markdown-loader.js`) sits directly **above** `css-loader` in the `.module.css` rule, so it receives css-loader's JS output and parses the `___CSS_LOADER_EXPORT___.locals = { … }` object for class names. Placing it below `css-loader` gives it raw CSS and produces empty declarations.
- It emits **`x.module.d.css.ts`** — the `.d.<ext>.ts` form. Under `moduleResolution: nodenext`, TypeScript only finds a declaration for a `.css` import in that exact shape **and** only with **`allowArbitraryExtensions: true`** in `tsconfig.json`. The conventional `x.module.css.d.ts` sidecar (what off-the-shelf loaders like `css-modules-dts-loader` write) is silently ignored under `nodenext` — that's a dead end; don't reach for it.
- The declarations are **gitignored** (`**/*.module.d.css.ts`) and regenerated each build, so the loader always runs in emit mode (nothing committed for a "verify" mode to check on a clean checkout).
- The `declare module '*.css'` / `'*.scss'` ambients in `typings/global.d.ts` are still required — for **global** (non-module) stylesheet side-effect imports (`maplibre-gl/dist/maplibre-gl.css`, `./styles/index.scss`, …) and as a pre-build fallback for module CSS. Removing them yields `TS2882` errors. The generated `.d.css.ts` overrides the ambient for module imports when present.

Symptom of breakage: `classes['typo']` stops being a type error (the ambient `Record` is shadowing because no `.d.css.ts` resolved) — check the loader order, the `.d.css.ts` naming, and `allowArbitraryExtensions`.

## maplibre-gl's worker is a build-emitted asset, not a bundled module

Since v6, maplibre-gl no longer inlines its worker. It ships `dist/maplibre-gl-worker.mjs` and resolves it from `import.meta.url` at runtime. Under a bundler `import.meta.url` points at the bundle, so the auto-detection yields `''` and `new Worker('')` — the map silently fails. rspack even bakes the build machine's `file:///home/…` path into the output. Consumers must call `setWorkerUrl()`; `src/app/maplibreWorker.ts` does, at module scope, and every module that creates a MapLibre map imports it.

The wiring (`rspack.config.ts` + `maplibreWorkerLoader.js`):

- A rule matching `maplibre-gl-worker.mjs` makes it `type: 'asset/resource'`. It has to come **after** the generic `.mjs` rule, which would otherwise force it back to `javascript/auto` and bundle it as a module.
- `maplibreWorkerLoader.js` strips the worker's `sourceMappingURL` (maplibre's maps aren't emitted) and errors out if the worker ever imports another module: that specifier sits inside an asset the bundler treats as opaque bytes, so nothing would rewrite it to the emitted name. 6.0–6.12 did split out a `maplibre-gl-shared.mjs` sibling, which the loader had to emit by hand; 6.13 made the worker self-contained again and left the shared files as empty deprecated stubs.
- It is emitted as **`.js`**, not `.mjs`: nginx's stock `mime.types` has no `.mjs` entry, and a module worker served as `application/octet-stream` is rejected by the browser (it would also miss `gzip_types`).
- It carries a **content hash**. The offline shell (`offlineStaticCache.ts`) only re-fetches assets whose URL changed, so a stable name would pin an old worker against a new bundle after a redeploy.
- `TerserPlugin` **excludes** it — already minified.
- `ignoreWarnings` drops maplibre's "Critical dependency: the request of a dependency is an expression" — that's the `new Worker(url)` call, which is the intended design here.

Cheap check after a maplibre bump: `cd dist && node --input-type=module -e "import('./maplibre-gl-worker.<hash>.js')"`. `ReferenceError: self is not defined` means it parsed and only evaluation hit a browser global — that's a pass.

Also note v6 requires WebGL2, so the vector layers are simply unavailable on devices that lack it.

## sentry-cli: the URL and the auth token must come from the same source

`pnpm sentry-sourcemaps` (run by `pnpm deploy`) uploads to the self-hosted **https://sentry.freemap.sk**, but the `--url` flag is deliberately **not** passed. sentry-cli ≥ 3 refuses to combine a server URL and an auth token that come from different configuration sources — CLI flag + `~/.sentryclirc` token gives:

```
WARN  Ignoring an auth token because the selected URL comes from a different configuration source.
error: Auth token is required for this request. Please run `sentry-cli login` and try again!
```

So the URL has to sit next to the token. Either put both in `~/.sentryclirc`:

```ini
[auth]
token=…
[defaults]
url=https://sentry.freemap.sk
```

or pass both through the environment (`SENTRY_URL` + `SENTRY_AUTH_TOKEN`) — e.g. in CI. Re-adding `--url` to the script breaks the file-based setup again, because the flag re-splits the two across sources.

## Icons and social images are rendered at build time

`RspackIconsPlugin` draws every raster from `src/images/freemap-{flower,logo-sk,logo-eu}.svg`
during the build, so none is committed: the favicons, apple-touch and mstile
icons and the manifest icons (the flower alone, so both domains share them), the
iOS splash screens (`apple-touch-startup-image-<site>-WxH.png`) and the social
previews (`og-<site>-<lang>.png`, 1200×630).

- **The splash list lives once**, as `splashScreens` in `rspack.config.ts`. The
  entry document writes the media queries from it and the plugin renders from
  it; a second copy anywhere would drift into 404s.
- **`OG_WIDTH`/`OG_HEIGHT` are exported from the plugin** and passed to the
  template, because `og:image:width`/`height` must agree with the bytes — a
  declared size below 1200×630 makes crawlers lay out the small card.
- **Sizing measures the drawing, not the viewBox** (`Resvg.getBBox()`). The SVGs
  carry margin for their drop shadow, so fitting the viewBox under-fills the
  canvas by about 12%.
- **The tagline needs the bundled `src/fonts/LiberationSans-Bold.ttf`**
  (`loadSystemFonts: false`), so CI and local machines render it identically.
  Its wording is per language in `entryDocs`.
- Renders are cached on the source files' mtimes, so a watch rebuild doesn't
  redraw ~8 MB of PNG for an unrelated edit.

## nginx cache headers

Live vhost configs are `etc/nginx/sites-available/www.freemap.sk` and `www.freemap.eu` (deployed under `/home/freemap/www`; no `.htaccess`). Rules that must hold:

- **Entry HTML must be `no-store`.** A `location ~ \.html$` rule covers `/index.html` and the `index-XX.html` variants. Without it browsers cache the entry HTML heuristically and pin users to stale hashed asset names → missing CSS / broken layout after a deploy.
  - Trap: putting the header only on `location = /` does **not** work — `/` is served via nginx's `index` directive as an internal redirect to `/index.html`, handled outside `location = /`, so those headers are dropped.
- **`sw.js`, `upload-sw.js`, `assets-manifest.json` → `no-store`** (unhashed; must never go stale).
- **Content-addressed assets → `max-age=31536000, immutable`.** The hashed-asset rule must match rspack's **16-char** hashes (`\.[a-z0-9]{16,}\.`); an older `{20}` rule never matched and left bundles uncached.
- **Plain `png`/`jpg` → bare `max-age`** (no `immutable`; they are reloadable, mutable names).

nginx `add_header` is replace-not-merge per level, and never put `immutable` on a mutable name (index.html, logos).

Related: the SEO bot-prerender routing in the same vhost is documented in [seo-prerender.md](./seo-prerender.md).

## HTTP/3 packet size (fm5, fm6)

HTTP/3 packets are capped at 1450 bytes, IP header included, by policy routing; TCP is unaffected. nginx has no setting for it. Its path-MTU discovery settles on ~1471-byte UDP payloads because a lone probe of that size gets through, but some clients or networks lose such packets when they come in bursts, and nginx never lowers the size again: tiles stall for 10–30 s. It was measured on iOS 27 devices; other servers have the same failure with Chrome on some mobile networks. [nginx PR #1901](https://github.com/nginx/nginx/pull/1901) adds the missing detection, but a connection still stalls briefly before it recovers, so the cap stays useful with it.

The cap is the `up ip …` lines in each server's `/etc/network/interfaces`, for IPv4 and IPv6 alike:

```
up ip route replace default via <gateway> dev <iface> onlink mtu 1450 table 443 || true
up ip rule add from <server address> ipproto udp sport 443 lookup 443 priority 100 || true
```

- **Any server that serves HTTP/3 needs it**, and the lines carry the server's address, gateway and interface, so a change of any of those must reach them too. When they don't match, nothing fails visibly except on the affected clients.
- **Check:** `ip rule`, `ip -6 rule` and `ip route show table 443`; `ip route get <client> from <server address> ipproto udp sport 443 dport 50000` must print `mtu 1450`.
- **Trap: curl may not reproduce packet-size faults.** Debian's build (OpenSSL QUIC) announces a 1200-byte limit, so nginx never sends it anything larger. Test with a client that announces 65527, as iOS does (e.g. aioquic).
