import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// shadcn/ui Alert in the Nova style, drawn to "Alert - Nova" in the shadcn UI kit (Figma
// Vujkx0XpFRgwipLu8vt1qy, page "Alert"): 10 px corners, a 1 px border on the card colour, 8 / 12 px
// padding, a 16 px icon 12 px from the text, title 14 / 20 medium, description 14 / 20 muted. The
// Error type colours the title and icon. Warning and success follow the same recipe for the patterns.
const alertVariants = cva(
  "relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border bg-card px-3 py-2 text-sm leading-5 has-[>svg]:grid-cols-[1rem_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
  {
    variants: {
      variant: {
        default: "text-card-foreground",
        destructive: "text-destructive *:data-[slot=alert-description]:text-destructive/90",
        warning: "text-warning",
        success: "text-success",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Alert({ className, variant, ...props }: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return <div data-slot="alert" role="alert" className={cn(alertVariants({ variant }), className)} {...props} />;
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-title" className={cn("col-start-2 min-h-4 font-medium", className)} {...props} />;
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-description" className={cn("col-start-2 grid justify-items-start gap-1 text-sm leading-5 text-muted-foreground", className)} {...props} />;
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-action" className={cn("col-start-2 mt-1.5 flex flex-wrap gap-2", className)} {...props} />;
}

export { Alert, AlertTitle, AlertDescription, AlertAction };
