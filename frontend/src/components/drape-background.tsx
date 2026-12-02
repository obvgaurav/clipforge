import { type ReactNode } from "react";

type Props = { children: ReactNode; className?: string; wind?: number; pleat?: number; interactive?: boolean };

export default function DrapeBackground({ children, className = "" }: Props) {
  return (
    <main className={`drape-stage relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-zinc-950 text-zinc-100 ${className}`}>
      <div aria-hidden="true" className="drape-glow pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="drape-folds pointer-events-none absolute inset-0" />
      <div className="relative z-10 w-full">{children}</div>
    </main>
  );
}
