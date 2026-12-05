import type { Metadata } from "next";
import { PageContent } from "./content";

export const metadata: Metadata = {
  title: "Premium plans",
  description:
    "Compare Debrapay Standard, Plus and Premium: travel cover, higher limits and interest on your current account balance.",
};

export default function PremiumPage() {
  return <PageContent />;
}
