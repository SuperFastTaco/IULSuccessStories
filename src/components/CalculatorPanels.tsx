import type { ReactNode } from 'react';

type Metrics = [label: string, value: string][];

export function CalculatorPanel({ title, action, children }: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="mb-4 flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="text-2xl font-bold leading-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SummaryCards({ metrics }: { metrics: Metrics }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-3 xl:gap-4">
      {metrics.map(([label, value]) => (
        <div key={label} className="calc-card @container flex items-center justify-between gap-3 px-4 py-3 sm:flex-col sm:justify-center sm:gap-2 sm:px-3 sm:py-5 sm:text-center">
          <dt className="text-sm font-medium text-slate-600 text-balance sm:flex sm:flex-1 sm:items-center">{label}</dt>
          <dd className="font-display text-[min(1.5rem,9cqi)] font-bold leading-tight tracking-tight text-[#4a6f3c] tabular-nums sm:text-[min(2.25rem,16cqi)]">
            <span className="block" style={{fontSize: `min(1em, ${158 / value.length}cqi)`}}>{value}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ChartKey({ strategy, comparison }: { strategy: ReactNode; comparison: ReactNode }) {
  return (
    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600 tabular-nums">
      <span className="inline-flex items-center gap-2"><span className="w-6 border-t-[3px] border-[#4a6f3c]" />{strategy}</span>
      <span className="inline-flex items-center gap-2"><span className="w-6 border-t-2 border-dashed border-[#555c66]" />{comparison}</span>
    </div>
  );
}
