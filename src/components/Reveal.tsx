"use client";

import type { ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  once?: boolean;
}

export default function Reveal({
  children,
  className,
}: RevealProps) {
  return <div className={className}>{children}</div>;
}
