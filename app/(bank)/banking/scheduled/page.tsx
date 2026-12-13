"use client";

import { FeatureUnavailable } from "@/components/app/unavailable";
import { Panel, ScreenHeader } from "@/components/app/ui";
import { useDirectDebitsFeature, useStandingOrdersFeature } from "@/lib/api/hooks";

/**
 * Scheduled payments. Both lists are placeholder routes, so both screens
 * say so instead of showing an empty "no standing orders" state that
 * would read as "you have none" rather than "this does not exist yet".
 */
export default function ScheduledPage() {
  const standing = useStandingOrdersFeature();
  const debits = useDirectDebitsFeature();

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Scheduled payments" />
      <FeatureUnavailable
        title="Standing orders"
        feature={standing.data}
        loading={standing.isLoading}
        error={standing.error}
      />
      <FeatureUnavailable
        title="Direct debits"
        feature={debits.data}
        loading={debits.isLoading}
        error={debits.error}
      />
      <Panel>
        <p className="text-sm text-slate">
          A one-off payment to another account works today on the Send screen.
        </p>
      </Panel>
    </main>
  );
}
