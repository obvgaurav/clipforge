import { useEffect, useState } from "react";

type Props = { labels: string[]; progress: string; intervalMs?: number };

export function LabeledProgressIndicator({ labels, progress, intervalMs = 1800 }: Props) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (labels.length < 2) return;
    const timer = window.setInterval(() => setActive((value) => (value + 1) % labels.length), intervalMs);
    return () => window.clearInterval(timer);
  }, [labels, intervalMs]);
  const amount = Math.max(0, Math.min(100, Number.parseFloat(progress) || 0));
  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between gap-3 text-sm text-zinc-300">
        <span key={active} className="clipforge-progress-label">{labels[active] ?? "Working…"}</span>
        <span className="font-mono text-violet-200">{progress}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div className="clipforge-progress-fill h-full rounded-full" style={{ width: `${amount}%` }} />
      </div>
    </div>
  );
}
