import type { Metadata } from "next";
import { PageContent } from "./content";

export const metadata: Metadata = {
  title: "Current account",
  description:
    "The Caixa de Crédito current account: no monthly fee, no charge for spending abroad, and categorised spending you can actually read.",
};

export default function CurrentAccountPage() {
  return <PageContent />;
}
