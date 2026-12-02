import type { TriggeredRule } from '@phishshield/analyzer';

interface HighlightedMessageProps {
  text: string;
  indicators: TriggeredRule[];
}

interface Segment {
  text: string;
  rule?: TriggeredRule;
}

const SEVERITY_CLASSES: Record<'low' | 'medium' | 'high', string> = {
  low: 'bg-sky-500/15 text-sky-200 border-b-2 border-sky-400/70',
  medium: 'bg-amber-500/20 text-amber-200 border-b-2 border-amber-400/80',
  high: 'bg-red-500/20 text-red-200 border-b-2 border-red-400/90',
};

export function HighlightedMessage({ text, indicators }: HighlightedMessageProps) {
  const spanned = indicators
    .filter((i): i is TriggeredRule & { span: { start: number; end: number } } => Boolean(i.span))
    .sort((a, b) => a.span.start - b.span.start || b.points - a.points);

  const segments: Segment[] = [];
  let cursor = 0;

  for (const rule of spanned) {
    const start = Math.max(cursor, rule.span.start);
    const end = Math.min(text.length, rule.span.end);
    if (end <= start) continue;

    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start) });
    }
    segments.push({ text: text.slice(start, end), rule });
    cursor = end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }

  return (
    <div className="rounded-xl border border-[#1E2536] bg-[#0D1017] p-4 font-mono text-sm leading-relaxed text-slate-200 whitespace-pre-wrap break-words">
      {segments.map((seg, idx) =>
        seg.rule ? (
          <span
            key={idx}
            title={`${seg.rule.title} (+${seg.rule.points})`}
            className={`rounded px-1 py-0.5 ${SEVERITY_CLASSES[seg.rule.severity]}`}
          >
            {seg.text}
          </span>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </div>
  );
}
