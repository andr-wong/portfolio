import AlbumList from '@/components/travel/AlbumList'
import RouteStill from '@/components/travel/RouteStill'
import { albumRoute, travelCounts } from '@/lib/travel/atlas'
import { getTravelData } from '@/lib/travel/load'

export default function TravelPage() {
  const data = getTravelData()
  const counts = travelCounts(data)
  const routes = data.albums.map((album) => albumRoute(album, data)).filter((r) => r.length > 0)
  return (
    <main className="tv-main">
      <h1>Travel</h1>
      <p className="tv-lede">
        {counts.photos} photos from {counts.countries} countries, in {counts.albums} albums.
      </p>
      <RouteStill routes={routes} />
      <AlbumList data={data} />
    </main>
  )
}
