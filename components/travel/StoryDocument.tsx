import { albumRoute, heroPhotos } from '@/lib/travel/atlas'
import type { Album, Stop, TravelData } from '@/lib/travel/types'
import { countryName, dateRange, monthYear } from './format'
import PhotoFigure from './PhotoFigure'
import RouteStill from './RouteStill'

function StopSection({ stop, data, first }: { stop: Stop; data: TravelData; first: boolean }) {
  const heroes = heroPhotos(stop, data)
  return (
    <section id={`stop-${stop.id}`} aria-labelledby={`stop-${stop.id}-h`} className="tv-stop">
      <h2 id={`stop-${stop.id}-h`}>
        {stop.name} · {monthYear(stop.start)}
      </h2>
      <p className="tv-meta">{countryName(stop.country)}</p>
      {heroes.map((photo, i) => (
        <PhotoFigure key={photo.id} photo={photo} priority={first && i === 0} />
      ))}
      <button type="button" className="tv-seeall" data-gallery={stop.id}>
        See all {stop.photoIds.length} from {stop.name}
      </button>
    </section>
  )
}

export default function StoryDocument({ album, data }: { album: Album; data: TravelData }) {
  const stops = album.stopIds
    .map((id) => data.stops.find((s) => s.id === id))
    .filter((s): s is Stop => s !== undefined)
  const route = albumRoute(album, data)
  return (
    <article className="tv-story">
      <header>
        <h1>{album.title}</h1>
        <p className="tv-meta">
          {dateRange(album.start, album.end)}
          {album.days !== null ? ` · ${album.days} days` : ''}
        </p>
        <RouteStill routes={route.length > 0 ? [route] : []} />
      </header>
      {stops.map((stop, i) => (
        <StopSection key={stop.id} stop={stop} data={data} first={i === 0} />
      ))}
    </article>
  )
}
