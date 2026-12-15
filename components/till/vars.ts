import type { CSSProperties } from 'react';

// React's CSSProperties has no room for custom properties like --d, which
// this page uses for stagger delays and card rotation.
export function vars(style: Record<string, string>): CSSProperties {
  return style as CSSProperties;
}
