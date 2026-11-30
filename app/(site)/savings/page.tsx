import type { Metadata } from "next";
import { PageContent } from "./content";

export const metadata: Metadata = {
  title: "Savings",
  description:
    "Caixa de Crédito savings: 4.30% AER variable on instant access, pots that fill on payday, and no penalty for taking your money out.",
};

export default function SavingsPage() {
  return <PageContent />;
}
