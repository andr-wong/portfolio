import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  SourceSpecification,
  StyleSpecification,
} from './mapboxPort'

/** The site's ink, the darker and lighter ink tones the map needs, paper and the accent. */
const INK = '#121110'
const INK_DEEP = '#0a0908'
const INK_LAND = '#1d1b19'
const PAPER = '#f2eee4'
export const ACCENT = '#ff6a3d'

export const MAP_PALETTE: readonly string[] = [INK, INK_DEEP, INK_LAND, PAPER, ACCENT]

export const SOURCE = {
  streets: 'streets',
  countries: 'countries',
  dem: 'dem',
  routes: 'travel-routes',
  dots: 'travel-dots',
} as const

export const LAYER = {
  countries: 'travel-countries',
  routes: 'travel-routes',
  dots: 'travel-dots',
  pulse: 'travel-dot-pulse',
} as const

/** A Mapbox-hosted monospace face (Mapbox fonts API names). */
const LABEL_FONT = ['Roboto Mono Regular']

/**
 * Mapbox's recommended filter for the country boundaries tileset and the
 * Streets admin and place layers: one undisputed boundary per country, as
 * seen from the "all" plus US worldview.
 */
const WORLDVIEW: ExpressionSpecification = [
  'any',
  ['==', 'all', ['get', 'worldview']],
  ['in', 'US', ['get', 'worldview']],
]
const UNDISPUTED: ExpressionSpecification = ['==', ['get', 'disputed'], 'false']

/** Shows the share `progress` (0..1) of every route: hides the rest. */
export function routeTrim(progress: number): [number, number] {
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0
  return [p, 1]
}

/** Lit countries, ISO 3166-1 alpha-2. */
export function litCountryFilter(countries: readonly string[]): FilterSpecification {
  return ['all', UNDISPUTED, WORLDVIEW, ['in', ['get', 'iso_3166_1'], ['literal', [...countries]]]]
}

export function activeDotFilter(id: string | null): FilterSpecification {
  return id === null ? ['boolean', false] : ['==', ['get', 'id'], id]
}

const EMPTY_COLLECTION = { type: 'FeatureCollection', features: [] } as const

function sources(): Record<string, SourceSpecification> {
  return {
    [SOURCE.streets]: { type: 'vector', url: 'mapbox://mapbox.mapbox-streets-v8' },
    [SOURCE.countries]: { type: 'vector', url: 'mapbox://mapbox.country-boundaries-v1' },
    [SOURCE.dem]: { type: 'raster-dem', url: 'mapbox://mapbox.mapbox-terrain-dem-v1', tileSize: 512, maxzoom: 14 },
    [SOURCE.routes]: { type: 'geojson', data: { ...EMPTY_COLLECTION, features: [] }, lineMetrics: true },
    [SOURCE.dots]: { type: 'geojson', data: { ...EMPTY_COLLECTION, features: [] } },
  }
}

function baseLayers(): LayerSpecification[] {
  return [
    { id: 'land', type: 'background', paint: { 'background-color': INK_LAND } },
    {
      id: 'water',
      type: 'fill',
      source: SOURCE.streets,
      'source-layer': 'water',
      paint: { 'fill-color': INK },
    },
    {
      id: 'coastline',
      type: 'line',
      source: SOURCE.streets,
      'source-layer': 'water',
      paint: {
        'line-color': PAPER,
        'line-opacity': 0.35,
        'line-width': ['interpolate', ['linear'], ['zoom'], 0, 0.4, 8, 0.9],
      },
    },
    {
      id: LAYER.countries,
      type: 'fill',
      source: SOURCE.countries,
      'source-layer': 'country_boundaries',
      filter: litCountryFilter([]),
      paint: { 'fill-color': ACCENT, 'fill-opacity': 0.16 },
    },
    {
      id: 'country-borders',
      type: 'line',
      source: SOURCE.streets,
      'source-layer': 'admin',
      filter: ['all', ['==', ['get', 'admin_level'], 0], ['==', ['get', 'maritime'], 'false'], UNDISPUTED, WORLDVIEW],
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': PAPER,
        'line-opacity': 0.4,
        'line-width': ['interpolate', ['linear'], ['zoom'], 0, 0.4, 8, 1],
      },
    },
  ]
}

const LABEL_PAINT = {
  'text-color': PAPER,
  'text-halo-color': INK,
  'text-halo-width': 1,
} as const

function labelLayers(): LayerSpecification[] {
  const name: ExpressionSpecification = ['coalesce', ['get', 'name_en'], ['get', 'name']]
  return [
    {
      id: 'country-labels',
      type: 'symbol',
      source: SOURCE.streets,
      'source-layer': 'place_label',
      maxzoom: 7,
      filter: ['all', ['==', ['get', 'class'], 'country'], ['<=', ['get', 'symbolrank'], 4], WORLDVIEW],
      layout: {
        'text-field': name,
        'text-font': [...LABEL_FONT],
        'text-size': ['interpolate', ['linear'], ['zoom'], 1, 9, 6, 12],
        'text-transform': 'uppercase',
        'text-letter-spacing': 0.12,
        'text-max-width': 8,
      },
      paint: { ...LABEL_PAINT, 'text-opacity': 0.5 },
    },
    {
      id: 'city-labels',
      type: 'symbol',
      source: SOURCE.streets,
      'source-layer': 'place_label',
      minzoom: 6,
      filter: ['all', ['==', ['get', 'type'], 'city'], ['<=', ['get', 'filterrank'], 1], WORLDVIEW],
      layout: {
        'text-field': name,
        'text-font': [...LABEL_FONT],
        'text-size': ['interpolate', ['linear'], ['zoom'], 6, 10, 12, 13],
        'text-max-width': 8,
      },
      paint: { ...LABEL_PAINT, 'text-opacity': 0.6 },
    },
  ]
}

function travelLayers(): LayerSpecification[] {
  return [
    {
      id: LAYER.routes,
      type: 'line',
      source: SOURCE.routes,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ACCENT, 'line-width': 2, 'line-trim-offset': routeTrim(0) },
    },
    {
      id: LAYER.pulse,
      type: 'circle',
      source: SOURCE.dots,
      filter: activeDotFilter(null),
      paint: { 'circle-color': ACCENT, 'circle-radius': 5, 'circle-opacity': 0, 'circle-pitch-alignment': 'map' },
    },
    {
      id: LAYER.dots,
      type: 'circle',
      source: SOURCE.dots,
      paint: {
        'circle-color': ACCENT,
        'circle-radius': 4,
        'circle-stroke-color': INK,
        'circle-stroke-width': 1.5,
        'circle-pitch-alignment': 'map',
      },
    },
  ]
}

/** The travel map's style: a dark globe in the site's ink, paper and accent. */
export function travelStyle(): StyleSpecification {
  return {
    version: 8,
    name: 'travel',
    projection: { name: 'globe' },
    glyphs: 'mapbox://fonts/mapbox/{fontstack}/{range}.pbf',
    sources: sources(),
    terrain: { source: SOURCE.dem, exaggeration: 1.2 },
    fog: {
      color: INK,
      'high-color': INK_LAND,
      'space-color': INK_DEEP,
      'horizon-blend': 0.04,
      'star-intensity': 0,
      range: [1, 10],
    },
    layers: [...baseLayers(), ...labelLayers(), ...travelLayers()],
  }
}
