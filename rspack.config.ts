import path from 'node:path';
import process from 'node:process';
import type {
  Compiler,
  Configuration,
  CssExtractRspackLoaderOptions,
} from '@rspack/core';
import { rspack } from '@rspack/core';
import { ReactRefreshRspackPlugin } from '@rspack/plugin-react-refresh';
import HtmlRspackPlugin from 'html-rspack-plugin';
import { RspackManifestPlugin } from 'rspack-manifest-plugin';
import type { LoaderOptions as SassLoaderOptions } from 'sass-loader';
import TerserPlugin from 'terser-webpack-plugin';
import { TsCheckerRspackPlugin } from 'ts-checker-rspack-plugin';
import { OG_HEIGHT, OG_WIDTH, RspackIconsPlugin } from './RspackIconsPlugin.js';
import { RspackMarkdownDictPlugin } from './RspackMarkdownDictPlugin.js';
import { RspackSyncLanguagesPlugin } from './RspackSyncLanguagesPlugin.js';
import {
  RspackWebManifestPlugin,
  type WebManifestVariant,
} from './RspackWebManifestPlugin.js';
import type { Language } from './src/shared/langUtils.js';
import {
  expandSite,
  type Site,
  siteNames,
  siteUrls,
} from './src/shared/sites.js';
import csMessages from './src/translations/cs-shared.js';
import deMessages from './src/translations/de-shared.js';
import enMessages from './src/translations/en-shared.js';
import esMessages from './src/translations/es-shared.js';
import frMessages from './src/translations/fr-shared.js';
import huMessages from './src/translations/hu-shared.js';
import itMessages from './src/translations/it-shared.js';
import plMessages from './src/translations/pl-shared.js';
import type { SharedMessages } from './src/translations/sharedMessagesInterface.js';
import skMessages from './src/translations/sk-shared.js';
import slMessages from './src/translations/sl-shared.js';
import templatesConfig from './translation-manager/templates.json' with {
  type: 'json',
};

const __dirname = import.meta.dirname;

const prod = 'DEPLOYMENT' in process.env && process.env['DEPLOYMENT'] !== 'dev';
const cssModuleRegex = /\.module\.css$/;
const scssModuleRegex = /\.module\.scss$/;

// In prod, extract CSS to files; in dev, inject via <style> for HMR.
const styleOrExtractLoader = prod
  ? {
      loader: rspack.CssExtractRspackPlugin.loader,
      options: {
        publicPath: (resourcePath: string, context: string) =>
          `${path.relative(path.dirname(resourcePath), context)}/`,
      } satisfies CssExtractRspackLoaderOptions,
    }
  : 'style-loader';

// Browser targets. LightningCSS flattens native CSS nesting for them, which
// `css-loader` would ship verbatim (Firefox < 117, Chrome < 112, Safari < 16.5);
// SWC lowers JS syntax and injects core-js polyfills for the built-ins used.
const browserTargets = [
  '>= 0.5%',
  'last 2 versions',
  'Firefox ESR',
  'firefox >= 115',
  'not dead',
];

// For dependencies shipping class static blocks, a syntax error in Safari
// < 16.4. Syntax only, no polyfills, and not `browserTargets`: those reach
// Opera Mini, which would mean ES5. Safari 14 rather than 15, so that static
// blocks don't become class fields, whose initializers Safari 15 mis-scopes
// (webkit.org/b/236843).
const syntaxLoweringOptions = {
  env: { targets: { safari: '14', ios: '14' } },
  jsc: { parser: { syntax: 'ecmascript' } },
};

// Both domains are served from the same directory, so each entry document is
// emitted once per site with that site's portal name baked in.
const sites: Site[] = ['sk', 'eu'];

// The bootstrap copy of an entry document. The rest of its parameters (the
// title, the site name, the base URL) follow from the language and the site.
type EntryDoc = {
  lang: Language;
  shared: SharedMessages;
  errorHtml: string;
  nojsMessage: string;
  loadingMessage: string;
  /** The button a slow start offers for the build cached for offline use. */
  skipNetworkMessage: string;
  /** Web-manifest copy. Site-neutral — the portal name is added per site. */
  appDescription: string;
  /** Labels for the base manifest's `shortcuts`, in order. */
  shortcutNames: string[];
  /** The line under the wordmark on the social preview image. */
  tagline: string;
};

const enDoc: EntryDoc = {
  lang: 'en',
  shared: enMessages,
  errorHtml:
    '<h1>Problem starting application</h1>' +
    '<p>Please make sure you are using recent version of a modern browser (Google Chrome, Firefox, Safari, Opera, Edge, Chromium, Vivaldi, Brave, …).</p>',
  nojsMessage:
    'JavaScript enabled browser is required to run this application.',
  loadingMessage: 'Loading…',
  skipNetworkMessage: 'Start the version saved on this device',
  appDescription:
    'Freemap is a free map of Europe built on OpenStreetMap, for everyday use, the outdoors and advanced work with maps',
  shortcutNames: ['My maps', 'Route finder', 'Objects'],
  tagline: 'more than just a map',
};

const entryDocs: EntryDoc[] = [
  enDoc,
  {
    lang: 'sk',
    shared: skMessages,
    errorHtml:
      '<h1>Aplikáciu sa nepodarilo spustiť</h1>' +
      '<p>Uistite sa, že používate aktuálnu verziu niektorého zo súčasných prehliadačov (Google Chrome, Firefox, Safari, Opera, Edge, Chromium, Vivaldi, Brave, …).<p>',
    nojsMessage:
      'Aplikácia vyžaduje prehliadač so zapnutou podporou JavaScriptu.',
    loadingMessage: 'Načítavam…',
    skipNetworkMessage: 'Spustiť verziu uloženú v zariadení',
    appDescription:
      'Freemap je bezplatná mapa Európy z dát OpenStreetMap – na bežné použitie, do prírody aj na pokročilú prácu s mapami',
    shortcutNames: ['Moje mapy', 'Vyhľadávač trás', 'Objekty'],
    tagline: 'viac než len mapa',
  },
  {
    lang: 'cs',
    shared: csMessages,
    errorHtml:
      '<h1>Aplikaci se nepodařilo spustit</h1>' +
      '<p>Ujistěte se, že používáte aktuální verzi některého ze současných prohlížečů (Google Chrome, Firefox, Safari, Opera, Edge, Chromium, Vivaldi, Brave, …).<p>',
    nojsMessage:
      'Aplikace vyžaduje prohlížeč se zapnutou podporou JavaScriptu.',
    loadingMessage: 'Načítám…',
    skipNetworkMessage: 'Spustit verzi uloženou v zařízení',
    appDescription:
      'Freemap je bezplatná mapa Evropy z dat OpenStreetMap – pro běžné použití, do přírody i pro pokročilou práci s mapami',
    shortcutNames: ['Moje mapy', 'Vyhledávač tras', 'Objekty'],
    tagline: 'víc než jen mapa',
  },
  {
    lang: 'hu',
    shared: huMessages,
    errorHtml:
      '<h1>Hiba történt az alkalmazás elindításánál</h1>' +
      '<p>Győződjék meg arról, hogy egy modern böngésző (Google Chrome, Firefox, Safari, Opera, Edge, Chromium, Vivaldi, Brave, …) friss verzióját használja.</p>',
    nojsMessage:
      'Az alkalmazás futtatásához JavaScriptet támogató böngészőre van szükség.',
    loadingMessage: 'Betöltés…',
    skipNetworkMessage: 'Az eszközön tárolt verzió indítása',
    appDescription:
      'A Freemap ingyenes Európa-térkép az OpenStreetMap adatai alapján – mindennapi használatra, a szabadba és haladó térképes munkára',
    shortcutNames: ['Saját térképeim', 'Útvonaltervező', 'Objektumok'],
    tagline: 'több mint egy térkép',
  },
  {
    lang: 'it',
    shared: itMessages,
    errorHtml:
      "<h1>Problema nell'avvio dell'applicazione</h1>" +
      '<p>Per favore assicurati di utilizzare una versione recente di un browser moderno (Google Chrome, Firefox, Safari, Opera, Edge, Chromium, Vivaldi, Brave, …).</p>',
    nojsMessage:
      "E' richiesto un browser con JavaScript abilitato per avviare questa applicazione.",
    loadingMessage: 'Caricamento…',
    skipNetworkMessage: 'Avvia la versione salvata sul dispositivo',
    appDescription:
      "Freemap è una mappa gratuita dell'Europa basata sui dati di OpenStreetMap, per l'uso quotidiano, l'outdoor e il lavoro avanzato con le mappe",
    shortcutNames: ['Le mie mappe', 'Cerca percorso', 'Oggetti'],
    tagline: 'più di una semplice mappa',
  },
  {
    lang: 'de',
    shared: deMessages,
    errorHtml:
      '<h1>Fehler beim Starten der Anwendung</h1>' +
      '<p>Bitte stellen Sie sicher, dass Sie eine aktuelle Version eines modernen Browsers verwenden (Google Chrome, Firefox, Safari, Opera, Edge, Chromium, Vivaldi, Brave, …).</p>',
    nojsMessage:
      'Zum Ausführen dieser Anwendung ist ein Browser mit aktiviertem JavaScript erforderlich.',
    loadingMessage: 'Lade…',
    skipNetworkMessage: 'Auf dem Gerät gespeicherte Version starten',
    appDescription:
      'Freemap ist eine kostenlose Europakarte auf Basis von OpenStreetMap-Daten – für den Alltag, für draußen und für anspruchsvolle Arbeit mit Karten',
    shortcutNames: ['Meine Karten', 'Routenplaner', 'Objekte'],
    tagline: 'mehr als nur eine Karte',
  },
  {
    lang: 'pl',
    shared: plMessages,
    errorHtml:
      '<h1>Nie udało się uruchomić aplikacji</h1>' +
      '<p>Upewnij się, że używasz aktualnej wersji jednej ze współczesnych przeglądarek (Google Chrome, Firefox, Safari, Opera, Edge, Chromium, Vivaldi, Brave, …).</p>',
    nojsMessage: 'Aplikacja wymaga przeglądarki z włączoną obsługą JavaScript.',
    loadingMessage: 'Ładowanie…',
    skipNetworkMessage: 'Uruchom wersję zapisaną na urządzeniu',
    appDescription:
      'Freemap to bezpłatna mapa Europy oparta na danych OpenStreetMap – na co dzień, w teren i do zaawansowanej pracy z mapami',
    shortcutNames: ['Moje mapy', 'Wyszukiwarka tras', 'Obiekty'],
    tagline: 'więcej niż tylko mapa',
  },
  {
    lang: 'sl',
    shared: slMessages,
    errorHtml:
      '<h1>Aplikacije ni bilo mogoče zagnati</h1>' +
      '<p>Prepričajte se, da uporabljate najnovejšo različico sodobnega brskalnika (Google Chrome, Firefox, Safari, Opera, Edge, Chromium, Vivaldi, Brave, …).</p>',
    nojsMessage:
      'Za zagon te aplikacije potrebujete brskalnik z omogočenim JavaScriptom.',
    loadingMessage: 'Nalaganje…',
    skipNetworkMessage: 'Zaženi različico, shranjeno v napravi',
    appDescription:
      'Freemap je brezplačen zemljevid Evrope na podlagi podatkov OpenStreetMap – za vsak dan, za naravo in za zahtevnejše delo z zemljevidi',
    shortcutNames: ['Moji zemljevidi', 'Iskalnik poti', 'Objekti'],
    tagline: 'več kot le zemljevid',
  },
  {
    lang: 'fr',
    shared: frMessages,
    errorHtml:
      "<h1>Impossible de démarrer l'application</h1>" +
      "<p>Veuillez vous assurer d'utiliser une version récente d'un navigateur moderne (Google Chrome, Firefox, Safari, Opera, Edge, Chromium, Vivaldi, Brave, …).</p>",
    nojsMessage:
      'Un navigateur avec JavaScript activé est nécessaire pour exécuter cette application.',
    loadingMessage: 'Chargement…',
    skipNetworkMessage: 'Lancer la version enregistrée sur l’appareil',
    appDescription:
      'Freemap est une carte gratuite de l’Europe basée sur les données OpenStreetMap, pour le quotidien, le plein air et le travail avancé avec les cartes',
    shortcutNames: ['Mes cartes', 'Planificateur d’itinéraire', 'Objets'],
    tagline: 'plus qu’une simple carte',
  },
  {
    lang: 'es',
    shared: esMessages,
    errorHtml:
      '<h1>No se ha podido iniciar la aplicación</h1>' +
      '<p>Asegúrese de usar una versión actual de un navegador moderno (Google Chrome, Firefox, Safari, Opera, Edge, Chromium, Vivaldi, Brave, …).</p>',
    nojsMessage:
      'Esta aplicación necesita un navegador con JavaScript activado.',
    loadingMessage: 'Cargando…',
    skipNetworkMessage: 'Iniciar la versión guardada en el dispositivo',
    appDescription:
      'Freemap es un mapa gratuito de Europa basado en datos de OpenStreetMap, para el día a día, la naturaleza y el trabajo avanzado con mapas',
    shortcutNames: ['Mis mapas', 'Planificador de rutas', 'Objetos'],
    tagline: 'más que un simple mapa',
  },
];

/**
 * Warns when a **shared** stylesheet is emitted into more than one chunk.
 *
 * A `.css` reached only from lazily-loaded components is copied into each of
 * their chunk stylesheets, and loading the second one re-appends the shared
 * rules *after* the first component's own — so anything the two disagree about
 * at equal specificity silently swaps winner. It cost an afternoon once: the
 * panorama's move grip reverted to Bootstrap's the moment the toposcope opened.
 *
 * Nothing shows it in dev, which serves a single bundle, so the check is the
 * only thing standing between that and production. The fix it asks for is to
 * give the stylesheet an eager importer — see `doc/build-and-deploy.md`.
 *
 * `src/shared/` only, because that is where chunks that can be open at the same
 * time meet. A feature's own stylesheet reaches several chunks too — a message
 * that renders a component pulls it into all nine of that feature's language
 * chunks — but only one language is ever loaded, so those copies never meet and
 * never reorder anything. Wasted bytes there, not a hazard.
 */
class SingleCopyCssPlugin {
  apply(compiler: Compiler) {
    compiler.hooks.thisCompilation.tap('SingleCopyCss', (compilation) => {
      compilation.hooks.afterSeal.tap('SingleCopyCss', () => {
        const shared = path.resolve(__dirname, 'src/shared');

        const duplicated = [...compilation.modules]
          .filter((module) => {
            const file = module.nameForCondition();

            // The extracted styles only: the JS module with the class names
            // is copied into chunks regardless, and harmlessly.
            return (
              module.type === 'css/mini-extract' &&
              file?.endsWith('.css') &&
              file.startsWith(shared)
            );
          })
          .map((module) => ({
            file: module.nameForCondition() ?? '?',
            chunks: compilation.chunkGraph
              .getModuleChunks(module)
              .map((chunk) => chunk.name ?? String(chunk.id)),
          }))
          .filter(({ chunks }) => chunks.length > 1);

        for (const { file, chunks } of duplicated) {
          compilation.warnings.push(
            new rspack.WebpackError(
              `${path.relative(__dirname, file)} is emitted into ${chunks.length} chunks (${chunks.join(', ')}).\n` +
                'Whichever loads last wins any equal-specificity conflict with a feature stylesheet. ' +
                'Import it in Main.tsx too, so that it lands in main.css once. ' +
                'See doc/build-and-deploy.md.',
            ),
          );
        }
      });
    });
  }
}

// A language with no row here gets no entry document and no web manifest, and
// silently falls back to the domain's default ones. This config is not
// type-checked, so nothing but this guard catches the omission.
const missingDocs = ['en', ...templatesConfig.langs].filter(
  (lang) => !entryDocs.some((doc) => doc.lang === lang),
);

if (missingDocs.length > 0) {
  throw new Error(`entryDocs has no entry for: ${missingDocs.join(', ')}`);
}

/**
 * iOS splash screens, as `[width, height, dpr, orientation]`. The entry document
 * writes the media queries and `RspackIconsPlugin` renders the images, so both
 * read this list rather than each keeping their own.
 */
const splashScreens: [number, number, number, 'portrait' | 'landscape'][] = [
  [320, 568, 2, 'portrait'],
  [375, 667, 2, 'portrait'],
  [414, 896, 2, 'portrait'],
  [375, 812, 3, 'portrait'],
  [414, 736, 3, 'portrait'],
  [414, 896, 3, 'portrait'],
  [768, 1024, 2, 'portrait'],
  [834, 1112, 2, 'portrait'],
  [834, 1194, 2, 'portrait'],
  [1024, 1366, 2, 'portrait'],
  [810, 1080, 2, 'portrait'],
  [320, 568, 2, 'landscape'],
  [375, 667, 2, 'landscape'],
  [414, 896, 2, 'landscape'],
  [375, 812, 3, 'landscape'],
  [414, 736, 3, 'landscape'],
  [414, 896, 3, 'landscape'],
  [768, 1024, 2, 'landscape'],
  [834, 1112, 2, 'landscape'],
  [834, 1194, 2, 'landscape'],
  [1024, 1366, 2, 'landscape'],
  [810, 1080, 2, 'landscape'],
];

/**
 * Icon sizes the entry document links and `RspackIconsPlugin` renders. Shared
 * for the same reason as `splashScreens`: a size named in only one of the two
 * is either a 404 or an asset nothing asks for, and nothing would catch it.
 */
const faviconSizes = [16, 32, 48];

const appleTouchSizes = [57, 60, 72, 76, 114, 120, 144, 152, 167, 180, 1024];

/** The pixel size a splash entry renders at, portrait or landscape. */
const splashPixels = ([w, h, r, o]: (typeof splashScreens)[number]) =>
  [(o === 'portrait' ? w : h) * r, (o === 'portrait' ? h : w) * r] as [
    number,
    number,
  ];

// The installable app carries the portal name of the domain it was installed
// from and the copy of the language its entry document was served in.
// `id`/`start_url` stay `/`, so an already-installed app keeps its identity.
const webManifestVariants: WebManifestVariant[] = entryDocs.flatMap((doc) =>
  sites.map((site) => ({
    filename: `manifest-${site}-${doc.lang}.webmanifest`,
    name: siteNames[site],
    lang: doc.lang,
    description: doc.appDescription,
    shortcutNames: doc.shortcutNames,
  })),
);

// `next`: the MapLibre preview on next.freemap.sk, on the production services.
const baseUrlOf = (site: Site) =>
  ({ www: siteUrls[site], next: 'https://next.freemap.sk' })[
    process.env['DEPLOYMENT']!
  ] ?? 'https://local.freemap.sk:9000';

function htmlPluginProps(doc: EntryDoc, site: Site, filename: string) {
  return {
    filename,
    template: 'index.ejs',
    inject: false,
    templateParameters: {
      lang: doc.lang,
      site,
      title: expandSite(doc.shared.title, site),
      description: doc.shared.description,
      siteName: siteNames[site],
      baseUrl: baseUrlOf(site),
      errorHtml: doc.errorHtml,
      nojsMessage: doc.nojsMessage,
      loadingMessage: doc.loadingMessage,
      skipNetworkMessage: doc.skipNetworkMessage,
      prod,
      splashScreens,
      faviconSizes,
      appleTouchSizes,
      ogWidth: OG_WIDTH,
      ogHeight: OG_HEIGHT,
    },
  };
}

const config: Configuration = {
  mode: prod ? 'production' : 'development',
  // @rspack/cli auto-enables lazy compilation for web-only targets unless we
  // set it explicitly. It injects an XHR-based client that pings
  // /_rspack/lazy/trigger (harmless Firefox "XML Parsing Error" noise) and,
  // worse, gets bundled into the `sw`/`upload-sw` service-worker entries where
  // XMLHttpRequest is unavailable. Opt out.
  lazyCompilation: false,
  // maplibre-gl spawns its worker from a runtime URL (`new Worker(url)`), which
  // the bundler can't trace. That's by design here — MaplibreLayer supplies the
  // URL via `setWorkerUrl`.
  ignoreWarnings: [
    {
      module: /maplibre-gl[\\/]dist[\\/]maplibre-gl\.mjs$/,
      message: /Dynamic module path/,
    },
  ],
  // The size hints fire on every build, mostly for the manual's screenshots.
  performance: { hints: false },
  context: path.resolve(__dirname, 'src'),
  entry: {
    main: './app/index.tsx',
    // Production only: there is no DSN in development, and a second entry on
    // the page would get its own HMR client and React Refresh runtime.
    // Not named `sentry`, which filter lists block.
    ...(prod ? { reporting: './app/sentry.ts' } : {}),
    sw: './sw/sw.ts',
    'upload-sw': './sw/upload-sw.ts',
  },
  output: {
    clean: true,
    filename: (pathData) => {
      return pathData.chunk?.name === 'upload-sw' ||
        pathData.chunk?.name === 'sw'
        ? '[name].js'
        : '[name].[chunkhash].js';
    },
    chunkFilename: '[name].[chunkhash].js',
    path: path.resolve(__dirname, 'dist'),
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js'],
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@app': path.resolve(__dirname, 'src/app'),
      '@shared': path.resolve(__dirname, 'src/shared'),
      '@features': path.resolve(__dirname, 'src/features'),
      '@osm': path.resolve(__dirname, 'src/osm'),
    },
    extensionAlias: {
      '.js': ['.js', '.ts', '.tsx'],
    },
  },
  optimization: {
    minimizer: [
      new TerserPlugin({
        minify: TerserPlugin.swcMinify,
        // An ES module worker, which this would parse as a script; its loader
        // minifies it instead.
        exclude: /^maplibre-gl-worker\./,
      }),
      // LightningCSS (replaces cssnano) so it also downlevels native CSS
      // nesting to flat selectors for the browsers in `browserTargets`.
      new rspack.LightningCssMinimizerRspackPlugin({
        minimizerOptions: { targets: browserTargets },
      }),
    ],
  },
  devServer: {
    hot: true,
    liveReload: false,
    server: {
      type: 'https',
      options: {
        key: path.resolve(__dirname, 'ssl/freemap.sk.key'),
        cert: path.resolve(__dirname, 'ssl/freemap.sk.pem'),
      },
    },
    host: '0.0.0.0',
    port: 9000,
    allowedHosts: 'all',
    client: {
      overlay: false,
    },
    static: false,
  },
  devtool: prod ? 'source-map' : 'eval-source-map',
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        exclude: /node_modules/,
        loader: 'builtin:swc-loader',
        options: {
          // Only app code: node_modules is excluded above, so a dependency's own
          // use of a newer built-in is not polyfilled.
          env: {
            targets: browserTargets,
            mode: 'usage',
            coreJs: '3.50',
          },
          jsc: {
            parser: {
              syntax: 'typescript',
              tsx: true,
            },
            transform: {
              react: {
                runtime: 'automatic',
                refresh: !prod,
              },
              // Memoizes components and their intermediate values, which this
              // app needs because `Main` subscribes to some forty selectors and
              // renders the whole tree beneath it: without it, any store change
              // re-renders every marker on the map. SWC runs it natively, so it
              // costs no Babel pass. Needs React 19 for `react/compiler-runtime`.
              reactCompiler: true,
            },
          },
        },
        type: 'javascript/auto',
      },
      {
        test: /\.(png|svg|jpg|jpeg|gif|woff|ttf|eot|woff2)$/,
        type: 'asset/resource',
        // Keep the original filename in the emitted asset so URLs are readable.
        generator: { filename: '[name].[contenthash][ext]' },
      },
      {
        test: /\.scss$/,
        use: [
          styleOrExtractLoader,
          {
            loader: 'css-loader',
            options: {
              modules: {
                auto: scssModuleRegex,
                namedExport: false,
                exportLocalsConvention: 'as-is',
                localIdentName: prod
                  ? '[hash:base64:6]'
                  : '[path][name]__[local]',
              },
            },
          },
          {
            loader: 'sass-loader',
            options: {
              sassOptions: {
                quietDeps: true,
              },
            } satisfies SassLoaderOptions,
          },
        ],
      },
      {
        test: /\.css$/,
        oneOf: [
          {
            // CSS modules get a precise `*.module.d.css.ts` declaration emitted
            // next to each file (see cssModulesDtsLoader.js). It must sit
            // directly above css-loader so it receives css-loader's JS output
            // (the locals object), which it parses to extract the class names.
            test: cssModuleRegex,
            use: [
              styleOrExtractLoader,
              {
                loader: path.resolve('cssModulesDtsLoader.js'),
              },
              {
                loader: 'css-loader',
                options: {
                  modules: {
                    namedExport: false,
                    // camelCase kebab class names so they can be accessed as
                    // `classes.fooBar` rather than `classes['foo-bar']`. The
                    // dts loader picks up whatever keys css-loader emits.
                    exportLocalsConvention: 'camelCaseOnly',
                    localIdentName: prod
                      ? '[hash:base64:6]'
                      : '[path][name]__[local]',
                  },
                },
              },
            ],
          },
          {
            // Global stylesheets — no css-modules transform, no typings.
            use: [
              styleOrExtractLoader,
              {
                loader: 'css-loader',
                options: { modules: false },
              },
            ],
          },
        ],
      },
      {
        test: /\.md$/,
        use: [
          {
            loader: 'html-loader',
          },
          {
            loader: path.resolve('markdown-loader.js'),
          },
        ],
        type: 'javascript/auto',
      },
      {
        test: /\.mjs$/,
        include: /node_modules/,
        type: 'javascript/auto',
        // Some published `.mjs` (e.g. react-qr-code) import dependencies
        // without a file extension; relax fully-specified ESM resolution so
        // those bare `qr.js/lib/QRCode`-style requests resolve.
        resolve: { fullySpecified: false },
      },
      {
        test: /\.(wasm|wgsl)$/,
        type: 'asset/resource',
      },
      {
        // maplibre-gl's worker is loaded by URL at runtime, not bundled, so it
        // stays a raw asset — the `.mjs` rule above would otherwise parse it as
        // a module.
        test: /[\\/]maplibre-gl-worker\.mjs$/,
        type: 'asset/resource',
        generator: { filename: '[name].[contenthash].js' },
        use: [
          { loader: path.resolve('maplibreWorkerLoader.js') },
          {
            loader: 'builtin:swc-loader',
            options: {
              ...syntaxLoweringOptions,
              jsc: {
                ...syntaxLoweringOptions.jsc,
                minify: { compress: true, mangle: true },
              },
              minify: prod,
            },
          },
        ],
      },
      {
        test: /\.m?js$/,
        include:
          /[\\/]node_modules[\\/](maplibre-gl|@maplibre[\\/]maplibre-gl-style-spec|three)[\\/]/,
        exclude: /[\\/]maplibre-gl-worker\.mjs$/,
        loader: 'builtin:swc-loader',
        options: syntaxLoweringOptions,
      },
    ],
  },
  plugins: [
    new SingleCopyCssPlugin(),
    !prod &&
      new TsCheckerRspackPlugin({
        typescript: {
          configFile: path.resolve(__dirname, 'tsconfig.json'),
        },
      }),
    new RspackMarkdownDictPlugin({ dir: 'src/documents' }),
    new RspackMarkdownDictPlugin({
      dir: 'src/manual',
      modulePath: 'node_modules/virtual/manual-dict.js',
    }),
    new RspackSyncLanguagesPlugin({
      root: __dirname,
      script: path.resolve(
        __dirname,
        'translation-manager/sync-language-files.js',
      ),
    }),
    !prod && new ReactRefreshRspackPlugin(),
    new RspackManifestPlugin({
      fileName: 'assets-manifest.json',
      filter: (file) => {
        return (
          !file.name.endsWith('.map') &&
          !file.name.endsWith('.sw') &&
          file.name !== '.htaccess'
        );
      },
    }),
    new rspack.EnvironmentPlugin({
      ...(prod ? { NODE_ENV: 'production' } : null), // for react
      BROWSER: 'true',
      PREVENT_ADS: 'PREVENT_ADS' in process.env ? 'true' : '',
      DEPLOYMENT: process.env['DEPLOYMENT'] ?? null,
      FM_MAPSERVER_URL:
        process.env['FM_MAPSERVER_URL'] || 'https://outdoor.tiles.freemap.sk',
      // terrain-tiles: elevation for parametric shading, and shading rendered
      // on the server.
      FM_TERRAIN_TILES_URL:
        process.env['FM_TERRAIN_TILES_URL'] ||
        'https://terrain.tiles.freemap.sk',
      // Own osm2pgsql-backed API (freemap-osm-api): the objects layer and map
      // details. Europe only.
      FM_OSM_API_URL: process.env['FM_OSM_API_URL'] || 'https://osm.freemap.sk',
      // Changeset listings and OSM notes — element geometry comes from the own API.
      OSM_API_URL:
        process.env['OSM_API_URL'] || 'https://api.openstreetmap.org',
      // Self-hosted Photon: forward search and reverse geocoding. Its index
      // fixes which languages `lang=` may ask for — see doc/photon-geocoder.md.
      PHOTON_URL: process.env['PHOTON_URL'] || 'https://photon.freemap.sk',
      // Origin for the weather radar layer. Addressed directly: the upstream
      // authenticates by Referer and sends CORS for our origins, so nothing of
      // ours needs to sit in the path. Note both depend on the request
      // carrying a Referer — see the `referrerPolicy` in RadarLayer and in the
      // status fetch, since the app is served with `Referrer-Policy:
      // no-referrer`.
      WEATHER_RADAR_URL:
        process.env['WEATHER_RADAR_URL'] || 'https://cache.bigware.sk',
      // Panorama rendering. Addressed directly rather than through the API: it
      // takes the account's bearer token itself, clamps the quality it grants,
      // and queues by whatever priority it decides — see doc/panorama.md.
      TERRAIN_URL: process.env['TERRAIN_URL'] || 'https://terrain.freemap.sk',
      BASE_URL:
        {
          www: 'https://www.freemap.sk',
          next: 'https://next.freemap.sk',
        }[process.env['DEPLOYMENT']!] ?? 'https://local.freemap.sk:9000',
      // Overridable by a dev build only, to sign in against production, whose
      // tokens production tile hosts accept.
      API_URL:
        {
          www: 'https://backend.freemap.sk',
          next: 'https://backend.freemap.sk',
        }[process.env['DEPLOYMENT']!] ??
        (process.env['API_URL'] || 'https://local.freemap.sk:3000'),
      MATOMO_SITE_ID: { www: '1' }[process.env['DEPLOYMENT']!] ?? null,
      SENTRY_DSN:
        {
          www: 'https://6a5c1cf5b7a1d03dd6346c1a0bf60449@sentry.freemap.sk/2',
          next: 'https://6a5c1cf5b7a1d03dd6346c1a0bf60449@sentry.freemap.sk/2',
        }[process.env['DEPLOYMENT']!] ?? null,
      FB_APP_ID:
        { www: '681854635902254', next: '681854635902254' }[
          process.env['DEPLOYMENT']!
        ] ?? null,
      GRAPHHOPPER_URL:
        {
          www: 'https://graphhopper.freemap.sk',
        }[process.env['DEPLOYMENT']!] || 'https://graphhopper.freemap.sk', //'http://localhost:8989',
    }),
    // Entry documents: one per site × language, plus the plain `index.html`
    // that dev serves and the service worker keeps as the offline shell.
    new HtmlRspackPlugin(htmlPluginProps(enDoc, 'sk', 'index.html')),
    ...entryDocs.flatMap((doc) =>
      sites.map(
        (site) =>
          new HtmlRspackPlugin(
            htmlPluginProps(doc, site, `index-${site}-${doc.lang}.html`),
          ),
      ),
    ),
    new RspackWebManifestPlugin({
      base: 'manifest.webmanifest',
      variants: webManifestVariants,
    }),
    new RspackIconsPlugin({
      flower: 'images/freemap-flower.svg',
      sites: sites.map((site) => ({
        site,
        wordmark: `images/freemap-logo-${site}.svg`,
      })),
      splashSizes: splashScreens.map(splashPixels),
      // Widths must match the `width` each rule gives the header button in
      // `src/app/styles/index.css`; the rasters are drawn to fill it exactly.
      headerLogos: [
        ...sites.map((site) => ({
          name: `freemap-logo-${site}`,
          source: `images/freemap-logo-${site}.svg`,
          width: site === 'eu' ? 136 : 134,
        })),
        {
          name: 'freemap-flower',
          source: 'images/freemap-flower.svg',
          width: 45,
        },
      ],
      headerOutDir: 'images/generated',
      faviconSizes,
      appleTouchSizes,
      taglines: entryDocs.map((doc) => ({
        lang: doc.lang,
        text: doc.tagline,
      })),
      fontFile: 'fonts/LiberationSans-Bold.ttf',
    }),
    new rspack.CopyRspackPlugin({
      patterns: [
        {
          from: 'static/**/*',
          to: '[name][ext]',
          globOptions: { dot: true, ignore: ['**/.well-known/**'] },
        },
        {
          // The flattening pattern above would drop its directory.
          from: 'static/.well-known',
          to: '.well-known',
        },
        {
          // The pre-JS bootstrap and the service worker fetch the logos by fixed
          // root URL, so they need an unhashed copy beside the bundled one.
          from: 'images/freemap-*.svg',
          to: '[name][ext]',
        },
      ],
    }),
    prod &&
      new rspack.CssExtractRspackPlugin({
        filename: '[name].[chunkhash].css',
        chunkFilename: '[name].[chunkhash].css',
      }),
  ].filter(Boolean),
};

export default config;
