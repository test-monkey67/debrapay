"use client";

import Link from "next/link";
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { ArrowLeft, Check, Copy, LoaderCircle } from "lucide-react";
import { SweepFace } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { CURRENCY_SYMBOL, formatIban, moneyParts } from "@/lib/bank/format";

/* =========================================================================
   Actions
   ========================================================================= */

/**
 * The marketing Button is a link with a fill that sweeps in. Online
 * banking needs the same control as a real <button> as well, with a busy
 * state, so this is that, built from the same classes. A control that
 * submits something must never be a link.
 */
const base =
  "sweep relative inline-flex select-none items-center justify-center gap-2 rounded-pill border-[1.5px] font-semibold tracking-[-0.01em] [--sweep-edge:1.5px] [--sweep-radius:var(--radius-pill)] transition-[transform,opacity] duration-[140ms] ease-out-soft active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45";

const sizes = {
  md: "tap px-6 py-2.5 text-base",
  sm: "min-h-9 px-4 py-1.5 text-sm",
} as const;

const tones = {
  ink: "border-ink bg-ink text-canvas [--sweep-fill:var(--color-accent)] [--sweep-ink:var(--color-ink)]",
  accent:
    "border-accent bg-accent text-canvas [--sweep-fill:var(--color-accent-deep)] [--sweep-ink:var(--color-canvas)]",
  outline:
    "border-ink bg-lifted text-ink [--sweep-fill:var(--color-ink)] [--sweep-ink:var(--color-canvas)]",
  quiet:
    "border-transparent bg-transparent text-ink [--sweep-fill:color-mix(in_oklab,var(--color-ink)_7%,transparent)] [--sweep-ink:var(--color-ink)]",
  danger:
    "border-alert bg-lifted text-alert [--sweep-fill:var(--color-alert)] [--sweep-ink:var(--color-canvas)]",
} as const;

export type Tone = keyof typeof tones;

type ActionProps = {
  children: ReactNode;
  tone?: Tone;
  size?: keyof typeof sizes;
  className?: string;
  icon?: ReactNode;
};

export const Action = forwardRef<
  HTMLButtonElement,
  ActionProps & ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }
>(function Action(
  {
    children,
    tone = "ink",
    size = "md",
    className = "",
    icon,
    busy = false,
    disabled,
    type = "button",
    ...rest
  },
  ref,
) {
  const t = useT();
  const content = (
    <>
      {icon}
      {children}
    </>
  );
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`${base} ${sizes[size]} ${tones[tone]} ${className}`}
      {...rest}
    >
      {/* The label keeps its width while busy, so the button does not
          collapse around the spinner and shift everything beside it */}
      <span
        className={`inline-flex items-center gap-2 ${busy ? "opacity-0" : ""}`}
      >
        {content}
      </span>
      {busy ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <LoaderCircle
            aria-hidden="true"
            className="size-5 animate-spin"
            strokeWidth={1.75}
          />
          <span className="sr-only">{t("ui.working")}</span>
        </span>
      ) : (
        <SweepFace>{content}</SweepFace>
      )}
    </button>
  );
});

export function ActionLink({
  href,
  children,
  tone = "ink",
  size = "md",
  className = "",
  icon,
}: ActionProps & { href: string }) {
  const content = (
    <>
      {icon}
      {children}
    </>
  );
  return (
    <Link
      href={href}
      className={`${base} ${sizes[size]} ${tones[tone]} ${className}`}
    >
      {content}
      <SweepFace>{content}</SweepFace>
    </Link>
  );
}

/**
 * A circle holding one glyph: the guide's icon-only control. Always
 * labelled, since there are no words on it.
 */
export const IconButton = forwardRef<
  HTMLButtonElement,
  {
    label: string;
    children: ReactNode;
    className?: string;
    tone?: "lifted" | "ink" | "line";
  } & ButtonHTMLAttributes<HTMLButtonElement>
>(function IconButton(
  { label, children, className = "", tone = "line", type = "button", ...rest },
  ref,
) {
  const toneClass =
    tone === "ink"
      ? "bg-ink text-canvas hover:bg-ink-soft"
      : tone === "lifted"
        ? "bg-lifted text-ink hover:bg-canvas"
        : "border border-ink/12 text-ink hover:border-ink/35 hover:bg-lifted";
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={`tap inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-[background-color,border-color,transform] duration-200 ease-out-soft active:scale-95 ${toneClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
});

/* =========================================================================
   Type and structure
   ========================================================================= */

export function BackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group -ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-pill pr-3 pl-1 text-sm font-medium text-slate transition-colors duration-200 hover:text-ink"
    >
      <ArrowLeft
        aria-hidden="true"
        className="size-4 transition-transform duration-200 ease-out-soft group-hover:-translate-x-0.5"
        strokeWidth={1.75}
      />
      {children}
    </Link>
  );
}

/**
 * The top of every screen: the way back, and whatever acts on the page.
 *
 * The name of the screen is not drawn. It is carried in a heading that
 * only assistive tech reads, because a screen whose first heading is its
 * third panel is a screen a screen reader has to walk into blind. The
 * heading is the screen's only `h1`, drawn or not.
 *
 * A screen that is about one thing may still draw that thing — a
 * merchant, a pot, a card — as `title`. Where it does, `label` says what
 * the screen is and `title` says what it is about.
 *
 * Everything here starts at the left edge and reads down: the way back,
 * then the subject, then what acts on it. Nothing is pushed to the far
 * side, so the top-left of every screen is where its own controls are.
 */
export function ScreenHeader({
  title,
  label,
  back,
  actions,
}: {
  /** The subject of the screen, when there is one worth drawing. */
  title?: ReactNode;
  /** What the screen is called. Read, never drawn. */
  label?: string;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4">
      {back ? <BackLink href={back.href}>{back.label}</BackLink> : null}
      {title ? (
        <h1 className="text-h2">
          {label ? <span className="sr-only">{label}</span> : null}
          {title}
        </h1>
      ) : label ? (
        <h1 className="sr-only">{label}</h1>
      ) : null}
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

/**
 * Lifted paper laid on the canvas. The card radius is the guide's 40px
 * on a desk and steps down on a phone, where 40px corners on a
 * 343px-wide card eat the content they are meant to frame.
 */
export function Panel({
  children,
  className = "",
  as: Tag = "section",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article" | "aside";
} & Record<string, unknown>) {
  return (
    <Tag
      className={`rounded-[28px] bg-lifted p-5 sm:rounded-card sm:p-8 ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function PanelHead({
  title,
  action,
}: {
  title: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="text-h3">{title}</h2>
      {action}
    </div>
  );
}

/** A quiet text link with the growing underline, for "See all". */
export function TextLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`underline-grow inline-flex shrink-0 items-center text-sm font-medium transition-colors duration-200 hover:text-accent-deep ${className}`}
    >
      {children}
    </Link>
  );
}

/** Label/value rows, for the facts on a detail screen. */
export function Facts({
  items,
  className = "",
}: {
  items: { label: string; value: ReactNode; hint?: string }[];
  className?: string;
}) {
  return (
    <dl className={`divide-y divide-line ${className}`}>
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3.5 first:pt-0 last:pb-0"
        >
          <dt className="text-sm text-slate">{item.label}</dt>
          <dd className="min-w-0 text-right font-medium break-words">
            {item.value}
            {item.hint ? (
              <span className="mt-0.5 block text-sm font-normal text-slate">
                {item.hint}
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* =========================================================================
   Money
   ========================================================================= */

/**
 * An amount with its cents set smaller and lighter, the way a price tag
 * does it: the euros are what is read, the cents are what is checked.
 * `hideable` lets the "hide balances" preference blur it in place.
 */
export function Amount({
  cents,
  size = "md",
  signed = false,
  hideable = false,
  className = "",
}: {
  cents: number;
  size?: "sm" | "md" | "lg" | "xl";
  signed?: boolean;
  hideable?: boolean;
  className?: string;
}) {
  const { negative, whole, fraction } = moneyParts(cents);
  const sign = signed ? (cents > 0 ? "+" : "") : negative ? "−" : "";
  const sizing = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-[clamp(1.5rem,1.2rem+1.2vw,2rem)] leading-none tracking-[-0.02em]",
    xl: "text-[clamp(2.75rem,1.6rem+3.6vw,4rem)] leading-[0.95] tracking-[-0.035em]",
  }[size];
  const fractionSize =
    size === "xl"
      ? "text-[0.42em]"
      : size === "lg"
        ? "text-[0.55em]"
        : "text-[0.86em]";
  return (
    <span
      className={`tnum inline-flex items-baseline font-medium whitespace-nowrap ${hideable ? "hideable" : ""} ${sizing} ${className}`}
    >
      {sign}
      {whole}
      <span
        className={`${fractionSize} ${size === "xl" || size === "lg" ? "ml-[0.06em] self-start pt-[0.18em] opacity-60" : "opacity-70"}`}
      >
        .{fraction}
      </span>
    </span>
  );
}

/**
 * A figure that counts up from zero on first paint and eases between
 * values after that. Money screens are opened to read one number, so it
 * runs once, fast, and not at all for anyone who has asked for less
 * motion. It works in cents, so the cents never jitter past the euros.
 */
export function CountUp({
  cents,
  duration = 900,
  ...rest
}: Omit<Parameters<typeof Amount>[0], "cents"> & {
  cents: number;
  duration?: number;
}) {
  const [shown, setShown] = useState(cents);
  const from = useRef<number | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const start = from.current ?? 0;
    from.current = cents;
    if (reduced || start === cents) {
      setShown(cents);
      return;
    }
    let frame = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      setShown(Math.round(start + (cents - start) * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [cents, duration]);

  return <Amount cents={shown} {...rest} />;
}

/* =========================================================================
   Status
   ========================================================================= */

const pillTones = {
  neutral: "bg-ink/[0.06] text-ink-soft",
  credit: "bg-mint text-credit",
  caution: "bg-butter text-caution",
  alert: "bg-blush text-alert",
  info: "bg-sky text-link",
  ink: "bg-ink text-canvas",
} as const;

/**
 * A state, in words, on the tint that means it. `waiting` breathes the
 * pill for things that are in motion on our side.
 */
export function StatusPill({
  children,
  tone = "neutral",
  waiting = false,
}: {
  children: ReactNode;
  tone?: keyof typeof pillTones;
  waiting?: boolean;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-pill px-2.5 py-1 text-[0.8125rem] leading-none font-medium ${pillTones[tone]} ${waiting ? "waiting-pill" : ""}`}
    >
      {children}
    </span>
  );
}

/* =========================================================================
   Loading, empty, error
   ========================================================================= */

export function Skeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      style={style}
      className={`skeleton block ${className}`}
    />
  );
}

/**
 * Empty is a state, not an absence. Instead of an illustration, the one
 * word the screen is about sits oversized in the ghost-watermark
 * treatment behind a sentence that says what to do next.
 */
export function EmptyState({
  word,
  title,
  body,
  action,
}: {
  word: string;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="relative flex flex-col items-center overflow-hidden px-4 py-12 text-center">
      <span
        aria-hidden="true"
        className="pointer-events-none mb-[-0.34em] block select-none text-[clamp(3rem,12vw,6.5rem)] leading-none font-medium tracking-[-0.04em] text-ink/[0.07]"
      >
        {word}
      </span>
      <p className="text-h3">{title}</p>
      {body ? <p className="measure-tight mt-2 text-slate">{body}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const t = useT();
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-btn bg-blush/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-alert">{message}</p>
      {onRetry ? (
        <Action size="sm" tone="outline" onClick={onRetry}>
          {t("ui.tryAgain")}
        </Action>
      ) : null}
    </div>
  );
}

/* =========================================================================
   Forms
   ========================================================================= */

/**
 * Label, control, then hint or error in one place under it. The error
 * replaces the hint rather than stacking with it, and it is announced.
 */
export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
  optional = false,
  className = "",
  counter,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  htmlFor: string;
  optional?: boolean;
  className?: string;
  counter?: string;
}) {
  const t = useT();
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
          {optional ? (
            <span className="font-normal text-slate">
              {" "}
              {t("ui.optional")}
            </span>
          ) : null}
        </label>
        {counter ? (
          <span className="tnum text-sm text-slate">{counter}</span>
        ) : null}
      </div>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm text-alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-sm text-slate">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Inputs are inset rather than raised: a shade darker than the surface
 * they sit on, so "type here" is said by the fill and the border can
 * stay a hairline. Focus draws the ink border in rather than adding a
 * glow around it.
 */
export const inputClass =
  "w-full min-h-12 rounded-btn border border-ink/15 bg-canvas/70 px-4 text-base text-ink placeholder:text-slate/70 transition-[border-color,background-color] duration-200 hover:border-ink/30 focus:border-ink focus:bg-lifted focus:outline-none aria-[invalid=true]:border-alert disabled:opacity-50";

export const TextInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(function TextInput({ className = "", invalid, ...rest }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={`${inputClass} ${className}`}
      {...rest}
    />
  );
});

export function Textarea({
  className = "",
  invalid,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={`${inputClass} min-h-32 resize-y py-3 leading-relaxed ${className}`}
      {...rest}
    />
  );
}

export function Select({
  className = "",
  invalid,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <select
        aria-invalid={invalid || undefined}
        className={`${inputClass} appearance-none pr-11 ${className}`}
        {...rest}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        width="12"
        height="8"
        viewBox="0 0 10 6"
        fill="none"
        className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate"
      >
        <path
          d="M1 1l4 4 4-4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/**
 * Money is typed in whole units and handed back in cents. The currency
 * mark is part of the field rather than the label, and the figure is set
 * large: it is the one number on a payment screen that must not be
 * misread.
 */
export function MoneyInput({
  id,
  value,
  onChange,
  invalid,
  describedBy,
  size = "lg",
  autoFocus,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  size?: "md" | "lg";
  autoFocus?: boolean;
}) {
  return (
    <div
      className={`money-field group flex items-baseline gap-1 rounded-btn border border-ink/15 bg-canvas/70 px-4 transition-[border-color,background-color] duration-200 focus-within:border-ink focus-within:bg-lifted hover:border-ink/30 ${invalid ? "border-alert" : ""} ${size === "lg" ? "py-3" : "py-2"}`}
    >
      <span
        aria-hidden="true"
        className={`font-medium text-slate ${size === "lg" ? "text-[2rem] leading-none" : "text-lg"}`}
      >
        {CURRENCY_SYMBOL}
      </span>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder="0.00"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        value={value}
        onChange={(e) => {
          // Digits and one point, two places; anything else never lands
          const next = e.target.value.replace(/[^\d.]/g, "");
          if (/^\d{0,7}(\.\d{0,2})?$/.test(next)) onChange(next);
        }}
        className={`tnum w-full min-w-0 bg-transparent font-medium tracking-[-0.02em] placeholder:text-dust focus:outline-none ${size === "lg" ? "text-[2rem] leading-none" : "text-lg"}`}
      />
    </div>
  );
}

/**
 * An IBAN, typed straight through with the spaces arriving on their own
 * and backspace going through them. It is uppercased as it is entered,
 * because nobody types "pt50" and expects to be told off for it.
 *
 * Whatever this does is convenience. The authoritative check is the
 * server's and the provider's, and a structurally valid IBAN is never
 * evidence that an account exists — that is what the name check is for.
 */
export function IbanInput({
  id,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (iban: string) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  return (
    <TextInput
      id={id}
      autoComplete="off"
      spellCheck={false}
      placeholder="PT50 0000 0000 0000 0000 0000 0"
      value={formatIban(value)}
      invalid={invalid}
      aria-describedby={describedBy}
      onChange={(e) =>
        onChange(
          e.target.value
            .replace(/[^A-Za-z0-9]/g, "")
            .toUpperCase()
            .slice(0, 25),
        )
      }
      className="tnum tracking-[0.06em]"
    />
  );
}

export function DigitsInput({
  id,
  value,
  onChange,
  length,
  invalid,
  describedBy,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (digits: string) => void;
  length: number;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
}) {
  return (
    <TextInput
      id={id}
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      value={value}
      invalid={invalid}
      aria-describedby={describedBy}
      onChange={(e) =>
        onChange(e.target.value.replace(/\D/g, "").slice(0, length))
      }
      className="tnum tracking-[0.08em]"
    />
  );
}

/** An on/off control that is a real switch to assistive tech. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
  busy,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-busy={busy || undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="tap -m-1.5 inline-flex shrink-0 items-center justify-center p-1.5 disabled:opacity-45"
    >
      <span
        className={`switch-track relative inline-flex h-7 w-12 items-center rounded-pill ${checked ? "bg-ink" : "bg-ink/15"}`}
      >
        <span
          className={`switch-knob absolute left-1 size-5 rounded-full bg-lifted ${checked ? "translate-x-5" : ""} ${busy ? "animate-pulse" : ""}`}
        />
      </span>
    </button>
  );
}

/**
 * A choice made by picking a card rather than a dot, for the handful of
 * decisions that deserve a sentence of explanation each.
 */
export function ChoiceCards<T extends string>({
  name,
  value,
  onChange,
  options,
  columns = 2,
}: {
  name: string;
  value: T | null;
  onChange: (value: T) => void;
  options: { value: T; label: string; body?: string; icon?: ReactNode }[];
  columns?: 1 | 2 | 3;
}) {
  const cols =
    columns === 1 ? "" : columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2";
  return (
    <div role="radiogroup" className={`grid gap-3 ${cols}`}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <label
            key={option.value}
            className={`group relative flex cursor-pointer gap-3 rounded-btn border-[1.5px] px-4 py-3.5 transition-[border-color,background-color] duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-deep ${
              selected
                ? "border-ink bg-lifted"
                : "border-ink/12 hover:border-ink/35"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={selected}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.icon ? (
              <span className="mt-0.5 shrink-0 text-ink-soft">
                {option.icon}
              </span>
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{option.label}</span>
              {option.body ? (
                <span className="mt-0.5 block text-sm text-slate">
                  {option.body}
                </span>
              ) : null}
            </span>
            <span
              aria-hidden="true"
              className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-200 ${selected ? "border-ink bg-ink text-canvas" : "border-ink/25"}`}
            >
              <Check
                className={`size-3 transition-[opacity,scale] duration-200 ${selected ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
                strokeWidth={3}
              />
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function Checkbox({
  checked,
  onChange,
  children,
  id,
  tone = "ink",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  children: ReactNode;
  id?: string;
  tone?: "ink" | "signal";
}) {
  const auto = useId();
  const inputId = id ?? auto;
  const fill =
    tone === "signal"
      ? "peer-checked:border-signal peer-checked:bg-signal"
      : "peer-checked:border-ink peer-checked:bg-ink";
  return (
    <label htmlFor={inputId} className="flex cursor-pointer items-start gap-3">
      <span className="relative mt-0.5 flex">
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`flex size-5 items-center justify-center rounded-[6px] border-[1.5px] border-ink/30 text-canvas transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-deep ${fill}`}
        >
          <Check
            className={`size-3.5 transition-[opacity,scale] duration-200 ${checked ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
            strokeWidth={3}
          />
        </span>
      </span>
      <span className="text-sm leading-relaxed">{children}</span>
    </label>
  );
}

/* =========================================================================
   Small utilities
   ========================================================================= */

/**
 * Copy to clipboard, with the glyph turning into a tick in place for a
 * moment. The words change too, for screen readers and for anyone who
 * missed the icon.
 */
export function CopyButton({
  value,
  label,
  className = "",
  tone = "line",
}: {
  value: string;
  label: string;
  className?: string;
  tone?: "line" | "canvas";
}) {
  const [copied, setCopied] = useState(false);
  const t = useT();
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  const colour =
    tone === "canvas"
      ? "text-canvas/80 hover:bg-canvas/10 hover:text-canvas"
      : "text-slate hover:bg-ink/[0.06] hover:text-ink";
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        } catch {
          // Clipboard blocked; the value is still on screen to select
        }
      }}
      aria-label={copied ? t("ui.copied", { label }) : t("ui.copy", { label })}
      className={`tap -m-2 inline-flex items-center justify-center rounded-full p-2 transition-colors duration-200 ${colour} ${className}`}
    >
      <span
        data-on={copied}
        className="swap-icon relative grid size-4 [&>*]:col-start-1 [&>*]:row-start-1"
      >
        <Copy aria-hidden="true" className="size-4" strokeWidth={1.75} />
        <Check
          aria-hidden="true"
          className="size-4 text-credit"
          strokeWidth={2.5}
        />
      </span>
      <span aria-live="polite" className="sr-only">
        {copied ? t("ui.copiedShort") : ""}
      </span>
    </button>
  );
}

/**
 * Progress as a ring: the guide's circular portrait, for a pot. Drawn
 * from empty as it arrives; see `.ring-fill`.
 */
export function ProgressRing({
  value,
  size = 88,
  stroke = 5,
  children,
  className = "",
  delay = 120,
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  className?: string;
  delay?: number;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const r = (size - stroke) / 2;
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.12}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          pathLength={1}
          data-shown={shown}
          className="ring-fill"
          style={
            {
              "--ring": Math.max(0, Math.min(1, value)),
              "--ring-delay": `${delay}ms`,
            } as CSSProperties
          }
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}

/** A horizontal measure, grown from the left when it arrives. */
export function Bar({
  value,
  index = 0,
  tone = "bg-ink",
}: {
  value: number;
  index?: number;
  tone?: string;
}) {
  return (
    <span className="block h-2 overflow-hidden rounded-pill bg-ink/[0.07]">
      <span
        className={`bar-fill block h-full rounded-pill ${tone}`}
        style={
          {
            "--fill": Math.max(0.015, Math.min(1, value)),
            "--i": index,
          } as CSSProperties
        }
      />
    </span>
  );
}

/**
 * A segmented control: the header's section switcher, reused. The filled
 * segment is one surface that travels to the chosen option, measured
 * because the labels are different widths. Options are links when each
 * is its own page (so they are real navigation, with history), buttons
 * when they only filter what is on screen.
 *
 * The content under it does not animate on a switch; the thumb moving is
 * the whole of the feedback. Something switched this often should not
 * make anyone wait to read.
 */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
  label,
  className = "",
}: {
  items: { value: T; label: string; href?: string; count?: number }[];
  value: T;
  onChange?: (value: T) => void;
  label: string;
  className?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const active = el.querySelector<HTMLElement>('[data-selected="true"]');
      if (active) setThumb({ x: active.offsetLeft, w: active.offsetWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => observer.disconnect();
  }, [value]);

  const itemClass = (selected: boolean) =>
    `tap relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-pill px-4 text-sm font-medium tracking-[-0.01em] transition-colors duration-200 ${selected ? "text-canvas" : "text-ink-soft hover:text-ink"}`;

  return (
    <div className={`-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 ${className}`}>
      <div
        ref={track}
        role={items[0]?.href ? undefined : "tablist"}
        aria-label={label}
        className="relative inline-flex rounded-pill bg-lifted p-1"
      >
        <span
          aria-hidden="true"
          data-ready={thumb !== null}
          style={
            {
              "--switch-x": `${thumb?.x ?? 0}px`,
              "--switch-w": `${thumb?.w ?? 0}px`,
              top: "0.25rem",
              bottom: "0.25rem",
            } as CSSProperties
          }
          className="switch-thumb bg-ink"
        />
        {items.map((item) => {
          const selected = item.value === value;
          const inner = (
            <>
              {item.label}
              {item.count ? (
                <span
                  className={`tnum rounded-pill px-1.5 text-xs leading-5 ${selected ? "bg-canvas/20" : "bg-ink/[0.07]"}`}
                >
                  {item.count}
                </span>
              ) : null}
            </>
          );
          return item.href ? (
            <Link
              key={item.value}
              href={item.href}
              data-selected={selected}
              aria-current={selected ? "page" : undefined}
              className={itemClass(selected)}
            >
              {inner}
            </Link>
          ) : (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={selected}
              data-selected={selected}
              onClick={() => onChange?.(item.value)}
              className={itemClass(selected)}
            >
              {inner}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Watches for the first paint, for things that animate on arrival. */
export function useShown() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return shown;
}

/** Re-renders on an interval while the tab is visible, for live figures. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => {
      if (document.visibilityState === "visible") setNow(Date.now());
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
