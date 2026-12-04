import { notFound } from "next/navigation";

// The contact page (a scoping-call form) is off the public site (Marc, 3 Dec): its links are gone
// and the address returns not found.
export default function Page() {
  notFound();
}
