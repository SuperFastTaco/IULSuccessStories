import { useEffect, useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import ChartContainer from './ChartContainer';
import ErrorBoundary from './ErrorBoundary';
import RothConversionCalculator from './RothConversionCalculator';
import { defaultInputs } from '../utils/rothCalculator';
import { CalculatorPanel, ChartKey, SummaryCards } from './CalculatorPanels';

// Reuse historical data if the calculator remounts in this document.
let cachedIndexPayload: any = null;
let cachedIndexSeriesMaps: Map<string, Map<string, number>> | null = null;

export default function CalculatorPage() {
  const [activeCalcTab, setActiveCalcTab] = useState<"iul" | "roth">("iul");
  const [rothInputs, setRothInputs] = useState(defaultInputs);
  const [payload, setPayload] = useState<any>(cachedIndexPayload);
  const [seriesMaps, setSeriesMaps] = useState<Map<string, Map<string, number>> | null>(cachedIndexSeriesMaps);
  const [isLoading, setIsLoading] = useState<boolean>(!cachedIndexPayload);
  const [error, setError] = useState<string | null>(null);

  // Selected state options
  const [selectedIndexName, setSelectedIndexName] = useState<string>("S&P 500 Price Index (^GSPC)");
  const [capMode, setCapMode] = useState<"Capped" | "No Cap">("Capped");
  const [capRate, setCapRate] = useState<number>(12.25);
  const [participationRate, setParticipationRate] = useState<number>(100);
  const [floorRate, setFloorRate] = useState<number>(0);
  const [rollingYears, setRollingYears] = useState<number>(20);
  const [customStartDate, setCustomStartDate] = useState<string>("1990-01-01");

  // Date Helper matching workbook index mapping
  const addYears = (isoDate: string, years: number): string => {
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    const targetYear = year + years;
    // Get days in the target month (month is 1-indexed in split, passing it directly as UTC month gets last day of ISO month)
    const daysInTargetMonth = new Date(Date.UTC(targetYear, month, 0)).getUTCDate();
    const targetDay = Math.min(day, daysInTargetMonth);

    return [
      targetYear,
      String(month).padStart(2, "0"),
      String(targetDay).padStart(2, "0")
    ].join("-");
  };

  // Fast loading and map builder with in-memory caching
  useEffect(() => {
    if (cachedIndexPayload && cachedIndexSeriesMaps) {
      setPayload(cachedIndexPayload);
      setSeriesMaps(cachedIndexSeriesMaps);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    fetch('/calculator/index-series.json', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load historical index series database.");
        return res.json();
      })
      .then((data: any) => {
        cachedIndexPayload = data;
        setPayload(data);

        const maps = new Map<string, Map<string, number>>();
        Object.entries(data.series).forEach(([name, rows]) => {
          const rowList = rows as [string, number][];
          const dateMap = new Map<string, number>(rowList);
          maps.set(name, dateMap);
        });
        cachedIndexSeriesMaps = maps;
        setSeriesMaps(maps);
        setIsLoading(false);

        if (data.indexes && data.indexes.length > 0) {
          setSelectedIndexName(data.indexes[0].name);
        }
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        console.error(err);
        setError(err.message || "Failed to load index series.");
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, []);

  // Get metadata of current selection
  const activeMetadata = useMemo(() => {
    if (!payload || !payload.indexes) return null;
    return payload.indexes.find((idx: any) => idx.name === selectedIndexName) || null;
  }, [payload, selectedIndexName]);

  const maxYearsForIndex = activeMetadata ? activeMetadata.maxRollingYears : 20;

  // Automatically adjust rolling years if selection changes and exceeds limit
  useEffect(() => {
    if (maxYearsForIndex && rollingYears > maxYearsForIndex) {
      setRollingYears(maxYearsForIndex);
    }
  }, [selectedIndexName, maxYearsForIndex]);

  // Live calculations calculated in real-time
  const results = useMemo(() => {
    if (!payload || !seriesMaps || !activeMetadata) return null;

    const rows = payload.series[selectedIndexName];
    const levelByDate = seriesMaps.get(selectedIndexName);
    if (!rows || !levelByDate) return null;

    const years = rollingYears;
    const cap = capRate / 100;
    const participation = participationRate / 100;
    const floor = floorRate / 100;
    const lastDate = activeMetadata.lastDate;

    const startDates: string[] = [];
    const averages: number[] = [];
    const compounds: number[] = [];
    const indexCagrs: number[] = [];
    let outperformedCount = 0;

    // Sliding window logic
    for (const [startDate, startLevel] of rows) {
      // Enforce custom start date for all or specifically for S&P 500 depending on selection
      if (selectedIndexName.includes("S&P 500") && customStartDate && startDate < customStartDate) {
        continue;
      }

      // Find terminating date
      const endDate = addYears(startDate, years);
      if (endDate > lastDate) {
        break;
      }

      const annualCredits: number[] = [];
      const annualReturns: number[] = [];
      let hasCompletePeriod = true;

      const getClosestLevel = (map: Map<string, number>, targetDate: string): number | undefined => {
        let dateStr = targetDate;
        for (let i = 0; i < 7; i++) {
          const level = map.get(dateStr);
          if (level !== undefined) return level;
          // Subtract one day
          const d = new Date(dateStr);
          d.setUTCDate(d.getUTCDate() - 1);
          dateStr = d.toISOString().split("T")[0];
        }
        return undefined;
      };

      for (let year = 1; year <= years; year += 1) {
        const periodStart = addYears(startDate, year - 1);
        const periodEnd = addYears(startDate, year);

        const periodStartLevel = getClosestLevel(levelByDate, periodStart);
        const periodEndLevel = getClosestLevel(levelByDate, periodEnd);

        if (periodStartLevel === undefined || periodEndLevel === undefined) {
          hasCompletePeriod = false;
          break;
        }

        const rawReturn = periodEndLevel / periodStartLevel - 1;
        const participatedReturn = rawReturn * participation;
        const credit =
          capMode === "No Cap"
            ? Math.max(floor, participatedReturn)
            : Math.min(cap, Math.max(floor, participatedReturn));

        annualReturns.push(rawReturn);
        annualCredits.push(credit);
      }

      if (!hasCompletePeriod || annualCredits.length !== years) {
        continue;
      }

      const averageCredit = annualCredits.reduce((sum, c) => sum + c, 0) / years;
      const indexedGrowth = annualCredits.reduce((growth, credit) => growth * (1 + credit), 1);
      const indexGrowth = annualReturns.reduce((growth, rawReturn) => growth * (1 + rawReturn), 1);

      const indexedCagrVal = Math.pow(indexedGrowth, 1 / years) - 1;
      const indexCagrVal = Math.pow(indexGrowth, 1 / years) - 1;

      startDates.push(startDate);
      averages.push(averageCredit);
      compounds.push(indexedCagrVal);
      indexCagrs.push(indexCagrVal);

      if (indexedGrowth > indexGrowth) {
        outperformedCount += 1;
      }
    }

    if (averages.length === 0) {
      return {
        count: 0,
        threshold80: null,
        threshold90: null,
        threshold100: null,
        averageReturn: null,
        maxReturn: null,
        compoundReturn: null,
        indexCagr: null,
        outperformed: null,
        chartDataPoints: []
      };
    }

    // Downsample chart data points to keep Recharts incredibly responsive (~300 points max)
    const chartDataPoints: any[] = [];
    const totalPeriods = averages.length;
    const step = Math.max(1, Math.round(totalPeriods / 300));

    for (let i = 0; i < totalPeriods; i += step) {
      chartDataPoints.push({
        date: startDates[i],
        indexedCagr: Number((compounds[i] * 100).toFixed(2)),
        indexCagr: Number((indexCagrs[i] * 100).toFixed(2))
      });
    }

    const sum = (arr: number[]) => arr.reduce((total, val) => total + val, 0);
    const averageVal = (arr: number[]) => sum(arr) / arr.length;
    const ordered = [...averages].sort((a, b) => a - b);

    const thresholdValue = (orderedVals: number[], successRate: number) => {
      const idx = Math.trunc((1 - successRate) * (orderedVals.length - 1));
      return orderedVals[idx];
    };

    return {
      count: totalPeriods,
      threshold85: thresholdValue(ordered, 0.85),
      threshold95: thresholdValue(ordered, 0.95),
      threshold80: thresholdValue(ordered, 0.80),
      threshold90: thresholdValue(ordered, 0.90),
      threshold100: Math.min(...averages),
      averageReturn: averageVal(averages),
      maxReturn: Math.max(...averages),
      compoundReturn: averageVal(compounds),
      indexCagr: averageVal(indexCagrs),
      outperformed: outperformedCount / totalPeriods,
      chartDataPoints
    };
  }, [payload, seriesMaps, selectedIndexName, customStartDate, capMode, capRate, participationRate, floorRate, rollingYears, activeMetadata]);

  const formatDate = (iso: string) => {
    if (!iso) return "";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    return `${parts[1]}/${parts[2]}/${parts[0]}`;
  };

  const tabs = [['iul', 'IUL Backtester'], ['roth', 'Roth Conversion']] as const;
  const heading = 'mx-auto max-w-7xl px-4 sm:px-6';

  return (
    <div className="bg-[#f5f6f5] text-slate-900">
      <div className="bg-[#363636] text-white">
        <div className={`${heading} py-9 text-center sm:py-11 md:text-left`}>
          <h1 className="text-3xl font-bold leading-[1.1] sm:text-4xl lg:text-5xl">
            IUL and Roth <span className="text-primary">Calculators</span>
          </h1>
          <p className="mt-3 max-w-3xl text-pretty text-base leading-6 text-slate-200 sm:text-lg sm:leading-7">
            Test historical interest credits for indexed universal life (IUL) or compare projected taxes with and without a Roth conversion.
          </p>
        </div>
      </div>
      <div className="sticky top-20 z-20 border-b border-slate-200 bg-white">
        <div className={`${heading} flex justify-around gap-4 sm:justify-start sm:gap-8`} role="group" aria-label="Calculator">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={activeCalcTab === id}
              className="min-h-12 cursor-pointer border-b-2 border-transparent text-sm font-semibold text-slate-600 hover:text-[#4a6f3c] aria-pressed:border-[#4a6f3c] aria-pressed:text-[#4a6f3c] sm:min-h-14"
              onClick={() => {
                setActiveCalcTab(id);
                window.scrollTo(0, 0);
              }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={`${heading} py-6 sm:pt-7 sm:pb-12`}>
        {activeCalcTab === 'roth' ? (
          <ErrorBoundary fallbackTitle="Roth calculator unavailable" fallbackMessage="Refresh the page to try again.">
            <RothConversionCalculator inputs={rothInputs} setInputs={setRothInputs} />
          </ErrorBoundary>
        ) : isLoading ? (
          <p role="status" className="py-12 text-center text-slate-600">Loading historical index data…</p>
        ) : error ? (
          <div className="calc-card p-6 text-center" role="alert">
            <p>Historical index data could not be loaded.</p>
            <button className="mt-4 cursor-pointer rounded-md bg-primary px-4 py-3 font-semibold" onClick={() => window.location.reload()}>Try again</button>
          </div>
        ) : (
          <>
            <div className="calc-grid">
              <CalculatorPanel title="Backtest settings" action={<a href="#results" className="text-sm font-semibold text-[#4a6f3c] hover:underline lg:hidden">View results ↓</a>}>
                <div className="calc-card space-y-5 p-4 sm:p-5">
                  <div>
                    <label htmlFor="reference-index" className="calc-label mb-2">Reference index</label>
                    <select id="reference-index" value={selectedIndexName} onChange={e => setSelectedIndexName(e.target.value)} className="calc-field">
                      {payload.indexes.map((idx: { name: string }) => <option key={idx.name}>{idx.name}</option>)}
                    </select>
                    {activeMetadata && (
                      <p className="mt-2 text-xs leading-5 text-slate-600">Data from {formatDate(activeMetadata.firstDate)} to {formatDate(activeMetadata.lastDate)}</p>
                    )}
                  </div>
                  {selectedIndexName.includes('S&P 500') && (
                    <div>
                      <label htmlFor="start-date" className="calc-label mb-2">Earliest start date</label>
                      <input id="start-date" type="date" max="2005-12-31" value={customStartDate}
                        onChange={e => setCustomStartDate(e.target.value)} className="calc-field" />
                      <p className="mt-2 text-xs text-slate-600">Select December 31, 2005 or earlier.</p>
                    </div>
                  )}
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="period" className="calc-label">Rolling period</label>
                      <output htmlFor="period" className="text-sm font-semibold text-[#4a6f3c]">{rollingYears} {rollingYears === 1 ? 'year' : 'years'}</output>
                    </div>
                    <input id="period" type="range" min="1" max={maxYearsForIndex} value={rollingYears}
                      onChange={e => setRollingYears(Number(e.target.value))} className="mt-2 block h-5 w-full cursor-pointer accent-[#4a6f3c]" />
                    <div className="mt-1 flex justify-between text-xs text-slate-500"><span>1 year</span><span>{maxYearsForIndex} years</span></div>
                  </div>
                  <fieldset className="border-t border-slate-200 pt-5">
                    <legend className="sr-only">Interest crediting cap</legend>
                    <div className="calc-toggle">
                      {(['Capped', 'No Cap'] as const).map(mode => (
                        <button type="button" key={mode} aria-pressed={capMode === mode} onClick={() => setCapMode(mode)}>
                          {mode === 'Capped' ? 'Capped' : 'Uncapped'}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  {capMode === 'Capped' && <RateField id="cap" label="Cap rate" value={capRate} onChange={setCapRate} max={25} step={0.05} sliderMin={1} sliderStep={0.25} />}
                  <RateField id="participation" label="Participation rate" value={participationRate} onChange={setParticipationRate} max={300} step={1} sliderMin={10} sliderMax={200} sliderStep={5} />
                  <RateField id="floor" label="Floor rate" value={floorRate} onChange={setFloorRate} max={10} step={0.1} sliderMax={5} />
                </div>
              </CalculatorPanel>

              <div id="results" className="min-w-0 scroll-mt-40">
                <CalculatorPanel title="Historical results" action={results?.count ? (
                  <span className="text-sm text-slate-600">{results.count.toLocaleString('en-US')} complete {rollingYears}-year periods</span>
                ) : null}>
                  {results && results.count > 0 ? (
                    <div className="space-y-4">
                      <SummaryCards metrics={[
                        ['Average annual credit', pct(results.averageReturn)],
                        ['Highest average credit', pct(results.maxReturn)],
                        ['Periods ahead of index', pct(results.outperformed)],
                      ]} />
                      <div className="calc-card p-4 sm:p-5">
                        <h3 className="text-xl font-semibold">Compound annual growth</h3>
                        <p className="mt-1 text-sm text-slate-600">Each point shows a {rollingYears}-year period by start date. The rates below average all periods.</p>
                        <ChartKey strategy={<>IUL strategy <strong className="text-[#4a6f3c]">{pct(results.compoundReturn)}</strong></>}
                          comparison={<>Index <strong className="text-slate-900">{pct(results.indexCagr)}</strong></>} />
                        <div className="mt-4 h-56 sm:h-64">
                          <ChartContainer>
                            <LineChart data={results.chartDataPoints} margin={{ top: 8, right: 18, left: 0, bottom: 0 }}>
                              <CartesianGrid vertical={false} stroke="#e2e8f0" />
                              <XAxis dataKey="date" tickFormatter={date => date.slice(0, 4)} minTickGap={30} tickMargin={9}
                                tick={{fontSize: 12, fill: '#475569'}} tickLine={false} axisLine={false} />
                              <YAxis width={46} tickFormatter={val => val + '%'} tick={{fontSize: 12, fill: '#475569'}} tickLine={false} axisLine={false} />
                              <Tooltip formatter={val => Number(val).toFixed(2) + '%'} labelFormatter={date => 'Start date ' + formatDate(String(date))}
                                contentStyle={{borderRadius: 6, borderColor: '#e2e8f0', fontSize: 13}} />
                              <Line type="monotone" dataKey="indexedCagr" name="IUL strategy" stroke="#4a6f3c" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                              <Line type="monotone" dataKey="indexCagr" name="Index" stroke="#555c66" strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
                            </LineChart>
                          </ChartContainer>
                        </div>
                      </div>
                      <div className="calc-card p-4 sm:p-5">
                        <h3 className="text-xl font-semibold">How often did credits reach each rate?</h3>
                        <p className="mt-1 text-sm text-slate-600">Each group of {rollingYears}-year periods averaged at least the annual credit shown.</p>
                        <dl className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3 sm:divide-x sm:divide-slate-200">
                          {[results.threshold80, results.threshold90, results.threshold100].map((value, i) => (
                            <div key={i} className="flex items-center justify-between sm:flex-col sm:gap-1">
                              <dt className="text-sm font-medium text-slate-600">{[80, 90, 100][i]}% of periods</dt>
                              <dd className="font-display text-2xl font-bold tabular-nums">{pct(value)}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    </div>
                  ) : <p className="calc-card p-6">No complete periods match these settings. Try a shorter period or an earlier start date.</p>}
                </CalculatorPanel>
              </div>
            </div>
            <div className="mt-8 grid gap-5 border-t border-slate-300 pt-6 md:grid-cols-2 md:gap-10">
              <div>
                <h3 className="text-lg font-semibold">How the floor works</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">The model applies the participation rate to each year’s index change, then applies the {floorRate}% floor. Results exclude policy charges, which can reduce cash value.</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold">How the cap works</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">{capMode === 'Capped' ? `The model limits each annual credit to ${capRate}%. Select Uncapped to compare the same periods without that limit.` : 'The model sets no upper limit on annual credits. Select Capped to compare the same periods with a limit.'} Historical results do not predict future credits.</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function pct(value: number | null) {
  return value === null ? '—' : (value * 100).toFixed(2) + '%';
}

function RateField({ id, label, value, onChange, max, step, sliderMin = 0, sliderMax = max, sliderStep = step }: {
  id: string; label: string; value: number; onChange: (value: number) => void;
  max: number; step: number; sliderMin?: number; sliderMax?: number; sliderStep?: number;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="calc-label">{label}</label>
        <div className="flex items-center gap-1.5 text-sm text-slate-600">
          <input id={id} type="number" min="0" max={max} step={step} value={value}
            onChange={e => onChange(Number(e.target.value))} className="calc-field h-9 w-24 px-2 text-right tabular-nums" />%
        </div>
      </div>
      <input type="range" aria-label={label + ' slider'} min={sliderMin} max={sliderMax} step={sliderStep} value={value}
        onChange={e => onChange(Number(e.target.value))} className="mt-1 block h-5 w-full cursor-pointer accent-[#4a6f3c]" />
    </div>
  );
}
