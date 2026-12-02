import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode };

export function GlowButton({ children, className = "", ...props }: Props) {
  return (
    <button className={`clipforge-glow-button relative inline-flex h-10 items-center justify-center gap-2 overflow-hidden rounded-md px-5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${className}`} {...props}>
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
