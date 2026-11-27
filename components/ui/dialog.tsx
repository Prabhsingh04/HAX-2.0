"use client";
import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

// shadcn/ui Dialog's look and parts (new-york v4) on a native <dialog> opened with showModal(). A
// portal would move the content out of the shadcn stage and lose its scoped utilities
// ([data-ds="shadcn"]); the native element stays in place in the DOM but renders in the top layer,
// so it sits above the site's sticky header, traps focus, closes on Escape and returns focus to
// the control that opened it. Clicking the backdrop closes it too.
type DialogProps = Omit<React.ComponentProps<"dialog">, "open"> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Hide the close button in the top corner. */
  hideClose?: boolean;
};

function Dialog({ open, onOpenChange, hideClose, className, children, ...props }: DialogProps) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      data-slot="dialog"
      onClose={() => onOpenChange(false)}
      onClick={(e) => { if (e.target === e.currentTarget) onOpenChange(false); }}
      className={cn("m-auto w-[min(calc(100vw-2rem),32rem)] rounded-lg border bg-background p-0 text-foreground shadow-lg backdrop:bg-black/50", className)}
      {...props}
    >
      {open && (
        <div className="relative grid gap-4 p-6">
          {children}
          {!hideClose && (
            <button type="button" onClick={() => onOpenChange(false)} className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 [&_svg]:size-4">
              <X aria-hidden />
              <span className="sr-only">Close</span>
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-header" className={cn("flex flex-col gap-2 pr-6 text-left", className)} {...props} />;
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-footer" className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props} />;
}

function DialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="dialog-title" className={cn("text-lg font-semibold leading-none", className)} {...props} />;
}

function DialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="dialog-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export { Dialog, DialogHeader, DialogFooter, DialogTitle, DialogDescription };
