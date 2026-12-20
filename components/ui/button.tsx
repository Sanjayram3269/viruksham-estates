import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ButtonProps, ButtonVariant } from "@/types/ui";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--forest)] text-[var(--cream)] hover:bg-[var(--forest-deep)] focus-visible:ring-2 focus-visible:ring-[var(--bronze)] focus-visible:ring-offset-2",
  secondary:
    "bg-[var(--sand)] text-[var(--forest-deep)] hover:bg-[var(--stone)] focus-visible:ring-2 focus-visible:ring-[var(--bronze)] focus-visible:ring-offset-2",
  outline:
    "border border-[var(--line)] bg-transparent text-[var(--charcoal)] hover:border-[var(--bronze)] hover:text-[var(--bronze)] focus-visible:ring-2 focus-visible:ring-[var(--bronze)] focus-visible:ring-offset-2",
  ghost:
    "bg-transparent text-[var(--forest)] hover:text-[var(--bronze)] focus-visible:ring-2 focus-visible:ring-[var(--bronze)] focus-visible:ring-offset-2",
  destructive:
    "bg-red-700 text-white hover:bg-red-600 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2",
};

export const Button = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  ({ className, variant = "primary", disabled, href, children, ...props }, ref) => {
    const baseClasses = cn(
      "btn-editorial cursor-pointer focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
      variantStyles[variant],
      className
    );

    if (href) {
      return (
        <Link
          href={href}
          ref={ref as React.Ref<HTMLAnchorElement>}
          className={baseClasses}
          {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {children}
        </Link>
      );
    }

    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        disabled={disabled}
        className={baseClasses}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
