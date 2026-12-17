/**
 * The languages OpenStreetMap vector tiles carry names in, offered for the
 * maps' labels; the union of OpenMapTiles' and Shortbread's.
 */
export const LABEL_LANGUAGES =
  'af am ar az be bg bn br bs ca co cs cy da de el en eo es et eu fa fi fr fy ga gd gl he hi hr hu hy id is it ja ka kk kn ko ku la lb lt lv mk ml mr ms mt my ne nl no oc pa pl pnb pt rm ro ru sk sl sq sr sr-Latn sv sw ta te th tr uk ur uz vi zh-Hans zh-Hant'.split(
    ' ',
  );

/** Other codes a language's names are found under, after its own. */
const ALIASES: Record<string, string[]> = {
  no: ['nb'],
  'zh-Hans': ['zh'],
  'zh-Hant': ['zh'],
};

export const labelLanguageCodes = (language: string): string[] => [
  language,
  ...(ALIASES[language] ?? []),
];

type Range = [from: string, to: string];

const HAN: Range = ['\u4e00', '\ua000'];

// Where a name's first letter is of the script, `to` excluded.
const SCRIPT_RANGES: Record<string, Range[]> = {
  Arab: [['\u0600', '\u0780']],
  Armn: [['\u0530', '\u0590']],
  Beng: [['\u0980', '\u0a00']],
  Cyrl: [['\u0400', '\u0530']],
  Deva: [['\u0900', '\u0980']],
  Ethi: [['\u1200', '\u13a0']],
  Geor: [['\u10a0', '\u1100']],
  Grek: [
    ['\u0370', '\u0400'],
    ['\u1f00', '\u2000'],
  ],
  Guru: [['\u0a00', '\u0a80']],
  Hans: [HAN],
  Hant: [HAN],
  Hebr: [['\u0590', '\u0600']],
  Jpan: [['\u3040', '\u3100'], HAN],
  Knda: [['\u0c80', '\u0d00']],
  Kore: [['\uac00', '\ud7b0']],
  Mlym: [['\u0d00', '\u0d80']],
  Mymr: [['\u1000', '\u10a0']],
  Taml: [['\u0b80', '\u0c00']],
  Telu: [['\u0c00', '\u0c80']],
  Thai: [['\u0e00', '\u0e80']],
};

/** The letters of the language's own script; none for Latin or an unknown one. */
export function scriptRanges(language: string): Range[] {
  try {
    const { script } = new Intl.Locale(language).maximize();

    return SCRIPT_RANGES[script ?? ''] ?? [];
  } catch {
    return [];
  }
}
