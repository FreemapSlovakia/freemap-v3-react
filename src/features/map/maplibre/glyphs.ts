/**
 * A style has one glyphs URL, but each vector map names fonts its own server
 * has. Its fonts are written `fm<i>-<font>`, `i` a server's index in `templates`
 * (a valid CSS family: MapLibre draws CJK and complex scripts with it unquoted);
 * unprefixed ones (the overlays' labels) go to `LABEL_GLYPHS`. The URL stays the
 * same, as MapLibre reloads every label when it changes.
 */
export const GLYPH_PROTOCOL = 'fmglyphs';

export const GLYPHS_URL = `${GLYPH_PROTOCOL}://{fontstack}/{range}`;

/** Serves the overlays' `Noto Sans Regular`/`Bold` without a key. */
export const LABEL_GLYPHS =
  'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

// MapLibre's font when a symbol layer names none.
const DEFAULT_FONT = ['Open Sans Regular', 'Arial Unicode MS Regular'];

const PREFIX = /^fm(\d+)-/;

// Only appended to: an index in a drawn layer's fonts must keep its server.
const templates: string[] = [];

/** The index fonts from this glyphs template are prefixed with. */
export function glyphsIndex(template: string): number {
  const known = templates.indexOf(template);

  return known === -1 ? templates.push(template) - 1 : known;
}

const isFontList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** A layer's `text-font` (a list or an expression) routed to template `i`. */
export function prefixFonts(textFont: unknown, i: number): unknown {
  const prefix = (fonts: string[]) => fonts.map((font) => `fm${i}-${font}`);

  function walk(value: unknown): unknown {
    if (!Array.isArray(value)) {
      return value;
    }

    if (value[0] === 'literal' && isFontList(value[1])) {
      return ['literal', prefix(value[1])];
    }

    return value.map(walk);
  }

  if (textFont === undefined) {
    return prefix(DEFAULT_FONT);
  }

  // A legacy zoom function: `{ stops: [[zoom, fonts], …] }`.
  if (
    typeof textFont === 'object' &&
    textFont !== null &&
    'stops' in textFont &&
    Array.isArray(textFont.stops)
  ) {
    return {
      ...textFont,
      stops: textFont.stops.map((stop: unknown) =>
        Array.isArray(stop) && isFontList(stop[1])
          ? [stop[0], prefix(stop[1])]
          : stop,
      ),
    };
  }

  return isFontList(textFont) ? prefix(textFont) : walk(textFont);
}

/** A `text-field` whose `format` sections' own `text-font`s go to template `i`. */
export function prefixFormatFonts(textField: unknown, i: number): unknown {
  if (Array.isArray(textField)) {
    return textField.map((item) => prefixFormatFonts(item, i));
  }

  if (
    typeof textField === 'object' &&
    textField !== null &&
    'text-font' in textField
  ) {
    return {
      ...textField,
      'text-font': prefixFonts(textField['text-font'], i),
    };
  }

  return textField;
}

/** The real URL of a glyph request made to `GLYPH_PROTOCOL`. */
export function glyphSourceUrl(url: string): string {
  const m = /^[a-z]+:\/\/(.*)\/(\d+-\d+)$/.exec(url);

  if (!m) {
    throw new Error(`glyphs ${url}: malformed`);
  }

  const fonts = decodeURIComponent(m[1]).split(',');

  const index = PREFIX.exec(fonts[0])?.[1];

  const template =
    (index === undefined ? undefined : templates[Number(index)]) ??
    LABEL_GLYPHS;

  return template
    .replaceAll(
      '{fontstack}',
      fonts
        .map((font) => encodeURIComponent(font.replace(PREFIX, '')))
        .join(','),
    )
    .replaceAll('{range}', m[2]);
}
