"use client";

import { CircleSlash } from "lucide-react";
import { Panel, PanelHead, Skeleton, StatusPill } from "./ui";
import type { FeatureDocument } from "@/lib/api/hooks";

/**
 * A feature whose routes exist but whose backend does not.
 *
 * Cards, pots, standing orders and direct debits all answer with
 * `featureEnabled: false` and a sentence explaining why. That sentence is
 * shown as it arrived: the screen says what the bank says, and does not
 * dress an empty list up as a working feature.
 */
export function FeatureUnavailable({
  title,
  feature,
  loading,
  error,
  children,
}: {
  title: string;
  feature?: FeatureDocument;
  loading?: boolean;
  error?: unknown;
  /** What will be here, in plain words, when the backend lands. */
  children?: React.ReactNode;
}) {
  if (loading) {
    return (
      <Panel>
        <PanelHead title={title} />
        <Skeleton className="h-24 w-full" />
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHead
        title={title}
        action={
          <StatusPill tone="caution">
            <CircleSlash aria-hidden="true" className="size-4" data-icon="inline-start" />
            Not available yet
          </StatusPill>
        }
      />
      <p className="measure-tight text-slate">
        {feature?.message ??
          (error instanceof Error
            ? error.message
            : "This feature is not enabled on your account yet.")}
      </p>
      {children ? <div className="mt-4 text-sm text-slate">{children}</div> : null}
    </Panel>
  );
}
