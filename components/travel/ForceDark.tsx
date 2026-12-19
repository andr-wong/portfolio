'use client'

import { useEffect } from 'react'

const DARK = '#121110'

/** Renders nothing: sets the browser theme colour to ink while a travel page is open. */
export default function ForceDark() {
  useEffect(() => {
    const theme = document.querySelector('meta[name="theme-color"]')
    const before = theme?.getAttribute('content')
    theme?.setAttribute('content', DARK)
    return () => {
      if (before) theme?.setAttribute('content', before)
    }
  }, [])
  return null
}
