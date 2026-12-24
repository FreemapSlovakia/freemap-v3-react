#!/usr/bin/env node
// Captures the manual's screenshots from a running dev server into
// src/manual/images/<name>.<lang>.webp, each shot in a fresh profile.
//
//   node scripts/manual-screenshots.mjs [name…]
//
// Env: FM_URL (default https://local.freemap.sk:9000), LANGS (default sk,en),
// CHROMIUM (default /usr/bin/chromium), LOCAL_TILES (default
// http://localhost:3050: a dev tile server, whose tiles are taken from
// production instead). Needs `cwebp` on PATH.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE = process.env.FM_URL ?? 'https://local.freemap.sk:9000';

const OUT = path.resolve('src/manual/images');

const LANGS = process.env.LANGS?.split(',') ?? ['sk', 'en'];

// A dev tile server holds only what it has rendered, so low zooms come out blank.
const LOCAL_TILES = process.env.LOCAL_TILES ?? 'http://localhost:3050';

const OUTDOOR_TILES = 'https://outdoor.tiles.freemap.sk';

const MAP = 'map=13/48.7483/19.1480&layers=X';

// A hiking route across Banská Bystrica.
const ROUTE = 'points=48.7356/19.1458,48.7800/19.2350&transport=hiking';

// From Jasná up Chopok, leaving tomorrow at 08:00 in Slovakia's winter time,
// so always within the forecast.
const CHOPOK_HIKE = `map=14/48.9520/19.5900&layers=X&tools=route-planner&points=48.9600/19.5870,48.9433/19.5925&transport=hiking&departure=${new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)}T07:00Z`;

// The High Tatras and their valleys in the "Hypsometric tints + shading" preset.
const SHADED =
  'map=12/49.1200/20.1000&layers=h&l.h=s00000000!color-relief_0.0_5A9E5AFF_200.0_A8C878FF_500.0_E8DC96FF_1000.0_D4A868FF_1600.0_B07C54FF_2300.0_968278FF_3000.0_FFFFFFFF!hillshade-igor_135.0_1.0_000000CC';

const LAYERS_PANEL = '.fm-layers-panel';

// From Kráľova hoľa to 20 km; the link computes the viewshed on arrival.
const VIEWSHED =
  'map=10/48.8828/20.1393&layers=X~v&viewshed=48.8828,20.1393,20';

// A line west of Banská Bystrica, the map's centre west of it, so it lies
// under the selection toolbar and its crop takes in nothing of the search box.
const DRAWN_LINE =
  'map=14/48.7480/19.1200&layers=X&line=48.7560/19.1250,48.7530/19.1420,48.7450/19.1500,48.7400/19.1680';

// A track from Banská Bystrica north-east, as a drawn line.
const TRACK_LINE =
  '48.7395/19.1530,48.7520/19.1700,48.7650/19.1850,48.7780/19.1980,48.7905/19.2073';

// Toasts (attribution, cookie consent) would land in every shot, and on a
// phone cover the map's clicks.
const HIDE_CSS = '.fm-toasts { display: none !important; }';

// A phone's viewport, for the shots taken a second time as a phone shows them.
const PHONE = { width: 390, height: 760 };

// On a phone a toolbar wider than the screen scrolls; in a picture that reads
// as cut off, so there it wraps onto more rows instead.
const WRAP_CSS =
  '.fm-toolbar > .btn-toolbar { flex-wrap: wrap !important; row-gap: var(--fm-space-1); }';

/**
 * `crop` is a selector (the union of what it matches and of the boxes
 * `cropAlso(viewport)` returns, such as places drawn on the map's canvas, plus
 * `pad` CSS px of the map around it, 8 unless set, as far as the viewport goes);
 * without it the whole `viewport` is taken. `steps(page, lang, viewport)` runs
 * once the map is idle, before the capture.
 * `mobile` also takes it on a touch phone (`mobileViewport`, else `PHONE`), as
 * `<name>.<lang>.mobile.webp`, which a narrow screen shows instead.
 */
const shots = [
  {
    name: 'screen',
    hash: MAP,
    mobile: true,
    // The narrowest with the bottom bar on one line.
    viewport: { width: 820, height: 520 },
  },
  {
    name: 'map-toolbar',
    hash: MAP,
    mobile: true,
    crop: '.fm-ib-scroller-bottom .fm-toolbar',
  },
  {
    name: 'map-3d',
    // The High Tatras from the south, tilted onto the terrain; turned little,
    // as the map's labels are drawn in its tiles and turn with it.
    hash: 'map=13/49.1450/20.1200/15/62&layers=X',
    viewport: { width: 820, height: 520 },
  },
  {
    name: 'compass-menu',
    hash: MAP,
    steps: async (page) => {
      await page
        .locator('.fm-ib-scroller-bottom .fm-toolbar .dropdown-toggle-split')
        .click();
    },
    crop: '.btn-group:has(> .dropdown-toggle-split), .dropdown-menu.show',
  },
  {
    name: 'context-menu',
    hash: MAP,
    steps: async (page) => {
      // High enough for the menu to open downwards in full.
      await page.mouse.click(640, 150, { button: 'right' });
    },
    crop: '.dropdown-menu.show',
  },
  {
    name: 'search-functions',
    hash: MAP,
    mobile: true,
    steps: async (page) => {
      await page.locator('.fm-toolbar.mt-2 input').fill('export');
    },
    crop: '.fm-toolbar.mt-2, .dropdown-menu.show',
  },
  {
    name: 'route-planner-toolbar',
    hash: `map=13/48.7640/19.1900&layers=X&tools=route-planner&${ROUTE}`,
    mobile: true,
    // Only the tool taking map clicks has it; finish picking stays on.
    crop: '.fm-toolbar-map-click',
  },
  {
    name: 'route-planner-route',
    hash: `map=13/48.7640/19.1900&layers=X&tools=route-planner&${ROUTE}`,
    // The narrowest the route finder's toolbar fits in; the height keeps the
    // route and the label at its finish clear of the toolbars.
    viewport: { width: 1280, height: 760 },
    steps: async (page) => {
      // The itinerary opens with the route and would cover its finish.
      await page.locator('.fm-dock .btn-close').click();

      await page.locator('.fm-dock').waitFor({ state: 'detached' });

      await settleMap(page, 'route-planner-route');
    },
  },
  {
    name: 'route-planner-itinerary',
    hash: CHOPOK_HIKE,
    // Low enough to leave little empty panel under the rows.
    viewport: { width: 1280, height: 620 },
    crop: '.fm-dock',
  },
  {
    name: 'route-planner-weather',
    hash: CHOPOK_HIKE,
    viewport: { width: 1280, height: 760 },
    steps: async (page, lang) => {
      const dock = page.locator('.fm-dock');

      await dock
        .getByText(lang === 'sk' ? 'Počasie' : 'Weather', { exact: true })
        .click();

      await dock.getByText('°C').first().waitFor();
    },
    crop: '.fm-dock',
  },
  {
    name: 'weather-forecast',
    // Chopok, with its first hour's details open.
    hash: 'map=12/48.9433/19.5925&layers=X&panel=weather/48.9433%2C19.5925',
    viewport: { width: 1280, height: 1100 },
    steps: async (page) => {
      const row = page.locator('.fm-dock tbody tr').first();

      await row.waitFor();

      await row.click();
    },
    crop: '.fm-dock',
  },
  {
    name: 'drawing-toolbar',
    hash: `${MAP}&tools=import-file`,
    mobile: true,
    steps: async (page) => {
      await page
        .locator('.fm-toolbar:has(#more) .dropdown-toggle')
        .first()
        .click();
    },
    crop: '.fm-toolbar:has(#more), .dropdown-menu.show',
  },
  {
    name: 'drawing-line',
    hash: DRAWN_LINE,
    steps: async (page, _lang, viewport) => {
      // Selects the line by a click at the middle of its middle segment.
      const a = project(DRAWN_LINE, viewport, 48.753, 19.142);

      const b = project(DRAWN_LINE, viewport, 48.745, 19.15);

      await page.mouse.click((a.x + b.x) / 2, (a.y + b.y) / 2);
    },
    crop: '.fm-toolbar-selection',
    cropAlso: (viewport) => {
      const nw = project(DRAWN_LINE, viewport, 48.756, 19.125);

      const se = project(DRAWN_LINE, viewport, 48.74, 19.168);

      return [{ x: nw.x, y: nw.y, width: se.x - nw.x, height: se.y - nw.y }];
    },
  },
  {
    name: 'tracks-profile',
    hash: `map=13/48.765/19.18&layers=X&line=${TRACK_LINE}&elevation-chart=track-viewer&elevation-chart-range=4500,7000`,
    crop: '.fm-elevation-chart',
  },
  {
    name: 'tracks-export',
    hash: `map=13/48.765/19.18&layers=X&line=${TRACK_LINE}&show=map-features-export`,
    crop: '.modal-dialog',
  },
  {
    name: 'photos-toolbar',
    hash: `${MAP}~I`,
    mobile: true,
    crop: '.fm-toolbar:has(#more)',
  },
  {
    name: 'photos-viewer',
    // A Wikimedia Commons photo near Banská Bystrica; the footer captured is
    // the same for any photo, should this one go.
    hash: `${MAP}~I&show=gallery-viewer/-153579246`,
    steps: async (page) => {
      // The modal scrolls, not the page.
      await page.locator('.modal.show .modal-footer').scrollIntoViewIfNeeded();
    },
    crop: '.modal.show .modal-footer',
  },
  {
    name: 'tracking-toolbar',
    hash: `${MAP}&tools=tracking`,
    mobile: true,
    crop: '.fm-toolbar:has(#tracking_visual)',
  },
  {
    name: 'offline-new-map',
    hash: `${MAP}&show=offline-maps`,
    // The form scrolls inside the modal at 800 px.
    viewport: { width: 1280, height: 1000 },
    steps: async (page, lang) => {
      await page
        .locator('.modal-content button', {
          hasText: { en: 'Add offline map', sk: 'Pridať offline mapu' }[lang],
        })
        .click();

      // Its size estimate samples real tiles.
      await page.waitForTimeout(2000);
    },
    crop: '.modal-content',
  },
  {
    name: 'maps-menu',
    hash: MAP,
    mobile: true,
    // Tall enough for the whole menu to open upwards.
    viewport: { width: 1280, height: 900 },
    steps: async (page) => {
      // The map menu's toggle is the only bottom-bar button with a title.
      await page.locator('.fm-ib-scroller-bottom button[title]').click();
    },
    crop: '.fm-ib-scroller-bottom .fm-toolbar, .dropdown-menu.show',
  },
  {
    name: 'maps-layers-panel',
    hash: 'map=14/48.7483/19.1480&layers=S~xh~xc',
    mobile: true,
    steps: async (page) => {
      await page.keyboard.press('.');
    },
    crop: '.fm-layers-panel',
  },
  {
    name: 'maps-installed',
    hash: `${MAP}&show=map-manager`,
    // The filter panel starts closed, so the installed table fills the shot.
    viewport: { width: 1280, height: 1000 },
    steps: async (page, lang) => {
      // The catalog loaded, rather than "Loading…" under the table.
      await page
        .locator('.modal-content h6', {
          hasText: { en: 'Available maps', sk: 'Dostupné mapy' }[lang],
        })
        .waitFor();
    },
    crop: '.modal-content',
  },
  {
    name: 'shading-map',
    hash: SHADED,
    viewport: { width: 820, height: 520 },
  },
  {
    name: 'shading-panel',
    hash: SHADED,
    mobile: true,
    // Tall enough for the selected layer's settings down to its colour.
    viewport: { width: 1280, height: 1200 },
    mobileViewport: { width: 390, height: 1100 },
    steps: async (page) => {
      // A lone base map's panel opens straight on its settings.
      await page.keyboard.press('.');

      const items = page.locator(`${LAYERS_PANEL} .list-group-item`);

      await items.first().waitFor();

      await items.last().click();
    },
    crop: LAYERS_PANEL,
  },
  {
    name: 'shading-presets',
    hash: SHADED,
    // The presets menu runs down past 1200 px.
    viewport: { width: 1280, height: 1500 },
    steps: async (page) => {
      await page.keyboard.press('.');

      await page
        .locator(`${LAYERS_PANEL} .dropdown.ms-auto > .dropdown-toggle`)
        .click();
    },
    crop: `${LAYERS_PANEL}, .dropdown-menu.show`,
  },
  {
    name: 'panorama-panel',
    // Slavkovský štít, looking north over the High Tatras.
    hash: 'map=12/49.17/20.10&layers=X&tools=panorama',
    steps: async (page) => {
      // A render starts only on an act, not with the page: the viewpoint goes in
      // after start-up.
      await page.evaluate(() => {
        location.hash =
          'map=12/49.17/20.10&layers=X&tools=panorama&panorama=49.1666,20.1841';
      });

      await page.waitForSelector('.fm-panorama canvas', {
        timeout: 90_000,
      });

      await page.waitForFunction(
        () => !document.querySelector('.spinner-border'),
        undefined,
        { timeout: 90_000 },
      );

      await page.getByText('Ľadový štít', { exact: true }).first().click();

      await page.waitForTimeout(1500);
    },
    crop: '.fm-floating-window',
    // The viewpoint's marker, standing on its point.
    cropAlso: (viewport) => {
      const p = project('map=12/49.17/20.10', viewport, 49.1666, 20.1841);

      return [{ x: p.x - 16, y: p.y - 44, width: 32, height: 46 }];
    },
  },
  {
    name: 'viewshed-map',
    hash: VIEWSHED,
    mobile: true,
    viewport: { width: 820, height: 520 },
    // Computed on the terrain server.
    steps: waitForViewshed,
  },
  {
    name: 'viewshed-toolbar',
    hash: VIEWSHED,
    mobile: true,
    steps: async (page) => {
      await waitForViewshed(page);

      // Range and detail; amber without premium, which every shot is.
      await page.locator('.fm-dropdown-toggle-nocaret.text-warning').click();

      // Away from the toggle, whose tooltip would cover the menu.
      await page.mouse.move(5, 700);

      await page.waitForTimeout(800);
    },
    crop: '.fm-toolbar:has(.fm-dropdown-toggle-nocaret.text-warning), .dropdown-menu.show',
  },
  {
    name: 'toposcope-dial',
    // A centre at Banská Bystrica with rays to five summits.
    hash: 'map=10/48.78/19.40&layers=X&tools=toposcope&point=48.738/19.158%1EL%7Blocation%7D%1EIpoi%3Aviewpoint%1EPtoposcope%1Fcenter&point=48.8828/20.1394%1ELKr%C3%A1%C4%BEova%20ho%C4%BEa&point=48.9378/19.6364%1EL%C4%8Eumbier&point=49.1906/19.0314%1ELVe%C4%BEk%C3%BD%20Kriv%C3%A1%C5%88&point=48.4024/18.8778%1ELSitno&point=48.6353/19.4825%1ELPo%C4%BEana',
    // Tall enough for the square panel to open at 500 px.
    viewport: { width: 1280, height: 1000 },
    crop: '.fm-toposcope',
  },
  {
    name: 'map-export-dialog',
    hash: `map=13/48.765/19.18&layers=X&line=${TRACK_LINE}&show=map-to-document-export`,
    // The whole form: the scrollable modal is ~1580 px tall.
    viewport: { width: 1280, height: 1660 },
    // Not `.modal-dialog`, which a scrollable modal stretches to the viewport.
    crop: '.modal-content',
  },
  {
    name: 'map-export-ready',
    hash: `map=13/48.765/19.18&layers=X&line=${TRACK_LINE}&show=map-to-document-export`,
    steps: async (page) => {
      await page.locator('.modal-footer button.btn-primary').first().click();

      // The result's Save split button; a render takes a while.
      await page
        .locator('.modal-footer .dropdown-toggle')
        .waitFor({ timeout: 120_000 });
    },
    crop: '.modal-content',
  },
  {
    name: 'objects-search',
    hash: MAP,
    mobile: true,
    steps: async (page, lang) => {
      await page
        .locator('.fm-toolbar.mt-2 input')
        .fill(lang === 'sk' ? 'prameň' : 'spring');
    },
    crop: '.fm-toolbar.mt-2, .dropdown-menu.show',
  },
  {
    name: 'objects-details',
    // Peaks around Chopok, Chopok's panel open: prominence and key col.
    hash: 'map=14/48.9380/19.5800&layers=X&objects=natural=peak&panel=object/node/245954616',
    viewport: { width: 1280, height: 900 },
    steps: async (page) => {
      await page.locator('.fm-dock .lead, .fm-dock table').first().waitFor();
    },
    crop: '.fm-dock',
  },
  {
    name: 'map-details-results',
    hash: 'map=17/48.7360/19.1460&layers=X&tools=map-details',
    mobile: true,
    // The list holds ~40 rows; a lower viewport keeps the crop shorter.
    viewport: { width: 1280, height: 700 },
    steps: async (page) => {
      // Near Námestie SNP in Banská Bystrica, in the middle on a phone too.
      await page.mouse.click(page.viewportSize().width / 2, 400);

      await page.locator('.dropdown-menu.show .dropdown-item').nth(5).waitFor();
    },
    crop: '.fm-toolbar.mt-2, .dropdown-menu.show',
  },
  {
    name: 'map-details-selected',
    hash: 'map=17/48.7360/19.1460&layers=X&tools=map-details',
    viewport: { width: 1280, height: 760 },
    steps: async (page) => {
      await page.mouse.click(640, 400);

      // Its name is Slovak in either language.
      await page
        .locator('.dropdown-menu.show .dropdown-item', { hasText: 'Katedrála' })
        .click();

      // The map moves to it and its details open.
      await page.waitForTimeout(3000);
    },
  },
  {
    name: 'changesets-toolbar',
    hash: `${MAP}&tools=changesets`,
    mobile: true,
    crop: '.fm-toolbar:has(#days)',
  },
  {
    name: 'account-login',
    hash: `${MAP}&show=login`,
    steps: async (page, lang) => {
      // A fresh profile has no cookie consent, which disables the providers;
      // the consent toast is hidden, so its button is clicked by event.
      await page
        .locator('.fm-toasts button', {
          hasText: { sk: 'Prijať', en: 'Accept' }[lang],
        })
        .dispatchEvent('click');
    },
    crop: '.modal-content',
  },
  {
    name: 'custom-maps-form',
    hash: `${MAP}&show=map-manager`,
    // The whole form fits without scrolling inside the modal.
    viewport: { width: 1280, height: 1000 },
    steps: async (page, lang) => {
      await page
        .locator('.modal-content button', {
          hasText: { en: 'New custom map', sk: 'Nová vlastná mapa' }[lang],
        })
        .click();

      await page.locator('.modal-content input#name').fill('OpenTopoMap');

      await page
        .locator('.modal-content input#url')
        .fill('https://tile.opentopomap.org/{z}/{x}/{y}.png');
    },
    crop: '.modal-content',
  },
  {
    name: 'weather-radar-toolbar',
    hash: 'map=8/48.7483/19.1480&layers=X~R',
    mobile: true,
    steps: async (page) => {
      // The slider renders once the frame list has loaded.
      await page.waitForSelector('.fm-toolbar:has(input[type=range])');
    },
    crop: '.fm-toolbar:has(input[type=range])',
  },
  {
    name: 'devices-open-in',
    hash: MAP,
    // The submenu is ~640 px tall.
    viewport: { width: 1280, height: 1000 },
    steps: async (page) => {
      await page.mouse.click(640, 150, { button: 'right' });

      // "Open in…" is the context menu's last item.
      await page
        .locator('.dropdown-menu.show button.dropdown-item')
        .last()
        .click();
    },
    crop: '.dropdown-menu.show',
  },
  {
    name: 'devices-garmin-export',
    hash: `${MAP}&line=48.745/19.13,48.75/19.15,48.752/19.17&show=map-features-export`,
    steps: async (page) => {
      await page.locator('label[for="garmin"]').click();
    },
    crop: '.modal-content',
  },
  {
    name: 'events-map',
    // Czechia, where the hiking club's imported calendar fills the map.
    hash: 'map=8/49.80/15.40&layers=X~A',
    mobile: true,
    viewport: { width: 820, height: 520 },
    steps: async (page) => {
      // The events are fetched, and only then a map source.
      await page.waitForFunction(
        () =>
          performance
            .getEntriesByType('resource')
            .some((e) => /\/events\?/.test(e.name) && e.responseEnd > 0),
        undefined,
        { timeout: 30_000 },
      );

      await settleMap(page, 'events-map');
    },
  },
  {
    name: 'events-panel',
    // Novoroční výstup na Kleť, an imported event. TODO: once it has passed, or
    // its calendar drops it, pick another upcoming event's id.
    hash: 'map=12/48.5154/14.1720&layers=X~A&panel=event/BZTC3wff',
    viewport: { width: 1280, height: 900 },
    steps: async (page) => {
      await page
        .locator('.fm-dock .lead, .fm-dock h5, .fm-dock p')
        .first()
        .waitFor();
    },
    crop: '.fm-dock',
  },
  {
    name: 'events-filter',
    hash: 'map=8/49.80/15.40&layers=X~A&show=events-filter',
    viewport: { width: 1280, height: 1300 },
    crop: '.modal-content',
  },
  {
    name: 'embed-dialog',
    // A route on the map, so the dialog offers its content and colorize legend.
    hash: 'map=13/48.432/18.885&layers=X&points=48.4588/18.8931,48.4022/18.8781&transport=hiking&route-colorize-by=elevation&show=embed',
    viewport: { width: 1280, height: 1700 },
    steps: async (page) => {
      // The preview is an embedded map of its own.
      await page
        .frameLocator('.modal-content iframe')
        .locator('.maplibregl-map[data-idle]')
        .waitFor({ state: 'attached', timeout: 30_000 });
    },
    crop: '.modal-content',
  },
  {
    name: 'osm-notes-map',
    // Open notes around Bratislava's old town, from the live OSM API.
    hash: 'map=15/48.1440/17.1080&layers=X~n',
    mobile: true,
    viewport: { width: 820, height: 520 },
    steps: async (page) => {
      await page.waitForFunction(
        () =>
          performance
            .getEntriesByType('resource')
            .some((e) => /\/notes/.test(e.name) && e.responseEnd > 0),
        undefined,
        { timeout: 30_000 },
      );

      await settleMap(page, 'osm-notes-map');
    },
  },
  {
    name: 'osm-notes-panel',
    // On the castle walls' winter closure, with three comments. TODO: once it
    // is closed, pick another open note's id.
    hash: 'map=17/48.1426/17.1044&layers=X~n&panel=osm-note/4162750',
    // The dock is as tall as the window; this fits the comments.
    viewport: { width: 1280, height: 440 },
    steps: async (page) => {
      await page
        .locator('.fm-dock', { hasText: 'mapycz' })
        .waitFor({ timeout: 30_000 });
    },
    crop: '.fm-dock',
  },
  {
    name: 'terrain-model-dialog',
    // A hiking route from Štrbské Pleso up Kriváň, on the landcover.
    hash: 'map=13/49.1420/20.0300&layers=X&points=49.1194/20.0631,49.1627/19.9997&transport=hiking&show=terrain-model',
    // The whole form, preview and filament colours included.
    viewport: { width: 1280, height: 2200 },
    steps: async (page) => {
      await page.locator('.modal-content canvas').waitFor({ timeout: 60_000 });

      // Offered once the route is in.
      await page
        .locator('#chk-plannedRoute:not([disabled])')
        .waitFor({ timeout: 60_000 });

      await page.locator('#chk-plannedRoute').setChecked(true, { force: true });

      // By its label: the hidden input ignores a forced click.
      if (!(await page.locator('#fm-terrain-model-landcover').isChecked())) {
        await page.locator('label[for="fm-terrain-model-landcover"]').click();
      }

      // The landcover loads and is laid out with a spinner in the preview.
      // TODO: a spinner not up yet after this wait passes it; check the shot.
      await page.waitForTimeout(1000);

      await page.waitForFunction(
        () => !document.querySelector('.modal-content .spinner-border'),
        undefined,
        { timeout: 90_000 },
      );

      await page.waitForTimeout(3000);
    },
    crop: '.modal-content',
  },
  {
    name: 'wiki-panel',
    hash: 'map=13/48.7360/19.1460&layers=X~w&panel=wiki/sk:Banská%20Bystrica',
    viewport: { width: 1280, height: 900 },
    steps: async (page) => {
      // The title shows at once; the photos come with the article.
      await page.locator('.fm-dock img').first().waitFor({ timeout: 30_000 });
    },
    crop: '.fm-dock',
  },
];

/** Until MapLibre is idle (every tile in, nothing moving): the map's `data-idle`. */
async function waitForMap(page, label, timeout = 30_000) {
  try {
    await page
      .locator('.maplibregl-map[data-idle]')
      .waitFor({ state: 'attached', timeout });
  } catch {
    console.warn(`${label}: the map did not settle`);
  }
}

/**
 * Where `lat`/`lon` falls in `viewport` showing `hash`'s `map=` north-up, in
 * CSS px: its zoom counts 256 px tiles.
 */
function project(hash, viewport, lat, lon) {
  const [zoom, centerLat, centerLon] = hash
    .match(/map=([^&]+)/)[1]
    .split('/')
    .map(Number);

  const size = 256 * 2 ** zoom;

  const x = (deg) => ((deg + 180) / 360) * size;

  const y = (deg) => {
    const sin = Math.sin((deg * Math.PI) / 180);

    return (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size;
  };

  return {
    x: viewport.width / 2 + x(lon) - x(centerLon),
    y: viewport.height / 2 + y(lat) - y(centerLat),
  };
}

/**
 * `waitForMap` after a step that starts work of its own: the marker of the
 * previous idle stays until that work has begun, so it is given a moment first.
 */
async function settleMap(page, label) {
  await page.waitForTimeout(1500);

  await waitForMap(page, label);
}

/** Until the link's viewshed is computed on the server and drawn. */
async function waitForViewshed(page) {
  const spinner = page.locator('.fm-toolbar .spinner-border');

  // It may be done before it is looked for.
  await spinner.waitFor({ timeout: 10_000 }).catch(() => {});

  await spinner.waitFor({ state: 'detached', timeout: 120_000 });

  await settleMap(page, 'viewshed');
}

async function capture(browser, shot, lang, mobile) {
  const scale = shot.scale ?? 2;

  const viewport = mobile
    ? (shot.mobileViewport ?? PHONE)
    : (shot.viewport ?? { width: 1280, height: 800 });

  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: scale,
    // A touch phone: the app lays itself out for one by these, not by width alone.
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: 'light',
    locale: lang,
    ignoreHTTPSErrors: true,
  });

  // Fetched and handed over: `continue` may not change the protocol.
  await context.route(`${LOCAL_TILES}/**`, async (route) => {
    const response = await route.fetch({
      url: route.request().url().replace(LOCAL_TILES, OUTDOOR_TILES),
    });

    await route.fulfill({ response });
  });

  const page = await context.newPage();

  const problems = [];

  page.on('pageerror', (err) => problems.push(err.message));

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      problems.push(msg.text());
    }
  });

  page.on('response', (res) => {
    if (res.status() >= 400) {
      problems.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.goto(`${BASE}/#${shot.hash}&lang=${lang}`);

  await page.addStyleTag({ content: mobile ? HIDE_CSS + WRAP_CSS : HIDE_CSS });

  // Fails here, not with a picture of the error page, while the server rebuilds.
  try {
    await page
      .locator('.fm-ib-scroller-bottom .fm-toolbar')
      .waitFor({ timeout: 30_000 });
  } catch (err) {
    throw new Error(
      `${shot.name}.${lang}: the app did not start\n${problems.join('\n')}`,
      { cause: err },
    );
  }

  await waitForMap(page, `${shot.name}.${lang}`);

  await shot.steps?.(page, lang, viewport);

  await page.waitForTimeout(1000);

  let clip;

  if (shot.crop) {
    const boxes = [
      ...(
        await Promise.all(
          (await page.locator(shot.crop).all()).map((l) => l.boundingBox()),
        )
      ).filter(Boolean),
      ...(shot.cropAlso?.(viewport) ?? []),
    ];

    if (boxes.length === 0) {
      throw new Error(`${shot.name}: nothing matches ${shot.crop}`);
    }

    const pad = shot.pad ?? 8;

    const x = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad);
    const y = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad);

    const right = Math.min(
      viewport.width,
      Math.max(...boxes.map((b) => b.x + b.width)) + pad,
    );

    const bottom = Math.min(
      viewport.height,
      Math.max(...boxes.map((b) => b.y + b.height)) + pad,
    );

    clip = { x, y, width: right - x, height: bottom - y };
  }

  const base = `${shot.name}.${lang}${mobile ? '.mobile' : ''}`;

  const png = path.join(staging, `${base}.png`);

  await page.screenshot({ path: png, clip });

  await context.close();

  const name = `${base}.webp`;

  execFileSync('cwebp', [
    '-quiet',
    '-q',
    '85',
    png,
    '-o',
    path.join(staging, name),
  ]);

  fs.rmSync(png);

  const size = clip ?? viewport;

  manifest[name] = {
    width: Math.round(size.width),
    height: Math.round(size.height),
  };

  console.log(name);
}

const manifestPath = path.join(OUT, 'manifest.json');

const manifest = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
  : {};

const only = process.argv.slice(2);

// Writing into src/ makes the dev server rebuild, and a page loaded meanwhile
// asks for chunks that aren't there yet; so everything lands at the end.
const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'fm-manual-'));

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium',
});

try {
  for (const shot of shots) {
    if (only.length === 0 || only.includes(shot.name)) {
      for (const lang of LANGS) {
        await capture(browser, shot, lang, false);

        if (shot.mobile) {
          await capture(browser, shot, lang, true);
        }
      }
    }
  }
} finally {
  await browser.close();

  fs.mkdirSync(OUT, { recursive: true });

  for (const file of fs.readdirSync(staging)) {
    fs.copyFileSync(path.join(staging, file), path.join(OUT, file));
  }

  fs.rmSync(staging, { recursive: true });

  fs.writeFileSync(
    manifestPath,
    `${JSON.stringify(
      Object.fromEntries(Object.entries(manifest).toSorted()),
      null,
      2,
    )}\n`,
  );
}
