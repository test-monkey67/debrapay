import type { Metadata } from "next";
import { PageContent } from "./content";

export const metadata: Metadata = {
  title: "Help centre",
  description:
    "Answers to the things people ask Debrapay most, how to reach us, and what to do if something has gone wrong.",
};

export default function HelpPage() {
  return <PageContent />;
}
