import { addProtocol } from 'maplibre-gl';
import { GLYPH_PROTOCOL, glyphSourceUrl } from './glyphs.js';

addProtocol(GLYPH_PROTOCOL, async (params, abort) => {
  const url = glyphSourceUrl(params.url);

  const res = await fetch(url, { signal: abort.signal });

  if (!res.ok) {
    throw new Error(`glyphs ${url}: HTTP ${res.status}`);
  }

  return { data: await res.arrayBuffer() };
});
