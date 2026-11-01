import React from "react";

interface HeroMotionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export function HeroFadeIn({ children, className, delay = 0 }: HeroMotionProps) {
  return (
    <div
      style={{ animationDelay: `${delay}s` }}
      className={`hero-enter ${className || ''}`}
    >
      {children}
    </div>
  );
}
