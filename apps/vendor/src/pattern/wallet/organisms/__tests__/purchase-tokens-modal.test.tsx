import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const startCheckout = vi.fn();
const purchase = vi.fn();
const statementQuery = vi.fn();

vi.mock('@ebay/nice-modal-react', () => ({
  default: { create: (c: unknown) => c, show: vi.fn() },
  useModal: () => ({ visible: true, resolve: vi.fn(), remove: vi.fn() }),
}));
vi.mock('@/redux/services/tokens/tokens.api-slice', () => ({
  TOKEN_CHECKOUT_KEY: 'qlozet.vendor.tokenCheckout',
  useGetTokenPacksQuery: () => ({
    data: {
      packs: [
        {
          id: 'starter',
          name: 'Starter',
          tokens: 150,
          bonus_tokens: 0,
          total_tokens: 150,
          price_ngn: 2000,
          tag: null,
          designs: 3,
        },
      ],
    },
    isLoading: false,
    isError: false,
  }),
  usePurchaseVendorTokensMutation: () => [purchase, { isLoading: false }],
  useStartVendorTokenCheckoutMutation: () => [
    startCheckout,
    { isLoading: false },
  ],
}));
vi.mock('@/redux/services/wallet/wallet.api-slice', () => ({
  useGetWalletBalanceQuery: () => ({
    data: { data: { balance: 0 } },
    refetch: vi.fn(),
  }),
  useGetEarningsStatementQuery: () => statementQuery(),
}));
vi.mock('../fund-wallet-modal', () => ({ FundWalletModal: () => null }));

import { PurchaseTokensModal } from '../purchase-tokens-modal';

const Modal = PurchaseTokensModal as unknown as React.FC;
const assign = vi.fn();
const realLocation = window.location;

beforeEach(() => {
  startCheckout.mockReset();
  purchase.mockReset();
  assign.mockReset();
  sessionStorage.clear();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...realLocation, assign },
  });
});
afterEach(() => {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: realLocation,
  });
});

const mode = (settlement_mode: 'split' | 'wallet') =>
  statementQuery.mockReturnValue({ data: { data: { settlement_mode } } });

describe('PurchaseTokensModal', () => {
  it('in split mode pays by card and remembers the reference', async () => {
    mode('split');
    startCheckout.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: {
            reference: 'TOK-1',
            amount: 2000,
            tokens: 150,
            authorization_url: 'https://checkout.example/pay',
          },
        }),
    });
    render(<Modal />);
    fireEvent.click(screen.getByText('Continue with Starter'));
    expect(screen.getByText('Paid by card')).toBeInTheDocument();
    // An empty wallet does not block a card purchase.
    expect(screen.queryByText(/Insufficient balance/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Pay by card' }));
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith('https://checkout.example/pay')
    );
    expect(startCheckout).toHaveBeenCalledWith({ pack_id: 'starter' });
    expect(purchase).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('qlozet.vendor.tokenCheckout')).toBe('TOK-1');
  });

  it('while stores are paid through the wallet, buys from the wallet', () => {
    mode('wallet');
    render(<Modal />);
    fireEvent.click(screen.getByText('Continue with Starter'));
    expect(screen.getByText('Deducted from wallet')).toBeInTheDocument();
    expect(screen.getByText(/Insufficient balance/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
  });
});
