import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const refundsQuery = vi.fn();
const floatQuery = vi.fn();
const markPaid = vi.fn();
const canDo = vi.fn();
const show = vi.fn();

vi.mock('@/redux/services/payments/payments.api-slice', () => ({
  useGetHeldRefundsQuery: (...a: unknown[]) => refundsQuery(...a),
  useGetFloatCheckQuery: (...a: unknown[]) => floatQuery(...a),
  useMarkRefundPaidMutation: () => [markPaid],
}));
vi.mock('@/lib/hooks/use-console-access', () => ({
  useConsoleAccess: () => ({ can: canDo }),
}));
vi.mock('@ebay/nice-modal-react', () => ({
  default: { show: (...a: unknown[]) => show(...a), create: (c: unknown) => c },
  useModal: () => ({}),
}));

import { PaymentsTemplate } from '../templates/payments-template';

const refund = {
  _id: 'r1',
  reference: 'REF-1',
  amount: 12_500,
  status: 'pending',
  createdAt: '2026-12-15T10:00:00.000Z',
  initiator: {
    first_name: 'Ada',
    last_name: 'Obi',
    email: 'ada@example.com',
    phone_number: '08012345678',
  },
  metadata: {
    order_reference: 'QZ-9',
    reason: 'Order cancelled',
    card_refund_failed: 'card closed',
  },
};

const float = {
  checked_at: '2026-12-17T10:00:00.000Z',
  flutterwave: 250_000,
  paystack: 40_000,
  refunds_to_transfer: 12_500,
  minimum: 100_000,
  low: ['paystack'],
};

beforeEach(() => {
  refundsQuery.mockReset();
  floatQuery.mockReset();
  show.mockReset();
  canDo.mockReset();
  floatQuery.mockReturnValue({
    data: { data: float },
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  });
  refundsQuery.mockReturnValue({
    data: [refund],
    isLoading: false,
    isError: false,
  });
});

describe('PaymentsTemplate', () => {
  it('lists the held refund with who to pay and why the card failed', () => {
    canDo.mockReturnValue(true);
    render(<PaymentsTemplate />);
    expect(refundsQuery).toHaveBeenCalledWith('pending');
    expect(screen.getByText('Ada Obi')).toBeInTheDocument();
    expect(screen.getByText(/08012345678/)).toBeInTheDocument();
    expect(screen.getByText(/Order QZ-9/)).toBeInTheDocument();
    expect(screen.getByText('Card refund: card closed')).toBeInTheDocument();
  });

  it('shows the balances and warns about the low one', () => {
    canDo.mockReturnValue(true);
    render(<PaymentsTemplate />);
    expect(screen.getByText('₦250,000')).toBeInTheDocument();
    expect(screen.getByText('₦40,000')).toBeInTheDocument();
    expect(screen.getByRole('status').textContent).toContain('Paystack is low');
  });

  it('Mark paid asks for the account or transfer reference first', () => {
    canDo.mockReturnValue(true);
    render(<PaymentsTemplate />);
    fireEvent.click(screen.getByRole('button', { name: 'Mark paid' }));
    expect(show).toHaveBeenCalledTimes(1);
    const props = show.mock.calls[0][1];
    expect(props.reason.required).toBe(true);
    expect(props.title).toContain('Ada Obi');
  });

  it('sends the note with the reference', async () => {
    canDo.mockReturnValue(true);
    markPaid.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    render(<PaymentsTemplate />);
    fireEvent.click(screen.getByRole('button', { name: 'Mark paid' }));
    await show.mock.calls[0][1].onConfirm('GTBank 0123456789');
    expect(markPaid).toHaveBeenCalledWith({
      reference: 'REF-1',
      note: 'GTBank 0123456789',
    });
  });

  it('staff who can only view see no Mark paid button', () => {
    canDo.mockReturnValue(false);
    render(<PaymentsTemplate />);
    expect(screen.queryByRole('button', { name: 'Mark paid' })).toBeNull();
    expect(canDo).toHaveBeenCalledWith('payments', 'edit');
  });

  it('the Paid tab shows who paid it and the note', () => {
    canDo.mockReturnValue(true);
    refundsQuery.mockImplementation((status: string) => ({
      data:
        status === 'paid'
          ? [
              {
                ...refund,
                status: 'success',
                metadata: {
                  ...refund.metadata,
                  paid_by_transfer: {
                    at: '2026-12-16T10:00:00.000Z',
                    by_name: 'Kemi',
                    note: 'transfer ref 0045',
                  },
                },
              },
            ]
          : [refund],
      isLoading: false,
      isError: false,
    }));
    render(<PaymentsTemplate />);
    fireEvent.click(screen.getByText('Paid'));
    expect(screen.getByText(/by Kemi · transfer ref 0045/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark paid' })).toBeNull();
  });
});
