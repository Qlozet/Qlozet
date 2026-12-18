import type { Metadata } from 'next';

import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Payments',
  description:
    'Refunds waiting for a bank transfer and the balances that pay card refunds.',
  path: '/payments',
});

export default function PaymentsSegmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
