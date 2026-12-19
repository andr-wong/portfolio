export interface MapSupportEnv {
  readonly token: string | undefined
  readonly reducedMotion: boolean
  readonly webgl: boolean
}

/** The map is an enhancement: any missing prerequisite leaves the plain document. */
export function decideMapSupport(env: MapSupportEnv): 'on' | 'off' {
  if (!env.token || env.reducedMotion || !env.webgl) return 'off'
  return 'on'
}
