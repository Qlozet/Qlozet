import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const readinessQuery = vi.fn();
const saveSettings = vi.fn();
const sync = vi.fn();
const canDo = vi.fn();
const show = vi.fn();

vi.mock('@/redux/services/payments/payments.api-slice', () => ({
  useGetSplitReadinessQuery: (...a: unknown[]) => readinessQuery(...a),
  useSyncSubaccountsMutation: () => [sync, { isLoading: false }],
}));
vi.mock('@/redux/services/settings/settings.api-slice', () => ({
  useUpdatePlatformSettingsMutation: () => [saveSettings],
}));
vi.mock('@/lib/hooks/use-console-access', () => ({
  useConsoleAccess: () => ({ can: canDo }),
}));
vi.mock('@ebay/nice-modal-react', () => ({
  default: { show: (...a: unknown[]) => show(...a), create: (c: unknown) => c },
  useModal: () => ({}),
}));
vi.mock('next/link', () => ({
  default: ({
    href,
    children,
  }: {
    href: string;
    children: React.ReactNode;
  }) => <a href={href}>{children}</a>,
}));

import { SplitPaymentsCard, switchOnWarning } from '../split-payments-card';

const readiness = {
  settlement_mode: 'wallet' as const,
  total: 4,
  ready: 2,
  backup_ready: 1,
  not_ready: 2,
  no_bank: 1,
  setup_failed: 1,
  waiting: 0,
  stores: [
    {
      business_id: 'b1',
      business_name: 'BantuBlue',
      reason: 'no_bank' as const,
      error: null,
    },
    {
      business_id: 'b2',
      business_name: 'Mojacloth',
      reason: 'setup_failed' as const,
      error: 'Flutterwave needs a phone number',
    },
  ],
};

const answer = (r: typeof readiness | Record<string, unknown>) =>
  readinessQuery.mockReturnValue({
    data: { data: r },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  });

beforeEach(() => {
  readinessQuery.mockReset();
  saveSettings.mockReset();
  show.mockReset();
  canDo.mockReset();
  canDo.mockReturnValue(true);
  answer(readiness);
});

describe('SplitPaymentsCard', () => {
  it('shows how many stores could still sell and which would stop', () => {
    render(<SplitPaymentsCard />);
    expect(screen.getByText('Off')).toBeInTheDocument();
    expect(screen.getByText('2 of 4')).toBeInTheDocument();
    expect(screen.getByText('BantuBlue')).toHaveAttribute(
      'href',
      '/vendors/b1'
    );
    expect(
      screen.getByText(
        'Subaccount setup failed: Flutterwave needs a phone number'
      )
    ).toBeInTheDocument();
  });

  it('asks before turning it on, naming the stores that would stop', () => {
    render(<SplitPaymentsCard />);
    fireEvent.click(screen.getByText('Turn on split payments'));
    expect(show).toHaveBeenCalledTimes(1);
    const props = show.mock.calls[0][1];
    expect(props.title).toBe('Turn on split payments?');
    expect(props.destructive).toBe(true);
    expect(props.description).toContain(
      '2 of 4 stores have no working subaccount'
    );
    expect(saveSettings).not.toHaveBeenCalled();
  });

  it('confirming saves split mode', async () => {
    saveSettings.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    render(<SplitPaymentsCard />);
    fireEvent.click(screen.getByText('Turn on split payments'));
    await show.mock.calls[0][1].onConfirm();
    expect(saveSettings).toHaveBeenCalledWith({ settlement_mode: 'split' });
  });

  it('can not be turned on while no store is ready', () => {
    answer({ ...readiness, ready: 0, backup_ready: 0, not_ready: 4 });
    render(<SplitPaymentsCard />);
    expect(
      screen.getByText('Turn on split payments').closest('button')
    ).toBeDisabled();
  });

  it('turning it off goes back to the wallet', async () => {
    answer({ ...readiness, settlement_mode: 'split' });
    saveSettings.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    render(<SplitPaymentsCard />);
    expect(screen.getByText('On')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Turn off split payments'));
    await show.mock.calls[0][1].onConfirm();
    expect(saveSettings).toHaveBeenCalledWith({ settlement_mode: 'wallet' });
  });

  it('staff without settings edit see no switch', () => {
    canDo.mockImplementation((resource: string) => resource !== 'settings');
    render(<SplitPaymentsCard />);
    expect(screen.queryByText('Turn on split payments')).toBeNull();
    expect(
      screen.getByText('Only staff who can edit settings can switch this.')
    ).toBeInTheDocument();
  });

  it('the warning says when every store is ready', () => {
    expect(
      switchOnWarning({ ...readiness, ready: 4, not_ready: 0, stores: [] })
    ).toContain('All 4 stores have a working subaccount');
  });
});
