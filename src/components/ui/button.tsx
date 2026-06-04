import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-[#d97706] text-[#ffffff] hover:bg-[#b45309] shadow-sm",
        destructive:
          "bg-[#dc2626] text-[#ffffff] hover:bg-[#b91c1c] shadow-sm",
        outline:
          "border border-[#e5e3df] bg-[#ffffff] hover:bg-[#f5f3ef] text-[#1f2937]",
        secondary:
          "bg-[#2a2a2e] text-[#d1d5db] hover:bg-[#3a3a3e] shadow-sm",
        ghost:
          "hover:bg-[#f5f3ef] text-[#1f2937]",
        link:
          "text-[#d97706] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-6",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
