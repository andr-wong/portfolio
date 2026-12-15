import type { Metadata } from 'next'
import TillPage from '@/components/till/TillPage'

export const metadata: Metadata = {
  title: 'Andrew Wong · Software Engineer',
  description:
    "Andrew Wong, software engineer in Adelaide. I find the job someone is still doing by hand, and make it the computer's problem.",
}

export default function HomePage() {
  return <TillPage />
}
