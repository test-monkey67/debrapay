import type { Metadata } from "next";
import { PageContent } from "./content";

export const metadata: Metadata = {
  title: "Business account",
  description:
    "A Caixa de Crédito business account for sole traders and limited companies: invoicing, payroll, and a working-capital line decided in five working days.",
};

export default function BusinessAccountPage() {
  return <PageContent />;
}
