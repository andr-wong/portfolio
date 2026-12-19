import Link from 'next/link'
import type { TravelData } from '@/lib/travel/types'
import { countryName, dateRange } from './format'

export default function AlbumList({ data }: { data: TravelData }) {
  return (
    <ul className="tv-albums">
      {data.albums.map((album) => (
        <li key={album.slug}>
          <Link href={`/travel/${album.slug}`} data-album={album.slug}>
            <span className="tv-play">Play</span>
            <span className="tv-album-title">{album.title}</span>
            <span className="tv-meta">
              {dateRange(album.start, album.end)}
              {album.days !== null ? ` · ${album.days} days` : ''}
            </span>
            <span className="tv-meta">{album.countries.map(countryName).join(', ')}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
