import type { Metadata } from 'next'
import AlbumList from '@/components/travel/AlbumList'
import GlobeStage from '@/components/travel/GlobeStage'
import RouteStill from '@/components/travel/RouteStill'
import { albumRoute, travelCounts } from '@/lib/travel/atlas'
import { getTravelData } from '@/lib/travel/load'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://andrwong.com'

export const metadata: Metadata = {
  title: 'Travel · Andrew Wong',
  alternates: { canonical: `${SITE_URL}/travel` },
}

export default function TravelPage() {
  const data = getTravelData()
  const counts = travelCounts(data)
  const routes = data.albums.map((album) => albumRoute(album, data)).filter((r) => r.length > 0)
  return (
    <GlobeStage data={data}>
      <main className="tv-main">
        <h1>Travel</h1>
        <p className="tv-lede">
          {counts.photos} photos from {counts.countries} countries, in {counts.albums} albums.
        </p>
        <RouteStill routes={routes} />
        <AlbumList data={data} />
      </main>
    </GlobeStage>
  )
}
