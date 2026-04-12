import type { HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

export function Card({ className = "", children, ...props }: CardProps) {
  return (
    <div
      className={`rounded-[28px] border border-line/80 bg-white/85 p-6 shadow-glow backdrop-blur ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
