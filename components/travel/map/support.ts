export interface MapSupportEnv {
  readonly token: string | undefined
  readonly reducedMotion: boolean
  readonly webgl: boolean
}

/** Why the map stays off in this environment, or null when it can try. */
export function mapOffReason(env: MapSupportEnv): string | null {
  if (!env.token) return 'no token (NEXT_PUBLIC_MAPBOX_TOKEN is not set)'
  if (env.reducedMotion) return 'reduced motion is on'
  if (!env.webgl) return 'no WebGL'
  return null
}

/** The map is an enhancement: any missing prerequisite leaves the plain document. */
export function decideMapSupport(env: MapSupportEnv): 'on' | 'off' {
  return mapOffReason(env) === null ? 'on' : 'off'
}
