import type { ReactNode } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

export function Panel({
  children,
  className = "",
  bracket = true,
}: {
  children: ReactNode;
  className?: string;
  bracket?: boolean;
}) {
  return (
    <div className={`glass-panel ${bracket ? "hud-border" : ""} ${className}`}>{children}</div>
  );
}

export function PanelHeader({ title, meta }: { title: string; meta?: string }) {
  return (
    <div className="flex items-center justify-between border-b border-outline-variant/40 px-lg py-md">
      <h2 className="font-mono text-sm font-bold uppercase tracking-[0.2em] text-on-surface">
        {title}
      </h2>
      {meta ? (
        <span className="font-mono text-[10px] uppercase tracking-widest text-primary/60">
          {meta}
        </span>
      ) : null}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <span className="h-1 w-8 bg-primary" />
      <span className="font-mono text-xs uppercase tracking-[0.3em] text-primary">{children}</span>
    </div>
  );
}

export function LoadingBlock({ label = "Fetching data stream" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 p-xl font-mono text-xs uppercase tracking-widest text-primary/70">
      <Loader2 className="h-4 w-4 animate-spin glow-pulse" />
      <span className="flicker-in">{label}...</span>
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 p-xl text-center">
      <AlertTriangle className="h-6 w-6 text-primary" />
      <p className="font-mono text-xs uppercase tracking-widest text-on-surface-variant">
        {message}
      </p>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="border border-primary/40 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary transition-colors hover:bg-primary/10"
        >
          Retry_Request
        </button>
      ) : null}
    </div>
  );
}

export function StatTile({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: string;
  note?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="hud-border border border-outline-variant/40 bg-surface-container/70 p-md transition-all duration-300 hover:border-primary/40 hover:shadow-[0_0_15px_oklch(0.655_0.231_26.4_/_0.1)]">
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/60">
        {icon}
        {label}
      </div>
      <p className="mt-2 font-display text-3xl font-black tabular-nums text-on-surface glow-pulse" style={{ animationDuration: '4s' }}>{value}</p>
      {note ? (
        <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-primary/60">
          {note}
        </p>
      ) : null}
    </div>
  );
}
