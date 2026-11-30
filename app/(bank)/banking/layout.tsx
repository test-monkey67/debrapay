import type { Metadata } from "next";
import { AppShell } from "@/components/app/shell";

export const metadata: Metadata = {
  title: {
    default: "Online banking",
    template: "%s | Caixa de Crédito online banking",
  },
  // Signed-in screens have nothing to offer a crawler, and a search
  // result that lands on a sign-in redirect is a broken promise.
  robots: { index: false, follow: false },
};

export default function BankingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AppShell>{children}</AppShell>;
}
