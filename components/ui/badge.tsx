import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 shadow-sm",
  {
    variants: {
      variant: {
        default:
          "border-transparent gradient-primary text-white shadow-md hover:shadow-lg",
        secondary:
          "border-transparent gradient-secondary text-white shadow-md hover:shadow-lg",
        accent:
          "border-transparent gradient-accent text-white shadow-md hover:shadow-lg",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground shadow-md hover:shadow-lg",
        success:
          "border-transparent gradient-success text-white shadow-md hover:shadow-lg",
        warning:
          "border-transparent gradient-warning text-white shadow-md hover:shadow-lg",
        outline: "text-foreground border-2 border-foreground/30 bg-background hover:bg-muted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
