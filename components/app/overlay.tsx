"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { useT } from "@/lib/i18n";
import { Action, Field, IconButton, Textarea, type Tone } from "./ui";

/**
 * Dialogs and sheets on the native <dialog> element. `showModal()` puts
 * it in the top layer, traps focus, makes the page behind inert and
 * closes on Escape, all without a line of it rebuilt here. What this adds
 * is the look, the entrance and exit (see `.dialog` and `.sheet`), and
 * returning focus to whatever opened it.
 *
 * Used for things that are quick and about the screen underneath: move
 * money into a pot, confirm a cancellation, enter a code. Anything with
 * several steps, or worth a link of its own, is a page instead.
 */

/** How many dialogs are open right now, and the page's own inline overflow
 *  to put back once the last one closes. Held at module scope so the count
 *  spans every dialog rather than only the one that opened first. */
let openDialogs = 0;
let pageOverflow = "";

function useNativeDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      opener.current = document.activeElement;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      (opener.current as HTMLElement | null)?.focus?.();
    }
  }, [open]);

  // `showModal()` puts the page behind the panel out of the tab order and
  // makes it inert, but it does not stop it scrolling under a finger, so a
  // sheet dragged up over a page shows that page drifting underneath it.
  // Hold it still for as long as anything is open.
  //
  // Counted rather than a flag: a confirm raised from inside a sheet has to
  // leave the lock in place when it closes first, with the sheet still up.
  useEffect(() => {
    if (!open) return;
    if (openDialogs === 0) {
      pageOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    openDialogs += 1;
    return () => {
      openDialogs -= 1;
      if (openDialogs === 0) document.body.style.overflow = pageOverflow;
    };
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Escape arrives as `cancel`; route it through the owner's state so
    // the dialog is closed by React rather than out from under it.
    const onCancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    dialog.addEventListener("cancel", onCancel);
    return () => dialog.removeEventListener("cancel", onCancel);
  }, [onClose]);

  return ref;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  dismissible = true,
  width = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** False while something is in flight, so it cannot be closed mid-send. */
  dismissible?: boolean;
  width?: "sm" | "md";
}) {
  const t = useT();
  const close = useCallback(() => {
    if (dismissible) onClose();
  }, [dismissible, onClose]);
  const ref = useNativeDialog(open, close);
  const titleId = useId();
  const descId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClick={(event) => {
        // A click that lands on the dialog element itself is a click on
        // the backdrop, since the panel inside covers the rest of it.
        if (event.target === ref.current) close();
      }}
      className={`dialog m-auto w-[calc(100%-2rem)] rounded-[28px] bg-lifted p-0 text-ink shadow-[var(--shadow-lift)] ${width === "sm" ? "max-w-md" : "max-w-lg"}`}
    >
      <div className="flex flex-col gap-5 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h2 id={titleId} className="text-h3">
              {title}
            </h2>
            {description ? (
              <div id={descId} className="text-slate">
                {description}
              </div>
            ) : null}
          </div>
          {dismissible ? (
            <IconButton
              label={t("ui.close")}
              onClick={close}
              className="-mt-1 -mr-2 size-10"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </IconButton>
          ) : null}
        </div>
        {children}
        {footer ? (
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {footer}
          </div>
        ) : null}
      </div>
    </dialog>
  );
}

/**
 * A sheet: a centered modal, on a phone and on a desk. For a short task
 * that keeps the screen it came from dimmed behind it — moving money
 * into a pot, asking to break a fixed rate, entering a code.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  dismissible = true,
  placement = "center",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  dismissible?: boolean;
  /** "bottom" slides up from the screen edge as a drawer; the default stays a centered modal. */
  placement?: "center" | "bottom";
}) {
  const t = useT();
  const close = useCallback(() => {
    if (dismissible) onClose();
  }, [dismissible, onClose]);
  const ref = useNativeDialog(open, close);
  const titleId = useId();
  const drawer = placement === "bottom";

  // Drag the drawer down from its grabber or header to close it. The
  // offset follows the finger with no transition; release past a fifth
  // of its height slides it the rest of the way out before closing,
  // anything less snaps back on the CSS transition.
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef(0);
  const slideTimer = useRef<number | null>(null);

  // A drag left mid-travel, or a close from elsewhere, leaves no offset
  useEffect(() => {
    if (!open) {
      setDragY(0);
      setDragging(false);
    }
    return () => {
      if (slideTimer.current) window.clearTimeout(slideTimer.current);
    };
  }, [open ]);

  const onDragStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drawer || (event.pointerType === "mouse" && event.button !== 0))
      return;
    dragStart.current = event.clientY;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onDragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragY(Math.max(0, event.clientY - dragStart.current));
  };
  const onDragEnd = () => {
    if (!dragging) return;
    const height = ref.current?.getBoundingClientRect().height ?? 0;
    if (dragY > Math.max(80, height * 0.2) && dismissible) {
      setDragging(false);
      setDragY(height);
      slideTimer.current = window.setTimeout(close, 300);
    } else {
      setDragging(false);
      setDragY(0);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
      style={
        drawer && (dragging || dragY > 0)
          ? {
              transform: `translateY(${dragY}px)`,
              transition: dragging ? "none" : undefined,
            }
          : undefined
      }
      className={
        drawer
          ? "sheet sheet-bottom mx-auto mt-auto mb-0 flex max-h-[85dvh] w-full max-w-none flex-col rounded-t-[28px] bg-lifted p-0 text-ink shadow-[var(--shadow-lift)] min-[540px]:max-w-lg [&:not([open])]:hidden"
          : "sheet m-auto w-[calc(100%-2rem)] max-w-lg rounded-[28px] bg-lifted p-0 text-ink shadow-[var(--shadow-lift)] [&:not([open])]:hidden"
      }
    >
      <div
        onPointerDown={drawer ? onDragStart : undefined}
        onPointerMove={drawer ? onDragMove : undefined}
        onPointerUp={drawer ? onDragEnd : undefined}
        onPointerCancel={drawer ? onDragEnd : undefined}
        className={
          drawer
            ? "shrink-0 cursor-grab touch-none select-none active:cursor-grabbing"
            : undefined
        }
      >
        {drawer ? (
          <span
            aria-hidden="true"
            className="flex shrink-0 justify-center pt-3"
          >
            <span className="block h-1 w-10 rounded-full bg-ink/15" />
          </span>
        ) : null}
        <div
          className={
            drawer
              ? "flex shrink-0 items-start justify-between gap-4 px-6 pt-2 pb-2"
              : "flex shrink-0 items-start justify-between gap-4 px-6 pt-5 pb-2 md:px-8 md:pt-8"
          }
        >
          <div className="flex flex-col gap-2">
            <h2 id={titleId} className="text-h3">
              {title}
            </h2>
          </div>
          {dismissible ? (
            <IconButton
              label={t("ui.close")}
              onClick={close}
              className="-mt-1 -mr-2 size-10"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </IconButton>
          ) : null}
        </div>
      </div>
      <div
        className={
          drawer
            ? "min-h-0 flex-1 overflow-y-auto px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] min-[400px]:px-6"
            : "min-h-0 flex-1 overflow-y-auto px-6 py-4 md:px-8"
        }
      >
        {children}
      </div>
      {footer ? (
        <div className="flex shrink-0 flex-col gap-3 border-t border-line px-6 py-5 md:px-8">
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}

/* =========================================================================
   Confirm
   ========================================================================= */

type ConfirmOptions = {
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: Tone;
  /** Ask for a reason, and resolve with it. Required when set. */
  reason?: { label: string; placeholder?: string };
};

type ConfirmResult = { confirmed: boolean; reason?: string };

const ConfirmContext = createContext<
  ((options: ConfirmOptions) => Promise<ConfirmResult>) | null
>(null);

/**
 * `await confirm({...})` from anywhere, so the handler that needs a yes
 * reads top to bottom instead of being split across a state flag and an
 * effect.
 *
 * Confirmation is on the confirm button, never on Enter at the window:
 * with Cancel focused, Enter has to cancel. The copy-trading admin this
 * replaces got that the wrong way round.
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string>();
  const resolver = useRef<((result: ConfirmResult) => void) | null>(null);
  const reasonId = useId();
  const t = useT();

  const confirm = useCallback((next: ConfirmOptions) => {
    setOptions(next);
    setReason("");
    setReasonError(undefined);
    setOpen(true);
    return new Promise<ConfirmResult>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = useCallback((result: ConfirmResult) => {
    setOpen(false);
    resolver.current?.(result);
    resolver.current = null;
  }, []);

  const cancel = useCallback(() => settle({ confirmed: false }), [settle]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog
        open={open}
        onClose={cancel}
        title={options?.title ?? ""}
        description={options?.body}
        width="sm"
        footer={
          <>
            <Action tone="quiet" onClick={cancel} autoFocus>
              {options?.cancelLabel ?? t("confirm.keep")}
            </Action>
            <Action
              tone={options?.tone ?? "ink"}
              onClick={() => {
                if (options?.reason && !reason.trim()) {
                  setReasonError(t("confirm.addReason"));
                  return;
                }
                settle({ confirmed: true, reason: reason.trim() || undefined });
              }}
            >
              {options?.confirmLabel}
            </Action>
          </>
        }
      >
        {options?.reason ? (
          <Field
            label={options.reason.label}
            htmlFor={reasonId}
            error={reasonError}
          >
            <Textarea
              id={reasonId}
              value={reason}
              invalid={Boolean(reasonError)}
              placeholder={options.reason.placeholder}
              onChange={(e) => {
                setReason(e.target.value);
                setReasonError(undefined);
              }}
              className="min-h-24"
            />
          </Field>
        ) : null}
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm needs ConfirmProvider above it");
  return confirm;
}
