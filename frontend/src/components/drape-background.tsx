import type { HTMLAttributes, ReactNode } from "react";

type Props = HTMLAttributes<HTMLDivElement> & { children: ReactNode };

export default function DrapeBackground({ children, className = "", ...props }: Props) {
  return (
    <main className={`relative flex w-full overflow-hidden bg-background text-foreground ${className}`} {...props}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.16),transparent_55%)]" />
      {children}
    </main>
  );
}
