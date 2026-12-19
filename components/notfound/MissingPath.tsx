'use client';

import { usePathname } from 'next/navigation';

const MAX = 22;

// The address that wasn't found, shortened to fit one receipt line.
export default function MissingPath() {
  const path = usePathname() ?? '/';
  return <>{path.length > MAX ? `${path.slice(0, MAX - 1)}…` : path}</>;
}
