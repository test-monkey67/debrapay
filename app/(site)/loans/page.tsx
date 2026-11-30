import type { Metadata } from "next";
import { PageContent } from "./content";

export const metadata: Metadata = {
  title: "Loans",
  description:
    "Caixa de Crédito personal loans from €1,000 to €25,000. See your real rate with a soft check that does not mark your credit file.",
};

export default function LoansPage() {
  return <PageContent />;
}
