type Props = { labels: string[]; progress: string; intervalMs?: number };

export function LabeledProgressIndicator({ labels, progress }: Props) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>{labels[0] ?? "Working…"}</span>
      <span className="font-mono">{progress}</span>
    </div>
  );
}
