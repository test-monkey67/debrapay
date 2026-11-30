import type { Metadata } from "next";
import { PageContent } from "./content";

export const metadata: Metadata = {
  title: "Investments",
  description:
    "Invest from €1 in a small range of funds, held in euro. Capital at risk.",
};

export default function InvestmentsPage() {
  return <PageContent />;
}
