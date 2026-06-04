import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-garage-bg text-garage-text border border-garage-border",
        primary: "bg-garage-accent/10 text-garage-accent border border-garage-accent/20",
        success: "bg-garage-success/10 text-garage-success border border-garage-success/20",
        warning: "bg-garage-warning/10 text-garage-warning border border-garage-warning/20",
        danger: "bg-garage-danger/10 text-garage-danger border border-garage-danger/20",
        info: "bg-garage-info/10 text-garage-info border border-garage-info/20",
        outline: "border border-garage-border text-garage-muted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
