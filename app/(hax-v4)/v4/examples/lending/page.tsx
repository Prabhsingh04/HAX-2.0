import type { Metadata } from "next";
import { LendingApp } from "@/components/hax/v6/examples/lending/LendingApp";

// An example app built from HAX components and patterns: Fabrikam Bank's business-lending desk
// (components/hax/v6/examples/lending), served at /v4 on the combined deploy. A full-screen app,
// so no site header or footer.
export const metadata: Metadata = {
  title: "Lending desk · Fintech example · HAX v4",
  description: "A small-business lending desk built from HAX components: three AI agents underwrite loans, show where they disagree, and a credit officer makes every decision.",
};

export default function Page() {
  return <LendingApp />;
}
