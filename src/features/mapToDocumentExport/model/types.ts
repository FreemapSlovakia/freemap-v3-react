import z from 'zod';

// Server-rendered layers added on top of the base map (or drawn alone without
// it). The vector feature sources (drawing, route, objects, …) are selected
// separately via the shared `Exportable` vocabulary.
export const EXTRA_LAYERS = [
  'contours',
  'shading',
  'hikingTrails',
  'bicycleTrails',
  'skiTrails',
  'horseTrails',
  'sacScale',
  'mtbScale',
  'smoothness',
  'waymarking',
] as const;

export const ExtraLayerSchema = z.enum(EXTRA_LAYERS);

export type ExtraLayer = z.infer<typeof ExtraLayerSchema>;

// What the outdoor map itself shows; the rest is opt-in.
export const DEFAULT_EXTRA_LAYERS: readonly ExtraLayer[] = [
  'contours',
  'shading',
  'hikingTrails',
  'bicycleTrails',
  'skiTrails',
  'horseTrails',
];

// Parts of the base map with a switch of their own; `baseMap` is the rest.
export const BASE_LAYERS = ['groundCover', 'buildings'] as const;

export type BaseLayer = (typeof BASE_LAYERS)[number];

/** The `background` choosing the outdoor map's own ground cover. */
export const GROUND_COVER_BACKGROUND = ':groundCover';

export const FormatSchema = z.enum(['jpeg', 'png', 'webp', 'pdf', 'svg']);

export type Format = z.infer<typeof FormatSchema>;

// Anything short of the whole map is partly transparent, which these can't carry.
export const OPAQUE_FORMATS: readonly Format[] = ['jpeg', 'pdf'];

export const CustomLayerOrderSchema = z.enum(['topmost', 'natural']);

export type CustomLayerOrder = 'topmost' | 'natural';
