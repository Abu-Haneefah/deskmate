import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary: "bg-ink text-white hover:bg-deep-ink shadow-[0_1px_2px_rgba(23,21,59,0.12)]",
        copper: "bg-copper text-white hover:bg-secondary shadow-[0_1px_2px_rgba(147,74,36,0.18)]",
        outline:
          "border border-outline-variant bg-surface-lowest text-ink hover:bg-surface-low",
        ghost: "text-ink hover:bg-surface-low",
        darkGhost: "text-ivory/80 hover:bg-white/10 hover:text-ivory",
        danger: "bg-error text-white hover:bg-error/90",
      },
      size: {
        sm: "h-9 px-3.5 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-sm",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
