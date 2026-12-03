import * as React from "react";
import { Slot as SlotPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

// shadcn/ui Card in the Nova style, drawn to "Card - Nova" in the shadcn UI kit (Figma
// Vujkx0XpFRgwipLu8vt1qy, page "Card"): 14 px corners, a 1 px border and no shadow, 16 px sections
// with 8 px gaps (12 px when size="sm"), title 16 / 24 semibold, description 14 / 20 muted. A footer
// is the kit's "Background" section: muted, with a top border.
// asChild draws the card on its child (a section, article or form), keeping that element's meaning
function Card({ className, size = "default", asChild = false, ...props }: React.ComponentProps<"div"> & { size?: "default" | "sm"; asChild?: boolean }) {
  const Comp = asChild ? SlotPrimitive.Slot : "div";
  return (
    <Comp
      data-slot="card"
      data-size={size}
      className={cn("group/card flex flex-col gap-4 overflow-hidden rounded-xl border bg-card py-4 text-sm text-card-foreground has-[>[data-slot=card-footer]]:pb-0 data-[size=sm]:gap-3 data-[size=sm]:py-3 data-[size=sm]:has-[>[data-slot=card-footer]]:pb-0", className)}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn("grid auto-rows-min items-start gap-0.5 px-4 group-data-[size=sm]/card:px-3 has-[>[data-slot=card-action]]:grid-cols-[1fr_auto] [.border-b]:pb-4", className)}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-title" className={cn("text-base font-semibold leading-6", className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-description" className={cn("text-sm leading-5 text-muted-foreground", className)} {...props} />;
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-action" className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-4 group-data-[size=sm]/card:px-3", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex items-center gap-2 border-t bg-muted/50 p-4 group-data-[size=sm]/card:p-3", className)} {...props} />;
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent };
