import * as React from "react";
import { cn } from "@/lib/utils";

// shadcn/ui Skeleton (new-york v4): a placeholder block. Pass animate-none for a still placeholder,
// e.g. standing in for content a preview isn't about.
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" className={cn("animate-pulse rounded-md bg-accent", className)} {...props} />;
}

export { Skeleton };
