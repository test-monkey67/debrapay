"use client";

import { FeatureUnavailable } from "@/components/app/unavailable";
import { ScreenHeader } from "@/components/app/ui";
import { useCardsFeature } from "@/lib/api/hooks";

/**
 * Cards: the route answers, the feature does not exist. The API's own
 * sentence is shown rather than a card list this app cannot honour:
 * there is no card to freeze, no PIN to change and no limit to set.
 */
export default function CardsPage() {
  const { data, error, isLoading } = useCardsFeature();

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Cards" />
      <FeatureUnavailable
        title="Cards"
        feature={data}
        loading={isLoading}
        error={error}
      >
        Nothing here can freeze a card, change a PIN or set a spending limit,
        because no card exists on the account yet.
      </FeatureUnavailable>
    </main>
  );
}
