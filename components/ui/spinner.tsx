import * as React from "react";
import { LoaderCircle as Loader2Icon } from "@/components/hax/v6/ds/icons";
import { cn } from "@/lib/utils";

// shadcn/ui Spinner (new-york v4)
function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return <Loader2Icon role="status" aria-label="Loading" className={cn("size-4 animate-spin", className)} {...props} />;
}

export { Spinner };
