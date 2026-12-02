'use client';

// Referral links for influencers: save a link for each one, hand it over, and
// see how many people and accounts each brought. No commission is tracked
// here; it answers "who brings real people?" before any deal is paid. Saved
// links show even at zero; a code used but never saved shows as "Not saved".
// Pausing stops new joins counting and keeps what came before.

import { useState, type FormEvent } from 'react';
import { Check, Copy, Link2, Loader2, Pause, Play } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { readApiError } from '@/redux/services/types';
import { useConsoleAccess } from '@/lib/hooks/use-console-access';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  cleanRefCode,
  referralLinkOptions,
  useCreateWaitlistLinkMutation,
  useGetWaitlistLinksQuery,
  useUpdateWaitlistLinkMutation,
  waitlistLinkUrl,
  type WaitlistLinkRow,
  type WaitlistLinkTarget,
} from '@/redux/services/waitlist/waitlist.api-slice';

const formatDay = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

const TARGETS: { value: WaitlistLinkTarget; label: string }[] = [
  { value: 'customer', label: 'Shopper waitlist' },
  { value: 'vendor', label: 'Store waitlist' },
];

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied((c) => (c === text ? null : c)), 1500);
      return true;
    } catch {
      toast.error('Could not copy. Select the link and copy it instead.');
      return false;
    }
  };
  return { copied, copy };
}

function NewLinkForm({
  onCopy,
}: {
  onCopy: (url: string) => Promise<boolean>;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [target, setTarget] = useState<WaitlistLinkTarget>('customer');
  const [note, setNote] = useState('');
  const [createLink, { isLoading }] = useCreateWaitlistLinkMutation();

  const finalCode = code.trim() ? cleanRefCode(code) : cleanRefCode(name);
  const url = finalCode ? waitlistLinkUrl(finalCode, target) : '';

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Enter who the link is for.');
      return;
    }
    if (!finalCode) {
      toast.error('The code needs at least 2 letters or numbers.');
      return;
    }
    try {
      await createLink({
        name: name.trim(),
        code: finalCode,
        target,
        note: note.trim() || undefined,
      }).unwrap();
      const copied = await onCopy(url);
      toast.success(copied ? 'Link saved and copied.' : 'Link saved.');
      setName('');
      setCode('');
      setNote('');
    } catch (err) {
      toast.error(readApiError(err, 'Could not save the link.'));
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="mb-6 grid gap-3 rounded-lg border border-dashed p-4 dark:border-white/15"
    >
      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid gap-1.5">
          <label
            htmlFor="ref-link-name"
            className="text-xs font-medium text-grey3"
          >
            Who it&rsquo;s for
          </label>
          <Input
            id="ref-link-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Amaka Okafor (@amakastyles)"
          />
        </div>
        <div className="grid gap-1.5">
          <label
            htmlFor="ref-link-code"
            className="text-xs font-medium text-grey3"
          >
            Code in the link
          </label>
          <Input
            id="ref-link-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={cleanRefCode(name) ?? 'amaka'}
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid gap-1.5">
          <span className="text-xs font-medium text-grey3">Opens</span>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {TARGETS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={target === t.value}
                onClick={() => setTarget(t.value)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  target === t.value
                    ? 'border-primary bg-primary text-white'
                    : 'border-border text-grey3 hover:border-primary dark:text-gray-300'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-1.5">
          <label
            htmlFor="ref-link-note"
            className="text-xs font-medium text-grey3"
          >
            Note (optional)
          </label>
          <Input
            id="ref-link-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Instagram, 3 posts in December"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span className="truncate font-mono text-xs text-grey3">
          {url || 'The link appears here once you type a name.'}
        </span>
        <Button
          type="submit"
          disabled={isLoading || !finalCode || !name.trim()}
          className="shrink-0"
        >
          {isLoading ? <Loader2 className="animate-spin" /> : <Link2 />}
          Save and copy link
        </Button>
      </div>
    </form>
  );
}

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
  const [updateLink, { isLoading: isUpdating }] =
    useUpdateWaitlistLinkMutation();
  const [createLink, { isLoading: isSaving }] = useCreateWaitlistLinkMutation();
  const { copied, copy } = useCopy();
  const { can } = useConsoleAccess();
  const canCreate = can('customers', 'create');
  const canEdit = can('customers', 'edit');

  const togglePause = async (l: WaitlistLinkRow) => {
    try {
      await updateLink({ code: l.ref, paused: !l.paused }).unwrap();
      toast.success(
        l.paused
          ? `${l.name ?? l.ref} counts again from now.`
          : `${l.name ?? l.ref} is paused. New joins won't count; past ones stay.`
      );
    } catch (err) {
      toast.error(readApiError(err, 'Could not change the link.'));
    }
  };

  const saveUnsaved = async (l: WaitlistLinkRow) => {
    try {
      await createLink({
        name: l.ref,
        code: l.ref,
        target: 'customer',
      }).unwrap();
      toast.success(`Saved ${l.ref}.`);
    } catch (err) {
      toast.error(readApiError(err, 'Could not save the link.'));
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
          Give each influencer their own link. Everyone who joins either
          waitlist or makes an account on the web through it is counted here,
          for 30 days after they first open it. The copy button on each link
          also gives its shop and store sign-up links. Sign-ups in the phone
          apps are not counted yet.
        </p>
      </div>

      {canCreate && <NewLinkForm onCopy={copy} />}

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
          No links yet. Save one above for the first influencer.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wide text-grey3 dark:border-white/10">
                <th className="py-2 pr-3 font-medium">Influencer</th>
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
                const options = referralLinkOptions(l.ref, l.target);
                const justCopied = options.some((o) => o.url === copied);
                return (
                  <tr
                    key={l.ref}
                    className={cn(
                      'border-b align-top last:border-0 dark:border-white/10',
                      on && 'bg-primary/5'
                    )}
                  >
                    <td className="max-w-[260px] py-3 pr-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-grey-black dark:text-white">
                          {l.name ?? l.ref}
                        </span>
                        {!l.saved && (
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-grey3 dark:bg-white/10 dark:text-gray-300">
                            Not saved
                          </span>
                        )}
                        {l.paused && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                            Paused
                          </span>
                        )}
                      </div>
                      <span className="block font-mono text-xs text-grey3">
                        {l.ref} ·{' '}
                        {l.target === 'vendor'
                          ? 'store waitlist'
                          : 'shopper waitlist'}
                      </span>
                      {l.note && (
                        <span className="block text-xs text-grey3">
                          {l.note}
                        </span>
                      )}
                      {l.saved && (l.created_by_name || l.created_at) && (
                        <span className="block text-[11px] text-grey3">
                          Saved
                          {l.created_by_name ? ` by ${l.created_by_name}` : ''}
                          {l.created_at ? `, ${formatDay(l.created_at)}` : ''}
                        </span>
                      )}
                      {l.while_paused > 0 && (
                        <span className="block text-[11px] text-amber-700 dark:text-amber-400">
                          {l.while_paused.toLocaleString()} joined while paused
                          (not counted)
                        </span>
                      )}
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
                      {l.shopper_accounts.toLocaleString()}
                    </td>
                    <td className="py-3 pr-3 tabular-nums font-semibold">
                      {l.store_accounts.toLocaleString()}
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
                      {formatDay(l.last_joined) || '—'}
                    </td>
                    <td className="py-3">
                      <div className="flex justify-end gap-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              aria-label={`Copy a link for ${l.name ?? l.ref}`}
                              title="Copy a link"
                            >
                              {justCopied ? <Check /> : <Copy />}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-80">
                            <DropdownMenuLabel className="text-xs font-medium text-grey3">
                              All count for {l.name ?? l.ref}
                            </DropdownMenuLabel>
                            {options.map((o) => (
                              <DropdownMenuItem
                                key={o.url}
                                onClick={async () => {
                                  if (await copy(o.url)) {
                                    toast.success(`${o.label} copied.`);
                                  }
                                }}
                                className="flex flex-col items-start gap-0.5"
                              >
                                <span className="text-sm font-medium">
                                  {o.label}
                                </span>
                                <span className="w-full truncate font-mono text-[11px] text-grey3">
                                  {o.url}
                                </span>
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                        {l.saved && canEdit && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={isUpdating}
                            onClick={() => togglePause(l)}
                            aria-label={
                              l.paused
                                ? `Count ${l.name ?? l.ref} again`
                                : `Pause ${l.name ?? l.ref}`
                            }
                            title={l.paused ? 'Count again' : 'Pause'}
                          >
                            {l.paused ? <Play /> : <Pause />}
                          </Button>
                        )}
                        {!l.saved && canCreate && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isSaving}
                            onClick={() => saveUnsaved(l)}
                          >
                            Save
                          </Button>
                        )}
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
