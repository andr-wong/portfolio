import { albumRoute } from '@/lib/travel/atlas'
import type { StoryState } from '@/lib/travel/timeline'
import type { Album, Stop, TravelData } from '@/lib/travel/types'
import type { MapView } from './map/MapPort'

type AlbumLayers = Pick<MapView, 'countries' | 'routes' | 'dots'>

/** Per data set, per album: the parts of the view that never change during a story. */
const layerCache = new WeakMap<TravelData, WeakMap<Album, AlbumLayers>>()

function albumLayers(album: Album, data: TravelData): AlbumLayers {
  const byAlbum = layerCache.get(data) ?? new WeakMap<Album, AlbumLayers>()
  layerCache.set(data, byAlbum)
  const cached = byAlbum.get(album)
  if (cached) return cached
  const route = albumRoute(album, data)
  const layers: AlbumLayers = {
    countries: [...album.countries],
    routes: route.length > 0 ? [route] : [],
    dots: album.stopIds
      .map((id) => data.stops.find((s) => s.id === id))
      .filter((s): s is Stop => s !== undefined)
      .map((s) => ({ id: s.id, coord: s.center })),
  }
  byAlbum.set(album, layers)
  return layers
}

/**
 * The album's countries, its route drawn to the state's progress, one dot per stop, and the
 * current stop pulsing until its photo fills the screen: nothing moves under a full photo.
 * Only the progress and the active dot are new each call.
 */
export function storyMapView(album: Album, data: TravelData, state: StoryState): MapView {
  return {
    ...albumLayers(album, data),
    routeProgress: state.routeProgress,
    activeDotId: state.open < 1 ? state.stopId : null,
  }
}
