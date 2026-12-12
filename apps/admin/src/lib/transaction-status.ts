/**
 * A transaction's status as the console shows it. The backend sends
 * display_status (transaction-visibility.ts) beside the raw status, so the
 * team can tell a card payment still going through from one that was
 * abandoned (the customer closed the card page), and a withdrawal on its
 * way from one that is stuck.
 */

export type StatusVariant =
  | 'success'
  | 'warning'
  | 'error'
  | 'blue'
  | 'secondary';

const BY_STATUS: Record<string, { label: string; variant: StatusVariant }> = {
  processing: { label: 'Processing', variant: 'warning' },
  not_completed: { label: 'Not completed', variant: 'secondary' },
  on_the_way: { label: 'On its way', variant: 'blue' },
  payout_delayed: { label: 'Payout delayed', variant: 'error' },
  success: { label: 'Successful', variant: 'success' },
  successful: { label: 'Successful', variant: 'success' },
  completed: { label: 'Successful', variant: 'success' },
  failed: { label: 'Failed', variant: 'error' },
  declined: { label: 'Failed', variant: 'error' },
  reversed: { label: 'Reversed', variant: 'blue' },
  pending: { label: 'Pending', variant: 'warning' },
};

export function transactionStatus(tx: {
  status?: string | null;
  display_status?: string | null;
}): { label: string; variant: StatusVariant } {
  const raw = String(
    tx?.display_status || tx?.status || 'pending'
  ).toLowerCase();
  return (
    BY_STATUS[raw] ?? {
      label: raw.charAt(0).toUpperCase() + raw.slice(1).replace(/_/g, ' '),
      variant: 'warning',
    }
  );
}
