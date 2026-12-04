export interface WaitRow {
  label: string;
  value: string;
}

/** Row heading of a lane: the content's label and value, exactly as written. */
export function WaitRaceLabel({ row }: { row: WaitRow }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <span className="font-bold text-fg-strong">{row.label}</span>
      <span className="text-fg tabular">{row.value}</span>
    </div>
  );
}
