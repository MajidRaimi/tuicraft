import type { Row, Segment } from "./row.ts";

interface Keyed<T> {
  key: string;
  value: T;
}

const keyed = <T,>(items: readonly T[], prefix: string): Keyed<T>[] =>
  items.map((value, position) => ({ key: `${prefix}${position}`, value }));

function SegmentView({ part }: { part: Segment }) {
  const content = part.bold ? <strong>{part.text}</strong> : part.text;
  return part.color ? <span fg={part.color}>{content}</span> : <span>{content}</span>;
}

export function RowsView({ rows }: { rows: readonly Row[] }) {
  return (
    <box flexDirection="column">
      {keyed(rows, "row").map((row) => (
        <text key={row.key} wrapMode="none">
          {keyed(row.value.segments, "part").map((part) => (
            <SegmentView key={part.key} part={part.value} />
          ))}
        </text>
      ))}
    </box>
  );
}
