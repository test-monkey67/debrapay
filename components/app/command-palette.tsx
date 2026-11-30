"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Banknote,
  CircleUserRound,
  FileDown,
  PiggyBank,
  ReceiptText,
  Search,
  Send,
  Snowflake,
  Wallet,
} from "lucide-react";
import useSWR from "swr";
import { fetcher } from "@/lib/bank/client";
import { formatDayMonth, signedMoney } from "@/lib/bank/format";
import { usePayees } from "@/lib/bank/hooks";
import type { Page, Transaction } from "@/lib/bank/types";
import { primaryNav, secondaryNav } from "@/lib/bank/nav";
import { useT } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";

/** The palette's four buckets, as catalogue keys. */
type GroupKey =
  | "command.goTo"
  | "command.do"
  | "command.pay"
  | "command.transactions";

type Item = {
  id: string;
  group: GroupKey;
  /** Already translated: the caller runs these through `t` as it builds them. */
  label: string;
  hint?: string;
  href: string;
  icon: ReactNode;
  keywords?: string;
};

/** A standing entry, kept as keys and translated when the list is built. */
type Action = Omit<Item, "label" | "group"> & {
  group: GroupKey;
  labelKey: MessageKey;
};

const icon = (node: ReactNode) => node;
const iconClass = "size-[18px]";

const ACTIONS: Action[] = [
  {
    id: "a-send",
    group: "command.do",
    labelKey: "nav.sendMoney",
    href: "/banking/send",
    icon: <Send aria-hidden="true" className={iconClass} strokeWidth={1.75} />,
    keywords: "pay someone transfer sepa iban",
  },
  {
    id: "a-freeze",
    group: "command.do",
    labelKey: "command.freezeCard",
    href: "/banking/cards",
    icon: (
      <Snowflake aria-hidden="true" className={iconClass} strokeWidth={1.75} />
    ),
    keywords: "lost block stop",
  },
  {
    id: "a-add",
    group: "command.do",
    labelKey: "nav.addMoney",
    href: "/banking/add-money",
    icon: (
      <Wallet aria-hidden="true" className={iconClass} strokeWidth={1.75} />
    ),
    keywords: "top up deposit pay in iban details cheque bank transfer",
  },
  {
    id: "a-withdraw",
    group: "command.do",
    labelKey: "command.withdrawCash",
    href: "/banking/withdraw",
    icon: (
      <Banknote aria-hidden="true" className={iconClass} strokeWidth={1.75} />
    ),
    keywords: "atm cash machine take out pin limit",
  },
  {
    id: "a-fixed",
    group: "command.do",
    labelKey: "command.openFixed",
    href: "/banking/savings/open/one-year-fixed",
    icon: (
      <PiggyBank aria-hidden="true" className={iconClass} strokeWidth={1.75} />
    ),
    keywords: "bond rate interest",
  },
  {
    id: "a-statement",
    group: "command.do",
    labelKey: "command.downloadStatement",
    href: "/banking/statements",
    icon: (
      <FileDown aria-hidden="true" className={iconClass} strokeWidth={1.75} />
    ),
    keywords: "pdf print",
  },
];

/**
 * Jump anywhere, or start something, from the keyboard. Pages and
 * actions are matched locally; payees and transactions come from the
 * API, so "sam" finds Sam as someone to pay and every payment to Sam.
 *
 * It opens without animation. Something reached for many times a day
 * should arrive on the keystroke, and a transition there reads as lag.
 */
export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [active, setActive] = useState(0);
  const { data: payees } = usePayees();
  const { data: txns } = useSWR<Page<Transaction>>(
    debounced.length >= 2
      ? `/v1/transactions?q=${encodeURIComponent(debounced)}&limit=5`
      : null,
    fetcher,
  );

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery("");
      setDebounced("");
      setActive(0);
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 160);
    return () => clearTimeout(t);
  }, [query]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages: Item[] = [...primaryNav, ...secondaryNav].map((n) => {
      const Icon = n.icon;
      return {
        id: `p-${n.href}`,
        group: "command.goTo",
        label: t(n.key),
        href: n.href,
        icon: icon(
          <Icon aria-hidden="true" className={iconClass} strokeWidth={1.75} />,
        ),
        keywords: n.keywords,
      };
    });
    const actions: Item[] = ACTIONS.map((action) => ({
      ...action,
      label: t(action.labelKey),
    }));
    const people: Item[] = (payees?.data ?? []).map((p) => ({
      id: `y-${p.id}`,
      group: "command.pay",
      label: t("command.sendTo", { name: p.name }),
      hint: `${p.bankName}`,
      href: `/banking/send?to=${p.id}`,
      icon: (
        <CircleUserRound
          aria-hidden="true"
          className={iconClass}
          strokeWidth={1.75}
        />
      ),
      keywords: p.name,
    }));
    const matches = (item: Item) =>
      !q || `${item.label} ${item.keywords ?? ""}`.toLowerCase().includes(q);
    const found: Item[] = [
      ...pages.filter(matches).slice(0, q ? 4 : 6),
      ...actions.filter(matches).slice(0, q ? 4 : 3),
      ...(q ? people.filter(matches).slice(0, 4) : []),
    ];
    if (q.length >= 2) {
      for (const t of txns?.data ?? []) {
        found.push({
          id: `t-${t.id}`,
          group: "command.transactions",
          label: t.counterparty.name,
          hint: `${signedMoney(t.amount)} · ${formatDayMonth(t.createdAt)}`,
          href: `/banking/transactions/${t.id}`,
          icon: (
            <ReceiptText
              aria-hidden="true"
              className={iconClass}
              strokeWidth={1.75}
            />
          ),
        });
      }
    }
    return found;
  }, [query, payees, txns, t]);

  useEffect(() => setActive(0), [query]);

  const go = (item: Item | undefined) => {
    if (!item) return;
    onClose();
    router.push(item.href);
  };

  const groups = [
    "command.goTo",
    "command.do",
    "command.pay",
    "command.transactions",
  ] as const;
  let index = -1;

  return (
    <dialog
      ref={ref}
      aria-label={t("shell.searchAria")}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto mt-[12dvh] w-[calc(100%-2rem)] max-w-xl rounded-[28px] bg-lifted p-0 text-ink shadow-[var(--shadow-lift)] backdrop:bg-ink/30 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex items-center gap-3 border-b border-line px-5">
        <Search
          aria-hidden="true"
          className="size-5 shrink-0 text-slate"
          strokeWidth={1.75}
        />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={
            items[active] ? `${listId}-${items[active].id}` : undefined
          }
          aria-autocomplete="list"
          placeholder={t("command.searchPlaceholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(items.length - 1, i + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(0, i - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              go(items[active]);
            }
          }}
          className="h-16 w-full bg-transparent text-lg placeholder:text-slate/70 focus:outline-none"
        />
        <kbd className="hidden shrink-0 rounded-[6px] border border-ink/12 px-1.5 py-0.5 font-sans text-xs text-slate sm:inline">
          Esc
        </kbd>
      </div>

      <div
        id={listId}
        role="listbox"
        aria-label={t("command.results")}
        className="max-h-[56dvh] overflow-y-auto p-2"
      >
        {items.length === 0 ? (
          <p className="px-4 py-10 text-center text-slate">
            <span className="font-medium text-ink">
              {t("command.nothingMatches", { query })}
            </span>
          </p>
        ) : (
          groups.map((group) => {
            const inGroup = items.filter((i) => i.group === group);
            if (!inGroup.length) return null;
            return (
              <div key={group} role="group" aria-label={t(group)} className="py-1">
                <p className="eyebrow px-3 pt-2 pb-2 text-slate">{t(group)}</p>
                {inGroup.map((item) => {
                  index += 1;
                  const i = index;
                  const isActive = i === active;
                  return (
                    <div
                      key={item.id}
                      id={`${listId}-${item.id}`}
                      role="option"
                      aria-selected={isActive}
                      onMouseMove={() => setActive(i)}
                      onClick={() => go(item)}
                      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-btn px-3 ${isActive ? "bg-canvas" : ""}`}
                    >
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${isActive ? "bg-ink text-canvas" : "bg-canvas text-ink"}`}
                      >
                        {item.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {item.label}
                        </span>
                        {item.hint ? (
                          <span className="tnum block truncate text-sm text-slate">
                            {item.hint}
                          </span>
                        ) : null}
                      </span>
                      {isActive ? (
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 shrink-0 text-slate"
                          strokeWidth={1.75}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            );
          })
        )}
      </div>

      <div className="hidden items-center gap-4 border-t border-line px-5 py-3 text-xs text-slate sm:flex">
        <span>
          <kbd className="font-sans">↑↓</kbd> {t("command.move")}
        </span>
        <span>
          <kbd className="font-sans">↵</kbd> {t("command.open")}
        </span>
      </div>
    </dialog>
  );
}
