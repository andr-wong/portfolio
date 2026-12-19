import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Gallery from '@/components/travel/Gallery'
import StoryDocument from '@/components/travel/StoryDocument'
import StoryStage from '@/components/travel/StoryStage'
import { getAlbum, getAlbumSlugs, getTravelData } from '@/lib/travel/load'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://andrwong.com'

export const dynamicParams = false

type Props = { params: Promise<{ album: string }> }

export function generateStaticParams() {
  return getAlbumSlugs().map((album) => ({ album }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { album: slug } = await params
  const album = getAlbum(slug)
  if (!album) return {}
  return { title: `${album.title} · Travel`, alternates: { canonical: `${SITE_URL}/travel/${slug}` } }
}

export default async function AlbumPage({ params }: Props) {
  const { album: slug } = await params
  const album = getAlbum(slug)
  if (!album) notFound()
  const data = getTravelData()
  const next = data.albums.find((a) => a.order > album.order) ?? data.albums[0]
  return (
    <main className="tv-main">
      <StoryStage album={album} data={data}>
        <StoryDocument album={album} data={data} />
      </StoryStage>
      <Gallery album={album} data={data} />
      <nav className="tv-next" aria-label="More travel">
        {next.slug !== album.slug && <Link href={`/travel/${next.slug}`}>Next: {next.title} →</Link>}
        <Link href="/travel">All albums</Link>
      </nav>
    </main>
  )
}
