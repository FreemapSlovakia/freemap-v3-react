import { setEmbedPick } from '@app/store/actions.js';
import type { MyStore, RootState } from '@app/store/store.js';
import { defineTool, type WebMcpTool } from '@features/webMcp/tool.js';
import z from 'zod';
import { answerEmbedPick, awaitEmbedPick } from './embedPick.js';

/** Bumped on a change a host page written for the old one would misread. */
const VERSION = 1;

/**
 * Agent tools an embed leaves out: dialogs and tools, which an embed never
 * opens, and the bulk-data tools, which would make a hidden embed a free proxy
 * to the terrain and object services.
 */
export const EXCLUDED = new Set([
  'open-dialog',
  'open-tool',
  'close-tool',
  'open-drawing-tool',
  'sample-elevation-grid',
  'find-objects-in-area',
]);

const VIEW_DEBOUNCE_MS = 300;

const pickLocation = defineTool({
  name: 'pick-location',
  description:
    'Asks the visitor for a location: a click on the map, or a place found by the search the prompt offers. Answers with it, or with null when the visitor cancels.',
  input: z.object({
    prompt: z
      .string()
      .max(200)
      .optional()
      .describe('What the visitor is asked; a generic prompt when unset.'),
  }),
  execute({ prompt }, { store }) {
    const answer = awaitEmbedPick();

    store.dispatch(setEmbedPick({ prompt: prompt ?? null }));

    return answer;
  },
});

function post(event: string, data: unknown) {
  // Events carry what the visitor sees on a public map, so any parent may read them.
  window.parent.postMessage({ freemap: { v: VERSION, event, data } }, '*');
}

const viewChanged = (a: RootState['map'], b: RootState['map']) =>
  a.lat !== b.lat ||
  a.lon !== b.lon ||
  a.zoom !== b.zoom ||
  a.bearing !== b.bearing ||
  a.pitch !== b.pitch;

/** As `get-map-view` names them. */
const viewOf = ({ map }: RootState) => ({
  center: { lat: map.lat, lon: map.lon },
  zoom: map.zoom,
  bearing: map.bearing,
  pitch: map.pitch,
});

/**
 * Lets the embedding page drive the map: `{ freemap: { v, id, call, args } }`
 * runs a command — the agent tools and `pick-location` — and is answered with
 * `{ freemap: { v, id, result } }` or `{ …, error }`. Events go out as
 * `{ freemap: { v, event, data } }`; `ready` lists the commands.
 */
export async function attachEmbedApi(store: MyStore): Promise<void> {
  const [{ webMcpTools }, { routeSummary }] = await Promise.all([
    import(/* webpackChunkName: "webMcp" */ '@features/webMcp/tools/index.js'),
    import(
      /* webpackChunkName: "webMcp" */ '@features/webMcp/tools/routeTools.js'
    ),
  ]);

  const commands = new Map<string, WebMcpTool>(
    [
      ...webMcpTools.filter((tool) => !EXCLUDED.has(tool.name)),
      pickLocation,
    ].map((tool) => [tool.name, tool]),
  );

  commands.set(
    'list-commands',
    defineTool({
      name: 'list-commands',
      description:
        'Lists the commands with their descriptions and the JSON Schema of their arguments.',
      input: z.object({}),
      execute: () =>
        [...commands.values()].map(({ name, description, inputSchema }) => ({
          name,
          description,
          inputSchema,
        })),
    }),
  );

  window.addEventListener('message', async ({ data, source, origin }) => {
    const message: unknown = data?.freemap;

    if (
      source !== window.parent ||
      typeof message !== 'object' ||
      message === null ||
      !('call' in message) ||
      typeof message.call !== 'string'
    ) {
      return;
    }

    const id = 'id' in message ? message.id : undefined;

    // A file: page posts from the origin "null", which can't be targeted.
    const reply = (body: object) =>
      window.parent.postMessage(
        { freemap: { v: VERSION, id, ...body } },
        origin === 'null' ? '*' : origin,
      );

    const command = commands.get(message.call);

    if (!command) {
      reply({ error: `Unknown command: ${message.call}` });

      return;
    }

    try {
      const result = await command.run('args' in message ? message.args : {}, {
        store,
      });

      reply({ result: result ?? null });
    } catch (err) {
      reply({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  let prev = store.getState();

  let viewTimer: number | undefined;

  store.subscribe(() => {
    const state = store.getState();

    // Escape or the prompt's cancel ends the picking without an answer.
    if (state.main.embedPick === null && prev.main.embedPick !== null) {
      answerEmbedPick(null);
    }

    if (viewChanged(state.map, prev.map)) {
      window.clearTimeout(viewTimer);

      viewTimer = window.setTimeout(() => {
        post('viewChanged', viewOf(store.getState()));
      }, VIEW_DEBOUNCE_MS);
    }

    if (state.main.selection !== prev.main.selection) {
      post('selected', state.main.selection);
    }

    // The codes as `get-map-view` and `set-map-layers` name them.
    if (state.map.layers !== prev.map.layers) {
      post('layersChanged', { layers: state.map.layers });
    }

    const { routePlanner } = state;

    // A new route, or the visitor switching to one of its alternatives.
    if (
      routePlanner.resultKey !== null &&
      (routePlanner.resultKey !== prev.routePlanner.resultKey ||
        routePlanner.activeAlternativeIndex !==
          prev.routePlanner.activeAlternativeIndex)
    ) {
      post('routeComputed', routeSummary(routePlanner));
    }

    prev = state;
  });

  post('ready', { commands: [...commands.keys()] });
}
