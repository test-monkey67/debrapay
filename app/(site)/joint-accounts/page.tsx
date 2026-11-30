import type { Metadata } from "next";
import { PageContent } from "./content";

export const metadata: Metadata = {
  title: "Joint accounts",
  description:
    "A Caixa de Crédito joint account for shared bills, kept separate from your own money. Open in minutes, close from the app.",
};

export default function JointAccountsPage() {
  return <PageContent />;
}
