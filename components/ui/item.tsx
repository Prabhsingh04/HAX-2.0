import * as React from "react";
import { Slot as SlotPrimitive } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// shadcn/ui Item in the Nova style, drawn to "Item - Nova" in the shadcn UI kit (Figma
// Vujkx0XpFRgwipLu8vt1qy, page "Item"): a row of media, content and actions with 10 px corners;
// default 10 / 12 px padding and 16 px gaps, small 8 / 10 and 8. Outline adds the border, muted the
// muted fill. Title 14 / 20 medium, description 14 / 20 muted (12 / 16 in extra small).
const itemVariants = cva(
  "group/item flex flex-wrap items-center rounded-lg border border-transparent text-sm leading-5 outline-none transition-colors [a]:hover:bg-muted focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
  {
    variants: {
      variant: { default: "bg-transparent", outline: "border-border", muted: "bg-muted" },
      size: { default: "gap-4 px-3 py-2.5", sm: "gap-2 px-2.5 py-2", xs: "gap-2 px-2.5 py-2" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Item({ className, variant, size, asChild = false, ...props }: React.ComponentProps<"div"> & VariantProps<typeof itemVariants> & { asChild?: boolean }) {
  const Comp = asChild ? SlotPrimitive.Slot : "div";
  return <Comp data-slot="item" data-variant={variant ?? "default"} data-size={size ?? "default"} className={cn(itemVariants({ variant, size, className }))} {...props} />;
}

function ItemGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div role="list" data-slot="item-group" className={cn("group/item-group flex flex-col gap-2", className)} {...props} />;
}

function ItemMedia({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-media" className={cn("flex shrink-0 items-center justify-center self-start [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4", className)} {...props} />;
}

function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-content" className={cn("flex min-w-0 flex-1 flex-col gap-1", className)} {...props} />;
}

function ItemTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-title" className={cn("flex w-fit items-center gap-2 text-sm font-medium leading-5", className)} {...props} />;
}

function ItemDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="item-description" className={cn("text-sm font-normal leading-5 text-muted-foreground group-data-[size=xs]/item:text-xs group-data-[size=xs]/item:leading-4", className)} {...props} />;
}

function ItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-actions" className={cn("flex items-center gap-2", className)} {...props} />;
}

function ItemFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-footer" className={cn("flex basis-full items-center justify-between gap-2", className)} {...props} />;
}

export { Item, ItemGroup, ItemMedia, ItemContent, ItemTitle, ItemDescription, ItemActions, ItemFooter };
