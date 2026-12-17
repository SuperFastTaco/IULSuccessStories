import React, { useMemo, useState } from "react";
import {
  calculateRothConversion,
  CalculatorInputs,
  LedgerRow,
} from "../utils/rothCalculator";
import { Printer, Loader2 } from "lucide-react";
import { CalculatorPanel, ChartKey, SummaryCards } from "./CalculatorPanels";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const wholeFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

function money(value: number) {
  return currency.format(Math.round(value));
}

function formatAdvantage(val: number) {
  if (Math.round(val) === 0) return "$0";
  if (val < 0) {
    return `-$${wholeFormatter.format(Math.round(Math.abs(val)))}`;
  }
  return `$${wholeFormatter.format(Math.round(val))}`;
}

function percent(value: number) {
  return `${Number((value * 100).toFixed(2)).toString()}%`;
}

function iraTaxRate(inputs: CalculatorInputs, age: number) {
  return age >= inputs.retirementAge ? inputs.taxRateAtRetirement : inputs.conversionTaxRate;
}

// Crisp inline vector SVG Chart for PDF report page 1
const PdfLineChart = ({
  data,
  maxTax,
  startAge,
  endAge,
}: {
  data: { age: number; noConvTax: number; rothTax: number }[];
  maxTax: number;
  startAge: number;
  endAge: number;
}) => {
  const width = 500;
  const height = 180;
  const paddingLeft = 45;
  const paddingRight = 15;
  const paddingTop = 10;
  const paddingBottom = 25;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const n = data.length;

  const noConvPoints = data
    .map((d, i) => {
      const x = paddingLeft + (i / (n - 1)) * chartWidth;
      const y = height - paddingBottom - (d.noConvTax / maxTax) * chartHeight;
      return `${x},${y}`;
    })
    .join(" ");

  const rothPoints = data
    .map((d, i) => {
      const x = paddingLeft + (i / (n - 1)) * chartWidth;
      const y = height - paddingBottom - (d.rothTax / maxTax) * chartHeight;
      return `${x},${y}`;
    })
    .join(" ");

  // Y-axis gridticks
  const yTicks = [0, maxTax * 0.2, maxTax * 0.4, maxTax * 0.6, maxTax * 0.8, maxTax];

  // X-axis labeling
  const xTicks = [];
  if (n > 1) {
    xTicks.push({ idx: 0, age: startAge });
    xTicks.push({ idx: Math.floor((n - 1) / 2), age: Math.floor((startAge + endAge) / 2) });
    xTicks.push({ idx: n - 1, age: endAge });
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full font-sans">
      {/* Gridlines */}
      {yTicks.map((val, idx) => {
        const y = height - paddingBottom - (val / maxTax) * chartHeight;
        return (
          <g key={idx}>
            <line
              x1={paddingLeft}
              y1={y}
              x2={width - paddingRight}
              y2={y}
              stroke="#f1f5f9"
              strokeWidth={1}
            />
            <text
              x={paddingLeft - 8}
              y={y + 3}
              textAnchor="end"
              className="text-[8px] fill-slate-400 font-medium font-mono"
            >
              {val === 0 ? "$0" : `$${Math.round(val / 1000)}k`}
            </text>
          </g>
        );
      })}

      {/* X Ticks */}
      {xTicks.map((tick, idx) => {
        const x = paddingLeft + (tick.idx / (n - 1)) * chartWidth;
        return (
          <g key={idx}>
            <line
              x1={x}
              y1={height - paddingBottom}
              x2={x}
              y2={height - paddingBottom + 3}
              stroke="#cbd5e1"
              strokeWidth={1}
            />
            <text
              x={x}
              y={height - paddingBottom + 12}
              textAnchor="middle"
              className="text-[9px] fill-slate-500 font-semibold"
            >
              Age {tick.age}
            </text>
          </g>
        );
      })}

      {/* No-Conversion Curve */}
      <polyline
        fill="none"
        stroke="#475569"
        strokeWidth={2.5}
        points={noConvPoints}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Roth Conversion Curve */}
      <polyline
        fill="none"
        stroke="#7cb342"
        strokeWidth={2.5}
        points={rothPoints}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const axisCurrency = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1});

function FieldGroup({title, children}: {title: string; children: React.ReactNode}) {
  return (
    <section className="py-4">
      <h3 className="mb-3 text-lg font-semibold text-[#4a6f3c]">{title}</h3>
      <div className="grid grid-cols-2 gap-3">{children}</div>
    </section>
  );
}

function LedgerTable({title, headings, rows, values, traditional = false}: {
  title: string; headings: string[]; rows: LedgerRow[]; values: (row: LedgerRow) => number[]; traditional?: boolean;
}) {
  return (
    <section className="calc-card overflow-hidden">
      <h3 className={`px-5 py-3 text-lg font-semibold text-white ${traditional ? 'bg-[#414141]' : 'bg-[#4a6f3c]'}`}>{title}</h3>
      <div className="overflow-x-auto" role="region" tabIndex={0} aria-label={title}>
        <table aria-label={title} className="w-full min-w-[800px] text-right text-sm tabular-nums">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>{headings.map(h => <th key={h} scope="col" className="px-4 py-3 font-semibold first:text-left">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {rows.map(row => (
              <tr key={row.age} className="hover:bg-slate-50">
                <th scope="row" className="sticky left-0 bg-white px-4 py-3 text-left font-medium">{row.age}</th>
                {values(row).map((value, i) => (
                  <td key={i} className="px-4 py-3 last:font-semibold last:text-slate-900">{money(value)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function RothConversionCalculator({inputs, setInputs}: {
  inputs: CalculatorInputs;
  setInputs: React.Dispatch<React.SetStateAction<CalculatorInputs>>;
}) {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const result = useMemo(() => calculateRothConversion(inputs), [inputs]);

  function update<K extends keyof CalculatorInputs>(key: K, value: CalculatorInputs[K]) {
    setInputs((current) => ({ ...current, [key]: value }));
  }

  function field(key: Exclude<keyof CalculatorInputs, 'noConversionMode'>, label: string, options: {
    min?: number; max?: number; step?: number; unit?: '%' | '$';
  } = {}) {
    const raw = inputs[key];
    const percentField = options.unit === '%';
    const value = percentField ? Number((Number(raw) * 100).toFixed(2)) : raw;
    return (
      <label className="flex min-w-0 flex-col justify-end gap-1.5 text-sm font-medium text-slate-700">
        {label}
        <span className="relative">
          <input type={typeof raw === 'string' ? 'text' : 'number'} min={options.min} max={options.max}
            step={options.step ?? (percentField ? 0.1 : undefined)} value={value}
            onChange={e => update(key, typeof raw === 'string' ? e.target.value : Number(e.target.value) / (percentField ? 100 : 1))}
            className={`calc-field font-normal ${percentField ? 'pr-7' : options.unit === '$' ? 'pl-6' : ''}`} />
          {options.unit && <span aria-hidden="true" className={`pointer-events-none absolute top-2.5 text-slate-500 ${percentField ? 'right-2' : 'left-2'}`}>{options.unit}</span>}
        </span>
      </label>
    );
  }

  const chartData = useMemo(() => {
    return result.noConversionLedger.map((row, index) => {
      const rothRow = result.rothLedger[index] || { cumulativeTax: 0, rothValue: 0 };
      return {
        age: row.age,
        "No-Conversion Taxes": Math.round(row.cumulativeTax),
        "Roth Conversion Taxes": Math.round(rothRow.cumulativeTax),
        "Projected Roth Value": Math.round(rothRow.rothValue),
        "No-Conversion IRA Balance": Math.round(row.iraEnd),
      };
    });
  }, [result]);

  const pdfChartData = useMemo(() => {
    return result.noConversionLedger.map((row, index) => {
      const rothRow = result.rothLedger[index] || { cumulativeTax: 0 };
      return {
        age: row.age,
        noConvTax: row.cumulativeTax,
        rothTax: rothRow.cumulativeTax,
      };
    });
  }, [result]);

  const pdfMaxTax = useMemo(() => {
    return Math.max(result.noConversionTaxes, result.rothConversionTaxes, 10000);
  }, [result]);

  const firstRothStartingMatchAge = useMemo(() => {
    const match = result.rothLedger.find((row) => row.rothValue >= inputs.initialIraBalance);
    return match ? match.age : null;
  }, [result.rothLedger, inputs.initialIraBalance]);

  // Exact 8.5 x 11 inch PDF snapshot downloader
  const generatePDF = async () => {
    setIsGeneratingPdf(true);
    try {
      // Create PDF in portrait Letter dimensions using points (792x612 pt)
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "pt",
        format: "letter",
      });

      const pages = ["pdf-report-page-1", "pdf-report-page-2", "pdf-report-page-[#3]"];
      
      for (let i = 0; i < pages.length; i++) {
        let elId = pages[i];
        if (elId === "pdf-report-page-[#3]") {
          elId = "pdf-report-page-3";
        }
        
        const el = document.getElementById(elId);
        if (!el) continue;

        const canvas = await html2canvas(el, {
          scale: 2, // High DPI for extremely beautiful clean lines & high-resolution text!
          useCORS: true,
          logging: false,
          width: 816,
          height: 1056,
        });

        const imgData = canvas.toDataURL("image/png");

        if (i > 0) {
          pdf.addPage();
        }

        // Exact mapping to full point letter document coordinates: 0,0,612,792
        pdf.addImage(imgData, "PNG", 0, 0, 612, 792, undefined, "FAST");
      }

      pdf.save(
        `${inputs.clientName.trim().replace(/\s+/g, "_")}_Tax_Comparison_Report.pdf`
      );
    } catch (err) {
      console.error("PDF compiling failed:", err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Variable densities depending on modeled years
  const rowCount = result.rothLedger.length;
  const rowPaddingClass = rowCount > 45 ? "py-1" : rowCount > 35 ? "py-1.5" : "py-2";
  const textDensityClass = rowCount > 45 ? "text-[9px]" : rowCount > 35 ? "text-[10px]" : "text-[11px]";
  const headerPaddingClass = rowCount > 35 ? "py-1.5 text-[9px]" : "py-2.5 text-[10px]";

  const download = (
    <button type="button" onClick={generatePDF} disabled={isGeneratingPdf}
      className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md bg-[#4a6f3c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#36522c] disabled:cursor-wait disabled:opacity-75">
      {isGeneratingPdf ? <Loader2 size={16} className="animate-spin" /> : <Printer size={16} />}
      {isGeneratingPdf ? 'Preparing PDF…' : 'Download PDF'}
    </button>
  );

  const balances = [
    ['Annual conversion', money(result.annualConversion)],
    ['Gross retirement income', inputs.noConversionMode === 'income' ? money(result.solvedGrossIncome) : 'RMD only'],
    [`Roth balance at age ${inputs.deathAge}`, money(result.finalRothValue)],
    [`Traditional IRA at age ${inputs.deathAge}`, money(result.finalNoConversionIra)],
  ];

  return (
    <div id="roth-calc-root">
      <div className="calc-grid">
        <CalculatorPanel title="Assumptions" action={<a href="#results" className="text-sm font-semibold text-[#4a6f3c] hover:underline lg:hidden">View results ↓</a>}>
          <div className="calc-card divide-y divide-slate-200 px-4 sm:px-5">
            <FieldGroup title="Account details">
              {field('currentAge', 'Current age', {min: 1, max: 100})}
              {field('initialIraBalance', 'Initial IRA balance', {min: 0, step: 1000, unit: '$'})}
              <div className="col-span-2">{field('bonusRate', 'Annuity premium bonus', {unit: '%', min: 0, max: 50})}</div>
            </FieldGroup>
            <FieldGroup title="Roth conversion">
              {field('conversionYears', 'Conversion years', {min: 1, max: 10})}
              {field('conversionTaxRate', 'Conversion tax rate', {unit: '%', min: 0, max: 100, step: 0.5})}
              {field('rothReturn', 'Expected return', {unit: '%'})}
              {field('rothAnnualFee', 'Annual fee', {unit: '%', step: 0.05})}
            </FieldGroup>
            <FieldGroup title="Traditional IRA">
              <div className="calc-toggle col-span-2" role="group" aria-label="Distribution mode">
                <button type="button" aria-pressed={inputs.noConversionMode === 'income'} onClick={() => update('noConversionMode', 'income')}>Income solve</button>
                <button type="button" aria-pressed={inputs.noConversionMode === 'rmd'} onClick={() => update('noConversionMode', 'rmd')}>RMD only</button>
              </div>
              {field('noConversionReturn', 'Expected return', {unit: '%'})}
              {field('noConversionAnnualFee', 'Annual fee', {unit: '%', step: 0.05})}
              {field('retirementAge', 'Retirement age', {min: 60, max: inputs.deathAge})}
              {field('taxRateAtRetirement', 'Retirement tax rate', {unit: '%', step: 0.5})}
              {field('inflationRate', 'Income inflation', {unit: '%'})}
              {field('deathAge', 'Life expectancy', {min: inputs.currentAge + 1, max: 120})}
            </FieldGroup>
            <FieldGroup title="PDF report details">
              {field('clientName', 'Client name')}
              {field('advisorName', 'Advisor name')}
            </FieldGroup>
          </div>
        </CalculatorPanel>

        <div className="min-w-0 scroll-mt-40" id="results">
          <CalculatorPanel title="Projected taxes" action={download}>
            <div className="space-y-4">
              <SummaryCards metrics={[
                ['Without conversion', money(result.noConversionTaxes)],
                ['With conversion', money(result.rothConversionTaxes)],
                [result.taxDifference > 0 ? 'Less tax with Roth' : result.taxDifference < 0 ? 'More tax with Roth' : 'Tax difference', money(Math.abs(result.taxDifference))],
              ]} />
              <div className="calc-card p-4 sm:p-5">
                <h3 className="text-xl font-semibold">Cumulative taxes paid</h3>
                <p className="mt-1 text-sm text-slate-600">Projected taxes from age {inputs.currentAge + 1} through {inputs.deathAge}, with and without a {inputs.conversionYears}-year conversion.</p>
                <ChartKey strategy="Roth conversion" comparison="Traditional IRA" />
                <div className="mt-4 h-56 sm:h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="age" tick={{fontSize: 12, fill: '#475569'}} minTickGap={16} tickLine={false} axisLine={false} tickMargin={8} />
                      <YAxis tick={{fontSize: 12, fill: '#475569'}} tickFormatter={v => axisCurrency.format(v)} tickLine={false} axisLine={false} />
                      <Tooltip formatter={val => money(Number(val))} labelFormatter={age => 'Age ' + age}
                        contentStyle={{borderRadius: 6, borderColor: '#e2e8f0', fontSize: 13}} />
                      <Line type="monotone" dataKey="Roth Conversion Taxes" name="Roth conversion" stroke="#4a6f3c" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                      <Line type="monotone" dataKey="No-Conversion Taxes" name="Traditional IRA" stroke="#555c66" strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <dl className="calc-card grid sm:grid-cols-2">
                {balances.map(([label, value]) => (
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-slate-200 px-4 py-4 [&:not(:first-child)]:border-t sm:block sm:even:border-l sm:py-5 sm:[&:nth-child(2)]:border-t-0" key={label}>
                    <dt className="text-sm text-slate-600">{label}</dt>
                    <dd className="font-display text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </CalculatorPanel>
        </div>
      </div>

      <div className="mt-8 space-y-5">
        <h2 className="text-2xl font-bold">Year-by-year projections</h2>
        <LedgerTable title="Roth conversion" headings={['Age', 'Starting IRA', 'Converted amount', 'Conversion tax', 'Ending IRA', 'Roth balance', 'Cumulative taxes']}
          rows={result.rothLedger} values={row => [row.iraStart, row.distribution, row.taxPaid, row.iraEnd, row.rothValue, row.cumulativeTax]} />
        <LedgerTable title="Traditional IRA without conversion" traditional
          headings={['Age', 'Starting IRA', 'Distribution', 'Distribution tax', 'Ending IRA', 'Cumulative taxes', 'After-tax balance']}
          rows={result.noConversionLedger} values={row => [row.iraStart, row.distribution, row.taxPaid, row.iraEnd, row.cumulativeTax, row.iraEnd * (1 - iraTaxRate(inputs, row.age))]} />
      </div>

      {/* ========================================================= */}
      {/* PERFECT 3-PAGE OFF-SCREEN PDF REPORT COVER & DATA JOURNALS */}
      {/* ========================================================= */}
      <div
        style={{
          position: "absolute",
          left: "-9999px",
          top: "-9999px",
          width: "816px",
          backgroundColor: "#f8fafc",
          fontFamily: "Inter, sans-serif",
          color: "#0f172a"
        }}
      >
        {/* PAGE 1: TAX COMPARISON COVER REPORT */}
        <div
          id="pdf-report-page-1"
          style={{ 
            width: "816px", 
            height: "1056px", 
            backgroundColor: "#ffffff", 
            borderTop: "8px solid #7cb342", 
            boxSizing: "border-box" 
          }}
          className="p-[40px] flex flex-col justify-between relative shadow-sm"
        >
          {/* Top segment block */}
          <div className="space-y-6">
            {/* Header section identical to client screenshot */}
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="text-[10px] font-black tracking-widest uppercase block" style={{ color: '#7cb342' }}>
                  Roth Conversion Analysis
                </span>
                <h2 className="text-[28px] font-black tracking-tight leading-none" style={{ color: '#0f172a' }}>
                  Tax Comparison Report
                </h2>
                <p className="text-[11px] font-medium" style={{ color: '#94a3b8' }}>
                  Tax comparison through age {inputs.deathAge}
                </p>
              </div>
              <div className="text-right space-y-2">
                <div>
                  <div className="text-[8px] font-black uppercase tracking-widest" style={{ color: '#94a3b8' }}>
                    Prepared For
                  </div>
                  <div className="text-[12px] font-extrabold leading-none" style={{ color: '#1e293b' }}>
                    {inputs.clientName || "Valued Client"}
                  </div>
                </div>
                <div>
                  <div className="text-[8px] font-black uppercase tracking-widest leading-none" style={{ color: '#94a3b8' }}>
                    Advisor
                  </div>
                  <div className="text-[12px] font-extrabold leading-none" style={{ color: '#1e293b' }}>
                    {inputs.advisorName || "Financial Advisor"}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-b my-1" style={{ borderColor: '#f1f5f9' }} />

            {/* Metrics cards row */}
            <div className="grid grid-cols-3 gap-4">
              <div className="border rounded-xl p-3" style={{ borderColor: 'rgba(226, 232, 240, 0.6)', backgroundColor: 'rgba(248, 250, 252, 0.5)' }}>
                <span className="text-[8px] font-bold uppercase tracking-widest block mb-0.5" style={{ color: '#94a3b8' }}>
                  Initial IRA Starting Value
                </span>
                <span className="text-base font-extrabold font-mono" style={{ color: '#1e293b' }}>
                  {money(inputs.initialIraBalance)}
                </span>
              </div>
              <div className="border rounded-xl p-3" style={{ borderColor: 'rgba(226, 232, 240, 0.6)', backgroundColor: 'rgba(248, 250, 252, 0.5)' }}>
                <span className="text-[8px] font-bold uppercase tracking-widest block mb-0.5" style={{ color: '#94a3b8' }}>
                  Current Age
                </span>
                <span className="text-base font-extrabold font-mono" style={{ color: '#1e293b' }}>
                  {inputs.currentAge}
                </span>
              </div>
              <div className="border rounded-xl p-3" style={{ borderColor: 'rgba(226, 232, 240, 0.6)', backgroundColor: 'rgba(248, 250, 252, 0.5)' }}>
                <span className="text-[8px] font-bold uppercase tracking-widest block mb-0.5" style={{ color: '#94a3b8' }}>
                  Projection Through
                </span>
                <span className="text-base font-extrabold font-mono" style={{ color: '#1e293b' }}>
                  Age {inputs.deathAge}
                </span>
              </div>
            </div>

            {/* Advantage Strategy block with vertical left green line */}
            <div className="grid grid-cols-12 gap-4 items-stretch">
              {/* Box 1 (PROJECTED TAX ADVANTAGE) */}
              <div 
                className="col-span-8 text-white rounded-2xl p-5 flex flex-col justify-between min-h-[148px] relative overflow-hidden"
                style={{ backgroundColor: '#1e293b', borderLeft: '10px solid #7cb342' }}
              >
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider block mb-1" style={{ color: '#cbd5e1' }}>
                    PROJECTED TAX ADVANTAGE @ AGE {inputs.deathAge}
                  </span>
                  <div className="text-4xl font-black font-mono tracking-tight leading-none" style={{ color: '#ffffff' }}>
                    {money(Math.abs(result.taxDifference))}
                  </div>
                </div>
                <p className="text-[10px] font-medium leading-relaxed leading-none mt-2" style={{ color: '#cbd5e1' }}>
                  {result.taxDifference >= 0
                    ? `Projected tax savings versus the traditional IRA path through age ${inputs.deathAge}.`
                    : "Traditional IRA presents smaller cumulative tax liability over the model timeframe."}
                </p>
              </div>

              {/* Box 2 & 3 custom details Column layout */}
              <div className="col-span-4 flex flex-col gap-3">
                <div 
                  className="border rounded-2xl p-3 flex flex-col justify-center flex-1"
                  style={{ borderColor: 'rgba(226, 232, 240, 0.6)', backgroundColor: '#ffffff' }}
                >
                  <span className="text-[8px] font-bold uppercase tracking-wider block mb-0.5" style={{ color: '#94a3b8' }}>
                    TOTAL IRA TAXES @ AGE {inputs.deathAge}
                  </span>
                  <span className="text-base font-black font-mono" style={{ color: '#1e293b' }}>
                    {money(result.noConversionTaxes)}
                  </span>
                </div>
                <div 
                  className="border rounded-2xl p-3 flex flex-col justify-center flex-1"
                  style={{ borderColor: 'rgba(226, 232, 240, 0.6)', backgroundColor: '#ffffff' }}
                >
                  <span className="text-[8px] font-bold uppercase tracking-wider block mb-0.5" style={{ color: '#94a3b8' }}>
                    TOTAL ROTH TAXES @ AGE {inputs.deathAge}
                  </span>
                  <span className="text-base font-black font-mono" style={{ color: '#7cb342' }}>
                    {money(result.rothConversionTaxes)}
                  </span>
                </div>
              </div>
            </div>

            {/* Lower detailed section */}
            <div className="grid grid-cols-12 gap-5 items-stretch pt-2">
              {/* Left Details column */}
              <div 
                className="col-span-5 border rounded-2xl p-4 space-y-3.5"
                style={{ borderColor: 'rgba(226, 232, 240, 0.6)', backgroundColor: '#ffffff' }}
              >
                <span className="text-[12px] font-black tracking-tight block" style={{ color: '#1e293b' }}>
                  Scenario Inputs
                </span>
                <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-[9px] font-medium leading-tight" style={{ color: '#475569' }}>
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      RETIREMENT AGE
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>{inputs.retirementAge}</span>
                  </div>
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      NO-CONVERSION MODE
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>
                      {inputs.noConversionMode === "income" ? "Income Solve" : "RMD Only"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      CONVERSION YEARS
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>{inputs.conversionYears}</span>
                  </div>
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      BONUS
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>
                      {inputs.bonusRate * 100}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      CONVERSION TAX RATE
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>
                      {percent(inputs.conversionTaxRate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      TAX RATE AT RETIREMENT
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>
                      {percent(inputs.taxRateAtRetirement)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      ROTH RETURN
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>
                      {percent(inputs.rothReturn)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      IRA RETURN
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>
                      {percent(inputs.noConversionReturn)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      ROTH ANNUAL FEE
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>
                      {percent(inputs.rothAnnualFee)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      IRA ANNUAL FEE
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>
                      {percent(inputs.noConversionAnnualFee)}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[8px] font-black uppercase tracking-wide block" style={{ color: '#94a3b8' }}>
                      INCOME INFLATION
                    </span>
                    <span className="font-bold" style={{ color: '#1e293b' }}>
                      {percent(inputs.inflationRate)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Graph column */}
              <div 
                className="col-span-7 border rounded-2xl p-4 flex flex-col justify-between"
                style={{ borderColor: 'rgba(226, 232, 240, 0.6)', backgroundColor: '#ffffff' }}
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[12px] font-black tracking-tight block" style={{ color: '#1e293b' }}>
                    Projected Taxes Paid
                  </span>
                  <span className="text-[9px] uppercase tracking-wide font-medium" style={{ color: '#64748b' }}>
                    Through age {inputs.deathAge}
                  </span>
                </div>

                {/* Inline SVG Chart Canvas */}
                <div className="h-[148px] w-full rounded-xl overflow-hidden py-1" style={{ backgroundColor: 'rgba(248, 250, 252, 0.2)' }}>
                  <PdfLineChart
                    data={pdfChartData}
                    maxTax={pdfMaxTax}
                    startAge={inputs.currentAge + 1}
                    endAge={inputs.deathAge}
                  />
                </div>

                {/* Sub legends label */}
                <div className="flex items-center justify-center gap-6 text-[8px] font-bold tracking-wider uppercase mt-1" style={{ color: '#64748b' }}>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#475569" }} /> No-conversion taxes
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#7cb342" }} /> Roth conversion taxes
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Page 1 of 3 */}
          <div className="space-y-3.5 border-t pt-3" style={{ borderColor: '#f1f5f9' }}>
            <p className="text-[7.5px] leading-relaxed leading-normal font-medium" style={{ color: '#94a3b8' }}>
              Hypothetical projection based on stated assumptions. This is not tax, legal, or investment advice. Consult qualified professionals before making Roth conversion decisions.
            </p>
            <div className="flex justify-between items-center text-[9px] font-semibold uppercase tracking-wider" style={{ color: '#94a3b8' }}>
              <span>Roth Conversion Tax Comparison</span>
              <span className="font-mono">1/3</span>
            </div>
          </div>
        </div>

        {/* PAGE 2: ROTH STRATEGY LEDGER DATA JOURNAL */}
        <div
          id="pdf-report-page-2"
          style={{ 
            width: "816px", 
            height: "1056px", 
            backgroundColor: "#ffffff", 
            borderTop: "8px solid #7cb342", 
            boxSizing: "border-box" 
          }}
          className="p-[40px] flex flex-col justify-between relative shadow-sm"
        >
          <div className="space-y-4">
            <div className="flex justify-between items-baseline">
              <div className="space-y-0.5">
                <h2 className="text-[20px] font-black tracking-tight leading-none" style={{ color: '#0f172a' }}>
                  Roth Conversion Ledger
                </h2>
                <p className="text-[9.5px] font-medium" style={{ color: '#94a3b8' }}>
                  {firstRothStartingMatchAge ? (
                    <>
                      Highlighted row first reaches the original IRA starting value of{" "}
                      <span className="font-bold" style={{ color: '#334155' }}>{money(inputs.initialIraBalance)}</span>.
                    </>
                  ) : (
                    "Granular comparative ledger modeling required conversions and total taxes paid."
                  )}
                </p>
              </div>
              <span className="text-[9px] font-mono font-bold uppercase" style={{ color: '#94a3b8' }}>
                Rows 1-{result.rothLedger.length} of {result.rothLedger.length}
              </span>
            </div>

            {/* Standard Data Table */}
            <div className="overflow-x-auto rounded-xl overflow-hidden border" style={{ borderColor: '#f1f5f9' }}>
              <table className="w-full text-left border-collapse leading-tight">
                <thead>
                  <tr className="font-bold" style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #f1f5f9', color: '#64748b' }}>
                    <th className={`${headerPaddingClass} px-2 font-black uppercase text-[8px] tracking-wide text-left`}>Age</th>
                    <th className={`${headerPaddingClass} px-2 font-black uppercase text-[8px] tracking-wide text-right`}>IRA Start</th>
                    <th className={`${headerPaddingClass} px-2 font-black uppercase text-[8px] tracking-wide text-right`}>Conversion</th>
                    <th className={`${headerPaddingClass} px-2 font-black uppercase text-[8px] tracking-wide text-right`}>Tax Paid</th>
                    <th className={`${headerPaddingClass} px-2 font-black uppercase text-[8px] tracking-wide text-right`}>IRA End</th>
                    <th className={`${headerPaddingClass} px-2 font-black uppercase text-[8px] tracking-wide text-right`}>Roth Value</th>
                    <th className={`${headerPaddingClass} px-2 font-black uppercase text-[8px] tracking-wide text-right`}>Cum. Tax</th>
                    <th className={`${headerPaddingClass} px-2 font-black uppercase text-[8px] tracking-wide text-right`}>Tax Advantage</th>
                  </tr>
                </thead>
                <tbody className={`${textDensityClass} font-mono`} style={{ color: '#334155' }}>
                  {result.rothLedger.map((row) => {
                    const tradRow = result.noConversionLedger.find((tr) => tr.age === row.age) || {
                      cumulativeTax: 0,
                    };
                    const isMatch = row.age === firstRothStartingMatchAge;
                    const advantageVal = tradRow.cumulativeTax - row.cumulativeTax;

                    return (
                      <tr
                        key={`pdf-roth-${row.age}`}
                        className={rowPaddingClass}
                        style={{
                          borderBottom: '1px solid rgba(241, 245, 249, 0.6)',
                          backgroundColor: isMatch ? 'rgba(124, 179, 66, 0.1)' : 'transparent',
                          fontWeight: isMatch ? 'bold' : 'normal',
                          color: isMatch ? '#0f172a' : '#334155',
                          ...(isMatch ? { borderTop: '1px solid rgba(124, 179, 66, 0.3)', borderBottom: '1px solid rgba(124, 179, 66, 0.3)' } : {})
                        }}
                      >
                        <td className="px-2 font-sans font-bold text-left" style={{ color: isMatch ? '#000000' : '#0f172a' }}>{row.age}</td>
                        <td className="px-2 text-right">{money(row.iraStart)}</td>
                        <td className="px-2 text-right font-bold" style={{ color: row.distribution > 0 ? '#047857' : 'inherit' }}>{money(row.distribution)}</td>
                        <td className="px-2 text-right">{money(row.taxPaid)}</td>
                        <td className="px-2 text-right">{money(row.iraEnd)}</td>
                        <td className="px-2 text-right font-bold" style={{ color: '#4338ca' }}>{money(row.rothValue)}</td>
                        <td className="px-2 text-right font-semibold">{money(row.cumulativeTax)}</td>
                        <td className="px-2 text-right font-bold" style={{ color: advantageVal > 0 ? '#059669' : advantageVal < 0 ? '#e11d48' : 'inherit' }}>
                          {formatAdvantage(advantageVal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Page 2 of 3 */}
          <div className="flex justify-between items-center text-[9px] font-semibold uppercase tracking-wider pt-3 border-t" style={{ borderColor: '#f1f5f9', color: '#94a3b8' }}>
            <span>Roth Conversion Tax Comparison</span>
            <span className="font-mono">2/3</span>
          </div>
        </div>

        {/* PAGE 3: TRADITIONAL ACCOUNT BALANCE JOURNALS */}
        <div
          id="pdf-report-page-3"
          style={{ 
            width: "816px", 
            height: "1056px", 
            backgroundColor: "#ffffff", 
            borderTop: "8px solid #475569", 
            boxSizing: "border-box" 
          }}
          className="p-[40px] flex flex-col justify-between relative shadow-sm"
        >
          <div className="space-y-4">
            <div className="flex justify-between items-baseline">
              <div className="space-y-0.5">
                <h2 className="text-[20px] font-black tracking-tight leading-none" style={{ color: '#0f172a' }}>
                  IRA Account Balance
                </h2>
                <p className="text-[9.5px] font-medium font-sans" style={{ color: '#94a3b8' }}>
                  Projected IRA account balance and after-tax value by age.
                </p>
              </div>
              <span className="text-[9px] font-mono font-bold uppercase" style={{ color: '#94a3b8' }}>
                Rows 1-{result.noConversionLedger.length} of {result.noConversionLedger.length}
              </span>
            </div>

            {/* Standard Data Table */}
            <div className="overflow-x-auto rounded-xl overflow-hidden border" style={{ borderColor: '#f1f5f9' }}>
              <table className="w-full text-left border-collapse leading-tight">
                <thead>
                  <tr className="font-bold" style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #f1f5f9', color: '#64748b' }}>
                    <th className={`${headerPaddingClass} px-3 font-black uppercase text-[8.5px] tracking-wide text-left`}>Age</th>
                    <th className={`${headerPaddingClass} px-3 font-black uppercase text-[8.5px] tracking-wide text-right`}>Traditional Start Balance</th>
                    <th className={`${headerPaddingClass} px-3 font-black uppercase text-[8.5px] tracking-wide text-right`}>Distribution</th>
                    <th className={`${headerPaddingClass} px-3 font-black uppercase text-[8.5px] tracking-wide text-right`}>Tax Paid</th>
                    <th className={`${headerPaddingClass} px-3 font-black uppercase text-[8.5px] tracking-wide text-right`}>Ending Account Balance</th>
                    <th className={`${headerPaddingClass} px-3 font-black uppercase text-[8.5px] tracking-wide text-right`}>Cumulative Taxes Paid</th>
                    <th className={`${headerPaddingClass} px-3 font-black uppercase text-[8.5px] tracking-wide text-right`}>Expected After-Tax Net Wealth</th>
                  </tr>
                </thead>
                <tbody className={`${textDensityClass} font-mono`} style={{ color: '#334155' }}>
                  {result.noConversionLedger.map((row) => {
                    const afterTaxTraditionalEnd = row.iraEnd * (1 - iraTaxRate(inputs, row.age));
                    return (
                      <tr 
                        key={`pdf-trad-${row.age}`} 
                        className={rowPaddingClass}
                        style={{ borderBottom: '1px solid rgba(241, 245, 249, 0.6)', color: '#334155' }}
                      >
                        <td className="px-3 font-sans font-bold text-left" style={{ color: '#0f172a' }}>{row.age}</td>
                        <td className="px-3 text-right">{money(row.iraStart)}</td>
                        <td className="px-3 text-right font-semibold" style={{ color: '#c2410c' }}>{money(row.distribution)}</td>
                        <td className="px-3 text-right">{money(row.taxPaid)}</td>
                        <td className="px-3 text-right">{money(row.iraEnd)}</td>
                        <td className="px-3 text-right font-semibold">{money(row.cumulativeTax)}</td>
                        <td className="px-3 text-right font-bold" style={{ color: '#047857' }}>{money(afterTaxTraditionalEnd)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Page 3 of 3 */}
          <div className="flex justify-between items-center text-[9px] font-semibold uppercase tracking-wider pt-3 border-t" style={{ borderColor: 'rgba(203, 213, 225, 0.5)', color: '#94a3b8' }}>
            <span>Roth Conversion Tax Comparison</span>
            <span className="font-mono">3/3</span>
          </div>
        </div>
      </div>
    </div>
  );
}
