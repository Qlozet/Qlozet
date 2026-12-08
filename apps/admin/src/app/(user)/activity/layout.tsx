import type { Metadata } from 'next';

import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Activity',
  description: 'Every change staff made in the console, who made it and when.',
  path: '/activity',
});

export default function ActivitySegmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
