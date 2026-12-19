import { unwrapRoute } from '@/lib/travel/geo'
import type { LngLat } from '@/lib/travel/types'

const W = 400
const H = 200
const PAD = 14

/** Small static picture of one or more routes, each drawn the short way across the 180° meridian. Decorative, so hidden from assistive tech. */
export default function RouteStill({ routes: given }: { routes: readonly (readonly LngLat[])[] }) {
  const routes = given.map(unwrapRoute)
  const points = routes.flat()
  if (points.length === 0) return null
  const lngs = points.map((p) => p[0])
  const lats = points.map((p) => p[1])
  const minLng = Math.min(...lngs)
  const minLat = Math.min(...lats)
  // One scale for both axes so the shape is not stretched; guard a zero-size box.
  const spanLng = Math.max(Math.max(...lngs) - minLng, 1)
  const spanLat = Math.max(Math.max(...lats) - minLat, 1)
  const scale = Math.min((W - 2 * PAD) / spanLng, (H - 2 * PAD) / spanLat)
  const offX = (W - spanLng * scale) / 2
  const offY = (H - spanLat * scale) / 2
  const project = ([lng, lat]: LngLat): readonly [number, number] => [
    offX + (lng - minLng) * scale,
    H - offY - (lat - minLat) * scale,
  ]
  return (
    <svg className="tv-still" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      {routes.map((route, i) => (
        <polyline
          key={i}
          points={route.map((p) => project(p).map((n) => n.toFixed(1)).join(',')).join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      {routes.flatMap((route, i) =>
        route.map((p, j) => {
          const [x, y] = project(p)
          return <circle key={`${i}-${j}`} cx={x.toFixed(1)} cy={y.toFixed(1)} r="2.5" fill="currentColor" />
        }),
      )}
    </svg>
  )
}
