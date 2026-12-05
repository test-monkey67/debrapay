"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  X,
} from "lucide-react";
import { useT } from "@/lib/i18n";

type Tone = "success" | "error" | "info";

type ToastItem = {
  id: number;
  tone: Tone;
  title: string;
  body?: string;
  ms: number;
  leaving?: boolean;
  action?: { label: string; onClick: () => void };
};

type ToastApi = {
  success: (title: string, body?: string, action?: ToastItem["action"]) => void;
  error: (title: string, body?: string) => void;
  info: (title: string, body?: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const icons = {
  success: (
    <CircleCheck
      aria-hidden="true"
      className="size-5 text-credit"
      strokeWidth={1.75}
    />
  ),
  error: (
    <CircleAlert
      aria-hidden="true"
      className="size-5 text-alert"
      strokeWidth={1.75}
    />
  ),
  info: (
    <Info aria-hidden="true" className="size-5 text-link" strokeWidth={1.75} />
  ),
};

/**
 * Toasts rise from the bottom edge and stack upward, three at most:
 * a fourth pushes the oldest out rather than growing a tower. Each has
 * a clock that runs down along its foot and stops while hovered, and
 * errors stay twice as long, since those are the ones that get read
 * twice.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const tr = useT();
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setItems((all) =>
      all.map((t) => (t.id === id ? { ...t, leaving: true } : t)),
    );
    setTimeout(() => setItems((all) => all.filter((t) => t.id !== id)), 200);
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const push = useCallback(
    (item: Omit<ToastItem, "id">) => {
      const id = ++seq.current;
      setItems((all) => [...all.slice(-2), { ...item, id }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), item.ms),
      );
    },
    [dismiss],
  );

  const api = useRef<ToastApi>({
    success: (title, body, action) =>
      push({ tone: "success", title, body, ms: 4500, action }),
    error: (title, body) => push({ tone: "error", title, body, ms: 9000 }),
    info: (title, body) => push({ tone: "info", title, body, ms: 5000 }),
  });

  return (
    <ToastContext.Provider value={api.current}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 lg:right-6 lg:left-auto lg:items-end"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            data-leaving={t.leaving}
            onMouseEnter={() => {
              const timer = timers.current.get(t.id);
              if (timer) clearTimeout(timer);
            }}
            onMouseLeave={() =>
              timers.current.set(
                t.id,
                setTimeout(() => dismiss(t.id), 2500),
              )
            }
            style={{ "--toast-ms": `${t.ms}ms` } as React.CSSProperties}
            className="toast pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-[22px] bg-lifted text-ink shadow-[var(--shadow-lift)]"
          >
            <div className="flex items-start gap-3 py-3.5 pr-3 pl-4">
              <span className="mt-0.5 shrink-0">{icons[t.tone]}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {t.title}
                </p>
                {t.body ? (
                  <p className="mt-0.5 text-sm text-slate">
                    {t.body}
                  </p>
                ) : null}
                {t.action ? (
                  <button
                    type="button"
                    onClick={() => {
                      t.action?.onClick();
                      dismiss(t.id);
                    }}
                    className="mt-2 text-sm font-medium underline underline-offset-4 hover:text-accent-deep"
                  >
                    {t.action.label}
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label={tr("ui.dismiss")}
                className="-m-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-slate transition-colors hover:bg-ink/[0.06]"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </button>
            </div>
            <span
              aria-hidden="true"
              className="toast-clock absolute inset-x-0 bottom-0 h-0.5 bg-ink/15"
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error("useToast needs ToastProvider above it");
  return toast;
}
