import type { Metadata } from 'next'
import NotFoundPage from '@/components/notfound/NotFoundPage'

export const metadata: Metadata = {
  title: 'Not found · Andrew Wong',
  description: 'This page does not exist.',
}

export default function NotFound() {
  return <NotFoundPage />
}
