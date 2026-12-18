import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const statementQuery = vi.fn();

vi.mock('@/redux/services/vendor-details/vendor-details.api-slice', () => ({
  useGetVendorStatementQuery: (...args: unknown[]) => statementQuery(...args),
}));

import {
  VendorStatementSection,
  lineDetail,
} from '../organisms/vendor-statement-section';

const statement = (patch: Record<string, unknown> = {}) => ({
  period: { from: '2026-11-17', to: '2026-12-17' },
  settlement_mode: 'split',
  totals: {
    sales: 100_000,
    commission: 10_000,
    earned: 90_000,
    paid_at_sale: 80_000,
    taken_back: 0,
    paid_to_bank: 5_000,
  },
  wallet: { balance: 0, pending_balance: 0 },
  owed: { amount: 0, being_recovered: 0, limit: 50_000 },
  lines: [
    {
      kind: 'sale',
      date: '2026-12-10T10:00:00.000Z',
      order_reference: 'QZ-1',
      description: 'Sale, order QZ-1',
      gross: 20_000,
      commission: 2_000,
      amount: 18_000,
      paid_via: 'bank',
    },
    {
      kind: 'refund_taken',
      date: '2026-12-11T10:00:00.000Z',
      order_reference: 'QZ-2',
      description: 'Refund taken back',
      gross: null,
      commission: null,
      amount: -4_000,
      paid_via: null,
    },
  ],
  ...patch,
});

const withStatement = (s: unknown) =>
  statementQuery.mockReturnValue({
    data: { data: s },
    isLoading: false,
    isError: false,
  });

beforeEach(() => statementQuery.mockReset());

describe('VendorStatementSection', () => {
  it('reads the store in the path for the last 30 days', () => {
    withStatement(statement());
    render(<VendorStatementSection businessId="b1" />);
    const [args, opts] = statementQuery.mock.calls[0];
    expect(args.businessId).toBe('b1');
    const days =
      (new Date(args.to).getTime() - new Date(args.from).getTime()) /
      86_400_000;
    expect(days).toBe(30);
    expect(opts).toEqual({ skip: false });
  });

  it('in split mode counts money paid at the sale as paid to the bank', () => {
    withStatement(statement());
    render(<VendorStatementSection businessId="b1" />);
    expect(screen.getByText('Split payments')).toBeInTheDocument();
    expect(screen.getByText('Paid to their bank')).toBeInTheDocument();
    expect(screen.getByText('₦85,000')).toBeInTheDocument();
    expect(screen.getByText('-₦4,000')).toBeInTheDocument();
  });

  it('warns when the debt is over the limit in split mode', () => {
    withStatement(
      statement({
        owed: { amount: 60_000, being_recovered: 5_000, limit: 50_000 },
      })
    );
    render(<VendorStatementSection businessId="b1" />);
    expect(screen.getByRole('status').textContent).toContain(
      'Owes ₦60,000, over the ₦50,000 limit'
    );
  });

  it('no limit warning while stores are paid through the wallet', () => {
    withStatement(
      statement({
        settlement_mode: 'wallet',
        owed: { amount: 60_000, being_recovered: 0, limit: 50_000 },
      })
    );
    render(<VendorStatementSection businessId="b1" />);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText('Paid out')).toBeInTheDocument();
  });

  it('a limit of 0 reads as no limit', () => {
    withStatement(
      statement({ owed: { amount: 0, being_recovered: 0, limit: 0 } })
    );
    render(<VendorStatementSection businessId="b1" />);
    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('switches to 90 days', () => {
    withStatement(statement());
    render(<VendorStatementSection businessId="b1" />);
    fireEvent.click(screen.getByText('Last 90 days'));
    const [args] = statementQuery.mock.calls.at(-1)!;
    const days =
      (new Date(args.to).getTime() - new Date(args.from).getTime()) /
      86_400_000;
    expect(days).toBe(90);
  });

  it('describes a sale line with the commission and how it was paid', () => {
    expect(lineDetail(statement().lines[0] as never)).toBe(
      '₦20,000 sale · ₦2,000 commission · Paid to their bank at the sale'
    );
  });
});
