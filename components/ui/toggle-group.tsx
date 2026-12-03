"use client";
import * as React from "react";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

// shadcn/ui ToggleGroup (Radix) drawn as the shadcn UI kit's segmented control, "Tabs (segmented) -
// Nova" and "Tab (segmented) - Nova" (Figma Vujkx0XpFRgwipLu8vt1qy, page "Tabs"): a muted track with
// 10 px corners and 3 px padding; 29 px items, 8 px sides, 14 / 20 medium; the chosen item on the
// background colour with a small shadow. Arrow keys move between items (Radix roving focus).
function ToggleGroup({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Root>) {
  return <ToggleGroupPrimitive.Root data-slot="toggle-group" className={cn("inline-flex w-fit max-w-full items-center rounded-lg bg-muted p-[3px]", className)} {...props} />;
}

function ToggleGroupItem({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      className={cn(
        "inline-flex h-[29px] min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2 text-sm font-medium leading-5 text-foreground/70 outline-none transition-[color,box-shadow] hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-sm [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

export { ToggleGroup, ToggleGroupItem };
