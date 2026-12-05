"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ShieldCheck } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import type { Challenge, ChallengeResponse } from "@/lib/bank/types";
import { useT } from "@/lib/i18n";
import { Dialog } from "./overlay";
import { Action } from "./ui";

/**
 * Strong customer authentication, as one call:
 *
 *   const result = await authorise(() => api.post("/v1/payments", body));
 *
 * If the API answers 202 with a challenge, the code dialog opens over the
 * current screen, and the promise resolves with the finished result once
 * the code is accepted, or with null if the customer backs out. If the
 * API completes without one (an exempt payment), the result comes
 * straight back and the dialog never appears. Callers do not need to know
 * which happened.
 */

type Pending = {
  challenge: Challenge;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
};

type Authorise = <T>(start: () => Promise<unknown>) => Promise<T | null>;

const AuthoriseContext = createContext<Authorise | null>(null);

function isChallenge(value: unknown): value is ChallengeResponse<unknown> {
  return Boolean(
    value &&
    typeof value === "object" &&
    (value as { status?: string }).status === "requires_authorisation",
  );
}

export function AuthoriseProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);

  const authorise = useCallback<Authorise>(
    async <T,>(start: () => Promise<unknown>) => {
      const first = await start();
      if (!isChallenge(first)) return first as T;
      return new Promise<T | null>((resolve, reject) => {
        setPending({
          challenge: first.challenge,
          resolve: resolve as (v: unknown) => void,
          reject,
        });
      });
    },
    [],
  );

  return (
    <AuthoriseContext.Provider value={authorise}>
      {children}
      {pending ? (
        <CodeDialog
          key={pending.challenge.id}
          challenge={pending.challenge}
          onDone={(result) => {
            pending.resolve(result);
            setPending(null);
          }}
          onCancel={() => {
            pending.resolve(null);
            setPending(null);
          }}
          onFail={(error) => {
            pending.reject(error);
            setPending(null);
          }}
        />
      ) : null}
    </AuthoriseContext.Provider>
  );
}

export function useAuthorise() {
  const authorise = useContext(AuthoriseContext);
  if (!authorise)
    throw new Error("useAuthorise needs AuthoriseProvider above it");
  return authorise;
}

/* ---- The dialog ------------------------------------------------------- */

function CodeDialog({
  challenge,
  onDone,
  onCancel,
  onFail,
}: {
  challenge: Challenge;
  onDone: (result: unknown) => void;
  onCancel: () => void;
  onFail: (error: unknown) => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(true);
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "wrong" | "done">(
    "idle",
  );
  const [error, setError] = useState<string>();
  const [expiresAt, setExpiresAt] = useState(challenge.expiresAt);
  const [left, setLeft] = useState<number | null>(null);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    const tick = () =>
      setLeft(
        Math.max(
          0,
          Math.round((new Date(expiresAt).getTime() - Date.now()) / 1000),
        ),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const close = useCallback((then: () => void) => {
    setOpen(false);
    // Let the exit play before the owner unmounts us
    setTimeout(then, 260);
  }, []);

  const submit = useCallback(
    async (value: string) => {
      setState("checking");
      setError(undefined);
      try {
        const res = await api.post<{ status: "verified"; result: unknown }>(
          `/v1/challenges/${challenge.id}/verify`,
          { code: value },
        );
        setState("done");
        // Hold on the drawn tick for a beat, so success is seen, not assumed
        setTimeout(() => close(() => onDone(res.result)), 650);
      } catch (e) {
        if (e instanceof ApiError && (e.status === 410 || e.status === 429)) {
          close(() => onFail(e));
          return;
        }
        setState("wrong");
        setError(errorMessage(e));
        setCode("");
      }
    },
    [challenge.id, close, onDone, onFail],
  );

  const expired = left === 0 && state !== "done";
  const mins =
    left === null
      ? ""
      : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  return (
    <Dialog
      open={open}
      onClose={() => close(onCancel)}
      dismissible={state !== "checking" && state !== "done"}
      title={state === "done" ? t("auth.approved") : t("auth.enterCode")}
      width="sm"
      description={
        state === "done" ? null : (
          <>{t("auth.codeSentTo", { destination: challenge.destination })}</>
        )
      }
    >
      {state === "done" ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <svg
            viewBox="0 0 64 64"
            className="tick-draw size-20 text-credit"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="32"
              cy="32"
              r="29"
              stroke="currentColor"
              strokeWidth="2.5"
              pathLength={1}
            />
            <path
              d="M20 33l8 8 16-17"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
            />
          </svg>
          <p className="text-slate">{challenge.purpose}</p>
        </div>
      ) : (
        <>
          {/* What is being approved, in words, next to the code. Dynamic
              linking: the customer sees the amount and payee they are
              authorising, not just a box asking for digits. */}
          <div className="flex items-start gap-3 rounded-btn bg-canvas px-4 py-3">
            {/* <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-credit"
              strokeWidth={1.75}
            /> */}
            <p className="text-sm">
              <span className="block font-medium">{challenge.purpose}</span>
              <span className="text-slate">{t("auth.codeWarning")}</span>
            </p>
          </div>

          <CodeCells
            value={code}
            onChange={(next) => {
              setCode(next);
              if (state === "wrong") setState("idle");
              if (next.length === 6) submit(next);
            }}
            disabled={state === "checking" || expired}
            wrong={state === "wrong"}
          />

          <div className="flex min-h-5 items-center justify-between gap-4 text-sm">
            {error ? (
              <p role="alert" className="text-alert">
                {error}
              </p>
            ) : expired ? (
              <p className="text-alert">{t("auth.expired")}</p>
            ) : (
              <p className="tnum text-slate">
                {left === null ? " " : t("auth.expiresIn", { time: mins })}
              </p>
            )}
            <button
              type="button"
              disabled={resent && !expired}
              onClick={async () => {
                try {
                  const res = await api.post<{ expiresAt: string }>(
                    `/v1/challenges/${challenge.id}/resend`,
                  );
                  setExpiresAt(res.expiresAt);
                  setResent(true);
                  setError(undefined);
                  setState("idle");
                  setCode("");
                } catch (e) {
                  close(() => onFail(e));
                }
              }}
              className="shrink-0 font-medium underline underline-offset-4 transition-colors hover:text-accent-deep disabled:text-slate disabled:no-underline"
            >
              {resent && !expired
                ? t("auth.codeSentAgain")
                : t("auth.sendNewCode")}
            </button>
          </div>

          <Action
            tone="ink"
            busy={state === "checking"}
            disabled={code.length !== 6 || expired}
            onClick={() => submit(code)}
            className="w-full"
          >
            {t("auth.approve")}
          </Action>
        </>
      )}
    </Dialog>
  );
}

/**
 * Six cells over one real input. The input takes the keyboard, paste and
 * the phone's one-time-code autofill; the cells only draw what it holds.
 * One field rather than six keeps paste and autofill working, which six
 * separate inputs break in most browsers.
 */
export function CodeCells({
  value,
  onChange,
  disabled,
  wrong,
  length = 6,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  wrong?: boolean;
  length?: number;
  label?: string;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!disabled) input.current?.focus();
  }, [disabled]);

  return (
    <div
      className={`relative ${wrong ? "shake" : ""}`}
      onClick={() => input.current?.focus()}
    >
      <input
        ref={input}
        aria-label={label ?? t("auth.oneTimeCode")}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d*"
        maxLength={length}
        disabled={disabled}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) =>
          onChange(e.target.value.replace(/\D/g, "").slice(0, length))
        }
        className="absolute inset-0 z-10 w-full cursor-text opacity-0"
      />
      <div
        aria-hidden="true"
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}
      >
        {Array.from({ length }, (_, i) => {
          const char = value[i];
          const active = focused && i === Math.min(value.length, length - 1);
          return (
            <span
              key={i}
              data-filled={Boolean(char)}
              className={`otp-cell tnum flex aspect-[4/5] items-center justify-center rounded-[14px] border-[1.5px] text-2xl font-medium transition-[border-color,background-color] duration-150 ${
                wrong
                  ? "border-alert bg-blush/50"
                  : active
                    ? "border-ink bg-lifted"
                    : char
                      ? "border-ink/30 bg-lifted"
                      : "border-ink/12 bg-canvas"
              }`}
            >
              {char ??
                (active ? (
                  <span className="h-6 w-px animate-pulse bg-ink" />
                ) : (
                  ""
                ))}
            </span>
          );
        })}
      </div>
    </div>
  );
}
