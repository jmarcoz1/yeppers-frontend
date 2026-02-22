import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils/cn";

const badgeVariants = cva("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", {
  variants: {
    variant: {
      default: "border-transparent bg-primary text-primary-foreground",
      neutral: "border-border bg-muted text-foreground",
      success: "border-green-600/20 bg-green-600/10 text-green-700",
      warning: "border-amber-600/20 bg-amber-600/10 text-amber-700",
      danger: "border-red-600/20 bg-red-600/10 text-red-700"
    }
  },
  defaultVariants: {
    variant: "default"
  }
});

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>): JSX.Element {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
