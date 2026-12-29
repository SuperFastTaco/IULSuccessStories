import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  Bar, CartesianGrid, ComposedChart, Legend, Line, Tooltip, XAxis, YAxis,
} from 'recharts';
import ChartContainer from './ChartContainer';
import type { SuccessStory } from '../App';

const sections = [
  { id: 'summary', label: 'Summary' },
  { id: 'comparison', label: 'Comparison' },
  { id: 'graph', label: 'Chart' },
  { id: 'conclusion', label: 'Analysis' },
];

const contentWidth = 'mx-auto max-w-7xl px-4 sm:px-6';
const sectionTitle = 'mb-5 sm:mb-6 text-2xl font-bold leading-tight text-slate-900 md:text-[1.75rem]';
const surface = 'rounded-md border border-slate-200 bg-white shadow-sm';
const actualColor = '#4a6f3c';
const projectedColor = '#555c66';
const axisAmount = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2,
});

// Break long reviews at sentence boundaries without altering their text or figures.
function analysisParagraphs(text: string) {
  const paragraphs: string[] = [];
  let paragraph = '';
  for (const sentence of text.split(/(?<=[.!?]) +(?=[A-Z])/)) {
    if (paragraph.length >= 300) {
      paragraphs.push(paragraph);
      paragraph = '';
    }
    paragraph += (paragraph ? ' ' : '') + sentence;
  }
  if (paragraph) paragraphs.push(paragraph);
  return paragraphs;
}

function dollars(value?: string) {
  return value ? '$' + value.replace(/^\$/, '') : '—';
}

function ReportNavigation({ shareButton }: { shareButton: ReactNode }) {
  const [current, setCurrent] = useState('summary');

  useEffect(() => {
    const anchors = sections.map(({ id }) => document.getElementById(id));
    function updateCurrent() {
      const visible = anchors.filter(node => node && node.getBoundingClientRect().top <= 166);
      setCurrent(visible.at(-1)?.id ?? 'summary');
    }
    updateCurrent();
    window.addEventListener('scroll', updateCurrent, { passive: true });
    window.addEventListener('resize', updateCurrent);
    return () => {
      window.removeEventListener('scroll', updateCurrent);
      window.removeEventListener('resize', updateCurrent);
    };
  }, []);

  return (
    <div className="sticky top-20 z-20 border-b border-slate-200 bg-white">
      <div className={`${contentWidth} flex items-center justify-between gap-3`}>
        <nav aria-label="Story sections" className="flex w-full justify-between sm:w-auto sm:gap-8">
          {sections.map(({ id, label }) => (
            <a
              href={`#${id}`}
              key={id}
              aria-current={current === id ? 'location' : undefined}
              className="inline-flex items-center min-h-12 cursor-pointer border-b-2 border-transparent text-[13px] font-semibold text-slate-600 hover:text-[#4a6f3c] aria-[current=location]:border-[#4a6f3c] aria-[current=location]:text-[#4a6f3c] sm:min-h-14 sm:text-sm"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="hidden sm:block">{shareButton}</div>
      </div>
    </div>
  );
}

function Ledger({ rows, totals, actual, includesFixedCredits }: {
  rows: SuccessStory['actualLedger'];
  totals: SuccessStory['actualTotals'];
  actual: boolean;
  includesFixedCredits?: boolean;
}) {
  const title = actual ? 'Actual policy performance' : 'Original illustration';
  return (
    <div className={`${surface} min-w-0 overflow-hidden`}>
      <h3 className="px-4 py-3 text-lg font-semibold text-white md:px-5" style={{ background: actual ? actualColor : '#414141' }}>
        {title}
      </h3>
      <div className="overflow-x-auto" role="region" aria-label={title} tabIndex={0}>
        <table aria-label={title} className="w-full text-right text-xs tabular-nums sm:text-sm [&_th]:px-1 [&_td]:px-1 sm:[&_td]:px-3 sm:[&_th]:px-3 [&_tr>*:first-child]:pl-2 [&_tr>*:last-child]:pr-2 sm:[&_tr>*:first-child]:pl-5 sm:[&_tr>*:last-child]:pr-5">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] leading-tight text-slate-600 sm:text-xs [&_th]:py-3 [&_th]:font-semibold">
            <tr>
              <th scope="col" className="text-left">{actual ? 'Year' : <>Policy<br />year</>}</th>
              <th scope="col">Premium<br />paid</th>
              <th scope="col">{includesFixedCredits ? 'Crediting' : 'Index'}<br />rate</th>
              <th scope="col">Accum.<br />value</th>
              <th scope="col">Death<br />benefit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {rows?.map(row => (
              <tr key={row.year} className="whitespace-nowrap hover:bg-slate-50 [&>*]:py-3">
                <th scope="row" className="text-left font-medium text-slate-600">{row.year}</th>
                <td>{row.premium}</td>
                <td>{row.rate}</td>
                <td className="font-semibold">{row.accum}</td>
                <td>{row.deathBenefit}</td>
              </tr>
            ))}
          </tbody>
          {totals && (
            <tfoot className="border-t border-slate-200 bg-slate-50">
              <tr>
                <td colSpan={5} className="py-3 text-left">
                  <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-slate-600 sm:text-sm">
                    <span>Total paid <strong className="ml-1 text-slate-900">{dollars(totals.premium)}</strong></span>
                    <span>Average rate <strong className="ml-1 text-slate-900">{totals.rate}</strong></span>
                  </div>
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

export function accumulationPoints(story: SuccessStory) {
  const amount = (value?: string) => value ? Number(value.replace(/[$,]/g, '')) : null;
  return story.actualLedger?.map((row, index) => ({
    year: row.year,
    actual: amount(row.accum),
    illustrated: amount(story.illustratedLedger?.[index]?.accum),
  }));
}

function AccumulationChart({ story }: { story: SuccessStory }) {
  const points = accumulationPoints(story);
  const singleYear = points?.length === 1;
  return (
    <div className={`${surface} h-72 px-2 pt-3 pb-2 sm:h-80 sm:p-5`}>
      <ChartContainer>
        <ComposedChart data={points} margin={{ top: 6, right: 24, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="year" interval="preserveStartEnd" minTickGap={16} axisLine={false} tickLine={false} tickMargin={10} tick={{ fontSize: 12, fill: '#475569' }} />
          <YAxis axisLine={false} tickLine={false} width={58} tick={{ fontSize: 12, fill: '#475569' }}
            tickFormatter={value => axisAmount.format(value)} />
          <Tooltip formatter={(value: number) => `$${value.toLocaleString('en-US')}`}
            contentStyle={{ borderRadius: 6, borderColor: '#e2e8f0', fontSize: 13 }} />
          <Legend verticalAlign="top" height={42} iconType={singleYear ? 'square' : 'plainline'} wrapperStyle={{ fontSize: 14 }} />
          {singleYear ? (
            <>
              <Bar dataKey="actual" name="Actual" fill={actualColor} maxBarSize={96} isAnimationActive={false} />
              <Bar dataKey="illustrated" name="Illustrated" fill={projectedColor} maxBarSize={96} isAnimationActive={false} />
            </>
          ) : (
            <>
              <Line dataKey="illustrated" name="Illustrated" stroke={projectedColor} strokeWidth={2.5}
                strokeDasharray="6 4" dot={{ r: 4 }} isAnimationActive={false} />
              <Line dataKey="actual" name="Actual" stroke={actualColor} strokeWidth={3}
                dot={{ r: 4, fill: actualColor }} isAnimationActive={false} />
            </>
          )}
        </ComposedChart>
      </ChartContainer>
    </div>
  );
}

export default function PolicyReport({ story, backHref, shareButton }: {
  story: SuccessStory;
  backHref: string;
  shareButton: ReactNode;
}) {
  const { details, actualLedger, illustratedLedger, deathClaim, policyYears } = story;
  if (!details || !actualLedger?.length || !illustratedLedger?.length) {
    return (
      <section className={`${contentWidth} py-12`}>
        <h1 className={sectionTitle}>Detailed case study coming soon</h1>
        <a href={backHref} className="font-semibold underline">Back to Showcase</a>
      </section>
    );
  }

  const firstYear = actualLedger[0].year;
  const lastYear = actualLedger[actualLedger.length - 1].year;
  const period = firstYear === lastYear ? firstYear : `${firstYear}–${lastYear}`;
  const yearMismatch = actualLedger.length !== policyYears;
  const duration = `${policyYears} ${policyYears === 1 ? 'year' : 'years'}`;
  const metrics = [
    ['Total premiums paid', details.totalPremium],
    ['Accumulation value', details.accumulationValue],
    [deathClaim ? 'Death benefit at last statement' : 'Death benefit', details.deathBenefit],
    [deathClaim ? 'Final annual crediting rate' : story.includesFixedCredits ? 'Latest crediting rate' : 'Latest index rate', details.indexRate],
    [deathClaim ? 'Final year interest credits' : `Interest credited in ${lastYear}`, details.interestCredited],
    [deathClaim ? 'Final year cost of insurance' : `Cost of insurance in ${lastYear}`, details.costOfInsurance],
  ];

  return (
    <div className="bg-[#f5f6f5] text-slate-900">
      <div className="bg-[#363636] text-white">
        <div className={`${contentWidth} flex flex-col gap-5 py-7 sm:py-10 md:flex-row md:items-center md:justify-between`}>
          <div>
            <div className="mb-3 flex items-center gap-3 text-sm text-slate-300">
              <a href={backHref} className="inline-flex cursor-pointer items-center gap-2 font-semibold text-white hover:underline">
                <ArrowLeft size={16} /> Back to Showcase
              </a>
              <span aria-hidden="true" className="text-white/40">/</span>
              <span>Story #{story.id}</span>
            </div>
            <h1 className="text-balance text-[1.9rem] leading-[1.1] font-bold sm:text-4xl lg:text-5xl">
              {deathClaim ? 'Death claim paid' : 'Policy performance'}{' '}
              <span className="text-primary">{deathClaim ? `in ${deathClaim.paidYear}` : yearMismatch ? period : `after ${duration}`}</span>
            </h1>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-200 sm:text-base">
              <span>{story.category}</span><span aria-hidden="true" className="text-white/40">·</span>
              <span>Issue age {story.age}</span>
              {!yearMismatch && (
                <>
                  <span aria-hidden="true" className="text-white/40">·</span>
                  <span>{period}</span>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 border-t border-white/20 pt-4 md:block md:shrink-0 md:border-t-0 md:border-l md:py-1 md:pl-8 lg:pl-12">
            <div className="font-display text-4xl leading-none font-bold tracking-tight sm:text-5xl">{story.actualTotals?.rate}</div>
            <div className="text-sm leading-5 text-slate-200 md:mt-2">
              {policyYears === 1 ? 'Annual crediting rate' : 'Average annual crediting rate'}<br />before policy charges
            </div>
          </div>
        </div>
      </div>

      <ReportNavigation shareButton={shareButton} />
      <div className={`${contentWidth} space-y-10 py-8 sm:space-y-14 sm:py-11`}>
        <section id="summary" className="scroll-mt-40">
          <div className="mb-5 flex items-center justify-between gap-2 sm:mb-6">
            <h2 className="text-2xl font-bold leading-tight md:text-[1.75rem]">{deathClaim ? 'Final policy summary' : 'Policy summary'}</h2>
            <div className="sm:hidden">{shareButton}</div>
          </div>
          {deathClaim && (
            <p className="mb-5 text-slate-700">
              This report tracks {duration} through the final statement dated {deathClaim.statementEndDate}. The paid claim of {deathClaim.amount} is shown separately below.
            </p>
          )}
          <dl className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:gap-6">
            {metrics.map(([label, value]) => (
              <div key={label} className={`${surface} @container min-w-0 flex flex-col items-center justify-center gap-2 px-2 py-5 text-center sm:gap-2.5 sm:px-4 sm:py-6 lg:py-7`}>
                <dt className="flex min-h-10 flex-1 items-center text-balance text-sm font-medium text-slate-600 sm:min-h-0 sm:text-base">{label}</dt>
                <dd className="text-[clamp(1.125rem,5.6vw,1.625rem)] leading-tight font-bold tracking-tight text-[#4a6f3c] tabular-nums sm:text-3xl lg:text-4xl">
                  <span className="block" style={{ fontSize: `min(1em, ${160 / value.length}cqi)` }}>{value}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="comparison" className="scroll-mt-40">
          <h2 className={sectionTitle}>Actual vs. illustrated values</h2>
          {yearMismatch && (
            <p className="mb-4 text-sm leading-6 text-slate-700">
              The showcase lists {duration}. The tables and chart cover the {actualLedger.length} years on record ({period}).
            </p>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <Ledger rows={actualLedger} totals={story.actualTotals} actual includesFixedCredits={story.includesFixedCredits} />
            <Ledger rows={illustratedLedger} totals={story.illustratedTotals} actual={false} />
          </div>
          <p className="mt-4 text-sm leading-5 text-slate-600">Dollar amounts are in USD. Average rates cover the years shown and exclude policy charges.</p>
          {deathClaim && (
            <figure className="mx-auto mt-8 max-w-[560px] text-center">
              <img src={deathClaim.stampSrc} alt={`${deathClaim.amount} death claim paid`}
                width={1448} height={1086} loading="lazy" className="block h-auto w-full" />
              <figcaption className="mt-3 text-sm text-slate-600">
                Death claim paid in {deathClaim.paidYear}. The ledgers end at the final statement dated {deathClaim.statementEndDate}.
              </figcaption>
            </figure>
          )}
        </section>

        <section id="graph" className="scroll-mt-40">
          <h2 className={sectionTitle}>Accumulation value over time</h2>
          <AccumulationChart story={story} />
        </section>

        <section id="conclusion" className="scroll-mt-40">
          <h2 className={sectionTitle}>Policy analysis</h2>
          <div className={`${surface} grid items-start gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.5fr)] lg:gap-9`}>
            <aside className="border-b border-slate-200 pb-5 lg:sticky lg:top-40 lg:border-0 lg:pb-0">
              <h3 className="mb-3 text-lg font-semibold">Accumulation value in {lastYear}</h3>
              <dl className="space-y-2 text-sm text-slate-600">
                <div className="flex items-center justify-between gap-2">
                  <dt>Actual</dt>
                  <dd className="text-lg font-bold text-[#4a6f3c] tabular-nums">{dollars(actualLedger.at(-1)?.accum)}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt>Illustrated</dt>
                  <dd className="text-lg font-bold text-slate-800 tabular-nums">{dollars(illustratedLedger[actualLedger.length - 1]?.accum)}</dd>
                </div>
              </dl>
            </aside>
            <div className="space-y-4 leading-7 text-slate-700 lg:border-l lg:border-slate-200 lg:pl-9">
              {analysisParagraphs(story.finalAnalysis ?? '').map(paragraph => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
