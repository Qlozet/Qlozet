'use client';

// Referral links for influencers: make a link, hand it over, and see how many
// people each one brought to the waitlist. No commission is tracked here; it
// answers "who brings real people?" before any deal is paid per sign-up.

import { useState } from 'react';
import { Check, Copy, Link2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { readApiError } from '@/redux/services/types';
import {
  cleanRefCode,
  useGetWaitlistLinksQuery,
  WAITLIST_LINK_BASE,
} from '@/redux/services/waitlist/waitlist.api-slice';

const formatDay = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
      })
    : '';

export function ReferralLinks({
  active,
  onPick,
}: {
  /** The link the table below is filtered to, if any. */
  active: string | null;
  onPick: (ref: string | null) => void;
}) {
  const {
    data: links = [],
    isLoading,
    isError,
    error,
  } = useGetWaitlistLinksQuery();
  const [name, setName] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const code = cleanRefCode(name);
  const url = code ? `${WAITLIST_LINK_BASE}${code}` : '';

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied((c) => (c === text ? null : c)), 1500);
    } catch {
      toast.error('Could not copy. Select the link and copy it instead.');
    }
  };

  return (
    <section className="rounded-xl border bg-white p-4 custom-card-shadow dark:border-white/10 dark:bg-card lg:p-6">
      <div className="mb-4 flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-base font-semibold text-grey-black dark:text-white">
          <Link2 className="size-4" />
          Referral links
        </h2>
        <p className="text-sm text-grey3 dark:text-gray-400">
          Give each influencer their own link. Everyone who joins the waitlist
          or makes an account on the web through it is counted here, for 30 days
          after they first open it. Sign-ups in the phone apps are not counted
          yet.
        </p>
      </div>

      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          id="waitlist-link-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Influencer name or handle, e.g. amaka"
          className="sm:w-72"
        />
        <div className="flex min-h-9 flex-1 items-center gap-2 rounded-md border border-dashed px-3 py-1.5 text-sm dark:border-white/15">
          {url ? (
            <>
              <span className="truncate font-mono text-xs text-grey-black dark:text-white">
                {url}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="ml-auto shrink-0"
                onClick={() => copy(url)}
              >
                {copied === url ? <Check /> : <Copy />}
                {copied === url ? 'Copied' : 'Copy link'}
              </Button>
            </>
          ) : (
            <span className="text-xs text-grey3">
              {name.trim()
                ? 'Use at least 2 letters or numbers.'
                : 'Type a name to make their link.'}
            </span>
          )}
        </div>
      </div>

      {isError ? (
        <p className="py-6 text-center text-sm text-destructive">
          {readApiError(error, 'Could not load the referral links.')}
        </p>
      ) : isLoading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="size-5 animate-spin text-primary" />
        </div>
      ) : !links.length ? (
        <p className="py-6 text-center text-sm text-grey3">
          Nobody has joined through a referral link yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wide text-grey3 dark:border-white/10">
                <th className="py-2 pr-3 font-medium">Link</th>
                <th className="py-2 pr-3 font-medium">Waitlist</th>
                <th className="py-2 pr-3 font-medium">Signed up</th>
                <th className="py-2 pr-3 font-medium">Shopper accounts</th>
                <th className="py-2 pr-3 font-medium">Store accounts</th>
                <th className="py-2 pr-3 font-medium">Likely bots</th>
                <th className="py-2 pr-3 font-medium">Last joined</th>
                <th className="py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {links.map((l) => {
                const on = active === l.ref;
                const link = `${WAITLIST_LINK_BASE}${l.ref}`;
                return (
                  <tr
                    key={l.ref}
                    className={cn(
                      'border-b last:border-0 dark:border-white/10',
                      on && 'bg-primary/5'
                    )}
                  >
                    <td className="py-3 pr-3 font-medium text-grey-black dark:text-white">
                      {l.ref}
                    </td>
                    <td className="py-3 pr-3 tabular-nums">
                      <span className="font-semibold">
                        {l.people.toLocaleString()}
                      </span>
                      {l.people > 0 && (
                        <span className="block text-xs text-grey3">
                          {l.customers.toLocaleString()} shoppers ·{' '}
                          {l.vendors.toLocaleString()} stores
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3 tabular-nums">
                      {l.signed_up.toLocaleString()}
                    </td>
                    <td className="py-3 pr-3 tabular-nums font-semibold">
                      {(l.shopper_accounts ?? 0).toLocaleString()}
                    </td>
                    <td className="py-3 pr-3 tabular-nums font-semibold">
                      {(l.store_accounts ?? 0).toLocaleString()}
                    </td>
                    <td
                      className={cn(
                        'py-3 pr-3 tabular-nums',
                        l.likely_bots > 0 &&
                          'text-amber-700 dark:text-amber-400'
                      )}
                    >
                      {l.likely_bots.toLocaleString()}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      {formatDay(l.last_joined)}
                    </td>
                    <td className="py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => copy(link)}
                          aria-label={`Copy ${l.ref}'s link`}
                        >
                          {copied === link ? <Check /> : <Copy />}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={on ? 'default' : 'outline'}
                          onClick={() => onPick(on ? null : l.ref)}
                        >
                          {on ? 'Showing' : 'See people'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
