import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface StatTileProps {
  /** Small icon element for the caption row, e.g. <Flame className="h-4 w-4" />. */
  icon: ReactNode;
  /** Caption text, rendered with the .microlabel treatment. */
  label: string;
  /** The stat value — rendered font-mono text-3xl tabular-nums. */
  children: ReactNode;
  /** Optional supporting line under the value. */
  sub?: ReactNode;
  className?: string;
}

/** Dashboard stat card, instrument style (design spec §1.5): glass panel,
 *  aurora corner tick, mono numeric readout. Server-safe: no hooks. */
export function StatTile({ icon, label, children, sub, className }: StatTileProps) {
  return (
    <div className={cn("glass relative overflow-hidden rounded-lg p-4", className)}>
      <span aria-hidden="true" className="absolute left-0 top-0 h-0.5 w-8 rounded-full bg-aurora" />
      <div className="microlabel flex items-center gap-1.5">
        {icon}
        {label}
      </div>
      <div className="mt-2 font-mono text-3xl tabular-nums">{children}</div>
      {sub != null && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}
