import type { Metadata } from "next";
import { FintechApp } from "@/components/hax/v6/examples/fintech/FintechApp";

// An example app built from HAX components and patterns: Northwind Pay's disputes desk
// (components/hax/v6/examples/fintech), served at /v4 on the combined deploy. A full-screen app,
// so no site header or footer.
export const metadata: Metadata = {
  title: "Disputes desk · Fintech example · HAX v4",
  description: "A fintech disputes desk built from HAX components: an AI agent investigates a duplicate charge and asks before refunding it.",
};

export default function Page() {
  return <FintechApp />;
}
