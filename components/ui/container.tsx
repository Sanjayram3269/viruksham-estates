import React from "react";
import { cn } from "@/lib/utils";
import { ContainerProps } from "@/types/ui";

export function Container({
  children,
  className,
  as: Component = "div",
  ...props
}: ContainerProps) {
  return (
    <Component
      className={cn("mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12", className)}
      {...props}
    >
      {children}
    </Component>
  );
}
