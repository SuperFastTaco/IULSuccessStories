/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Moon, 
  Sun, 
  Search, 
  Menu, 
  Facebook, 
  Info, 
  Mail,
  ChevronRight,
  X,
  ArrowRight,
  TrendingUp,
  Shield,
  ShieldCheck,
  Zap,
  BookOpen,
  PlayCircle,
  FileText,
  Clock,
  ExternalLink,
  Link as LinkIcon,
  Check,
  Share2,
  Calculator,
  Activity,
  Terminal,
  AlertCircle,
  Trash2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  RotateCw,
  Headphones,
  Database,
  RefreshCw
} from 'lucide-react';
import { initAuth, googleSignIn, logout, fetchSpreadsheetValues } from './utils/firebaseAuth';
import { motion, AnimatePresence } from 'motion/react';
import RothConversionCalculator from './components/RothConversionCalculator';
import ErrorBoundary from './components/ErrorBoundary';
import { 
  LineChart, 
  Line, 
  BarChart,
  Bar,
  Cell,
  AreaChart,
  Area,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

// Keep the large historical dataset in memory while users move between pages.
let cachedIndexPayload: any = null;
let cachedIndexSeriesMaps: Map<string, Map<string, number>> | null = null;

const CopyLinkButton = ({ nav, storyId, educationId, className, iconOnly = false }: { nav?: string, storyId?: number, educationId?: number, className?: string, iconOnly?: boolean }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const params = new URLSearchParams();
    if (nav) params.set('nav', nav);
    if (storyId) params.set('story', storyId.toString());
    if (educationId) params.set('education', educationId.toString());
    
    const url = `${window.location.origin}${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button 
      onClick={handleCopy}
      title="Copy link to clipboard"
      className={`flex items-center gap-2 transition-all transition-colors ${iconOnly ? 'w-10 h-10 rounded-full border flex items-center justify-center p-0' : 'px-4 py-2 rounded-xl text-xs font-bold'} ${
        copied 
          ? 'bg-green-500 text-white border-green-500' 
          : 'bg-white/5 border-white/10 dark:border-slate-800 text-slate-400 hover:text-primary hover:border-primary hover:bg-primary/5 shadow-sm'
      } ${className || ''}`}
    >
      {copied ? <Check size={16} /> : <Share2 size={16} />}
      {!iconOnly && (copied ? "Copied!" : "Share")}
    </button>
  );
};

const ArticleChart = ({ type }: { type: string; key?: React.Key }) => {
  const formatCurrencyCompact = (v: any) => {
    const num = Number(v);
    if (isNaN(num)) return v;
    if (num >= 1000000) return `$${(num / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
    if (num >= 1000) return `$${Math.round(num / 1000).toLocaleString()}k`;
    return `$${num}`;
  };

  const cardClass = "w-full bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-lg my-9 border border-slate-200 dark:border-slate-800";
  const titleClass = "text-base font-bold mb-4 text-slate-900 dark:text-white tracking-tight";
  const footnoteClass = "text-[13px] text-slate-500 dark:text-slate-400 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 leading-relaxed";
  const tooltipStyle = {
    borderRadius: '6px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 4px 12px rgb(15 23 42 / 0.08)',
    fontSize: '12px',
    padding: '8px 10px'
  };

  if (type === 'term-cost') {
    const data = [
      { age: 30, cost: 200 },
      { age: 40, cost: 350 },
      { age: 50, cost: 800 },
      { age: 60, cost: 2500 },
      { age: 70, cost: 8000 },
      { age: 80, cost: 25000 },
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>The "Fatal Flaw" of Term Insurance: Rising Annual Cost</h4>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 14, left: 16, bottom: 22 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="age" tick={{ fontSize: 12, fill: '#64748b' }} label={{ value: 'Age', position: 'insideBottom', offset: -12, fontSize: 12, fill: '#64748b' }} />
              <YAxis width={72} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={formatCurrencyCompact} label={{ value: 'Annual Premium ($)', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Annual Cost']}
              />
              <Line type="monotone" dataKey="cost" stroke="#dc2626" strokeWidth={2.5} dot={{ r: 4.5, fill: '#ffffff', stroke: '#dc2626', strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>By age 80, annual term premiums become prohibitively expensive, forcing most policyholders to drop coverage before a claim is ever paid.</p>
      </div>
    );
  }

  if (type === 'iul-floor') {
    const data = [
      { year: '2000', sp500: -9.1, iul: 0 },
      { year: '2001', sp500: -11.9, iul: 0 },
      { year: '2002', sp500: -22.1, iul: 0 },
      { year: '2003', sp500: 28.7, iul: 12 },
      { year: '2004', sp500: 10.9, iul: 10.9 },
      { year: '2005', sp500: 4.9, iul: 4.9 },
      { year: '2006', sp500: 15.8, iul: 12 },
      { year: '2007', sp500: 5.5, iul: 5.5 },
      { year: '2008', sp500: -37.0, iul: 0 },
      { year: '2009', sp500: 26.5, iul: 12 },
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>IUL 0% Floor vs. S&P 500 (Historical Example)</h4>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 10, left: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis width={60} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => `${val}%`} label={{ value: 'Annual Return (%)', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`${value}%`, '']}
              />
              <Legend verticalAlign="top" height={34} wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="sp500" name="S&P 500" fill="#94a3b8" radius={[2, 2, 0, 0]}>
                {data.map((entry, idx) => (
                  <Cell key={`sp-${idx}`} fill={entry.sp500 < 0 ? '#dc2626' : '#94a3b8'} />
                ))}
              </Bar>
              <Bar dataKey="iul" name="IUL (0% Floor / 12% Cap)" fill="#6d9b4c" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>Illustrative comparison of calendar-year S&P 500 returns versus a hypothetical 0% floor / 12% cap index crediting rule (before policy charges).</p>
      </div>
    );
  }

  if (type === 'mortality-gap') {
    const data = [
      { year: 1, savings: 15000, iul: 1000000 },
      { year: 2, savings: 30000, iul: 1000000 },
      { year: 3, savings: 45000, iul: 1000000 },
      { year: 4, savings: 60000, iul: 1000000 },
      { year: 5, savings: 75000, iul: 1000000 },
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>The "Safety Net" Gap: Traditional Savings vs. IUL Death Benefit</h4>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 10, left: 16, bottom: 22 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#64748b' }} label={{ value: 'Year', position: 'insideBottom', offset: -12, fontSize: 12, fill: '#64748b' }} />
              <YAxis width={72} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={formatCurrencyCompact} label={{ value: 'Value ($)', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`$${Number(value).toLocaleString()}`, '']}
              />
              <Legend verticalAlign="top" height={34} wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="savings" name="Traditional Savings" fill="#94a3b8" radius={[2, 2, 0, 0]} />
              <Bar dataKey="iul" name="IUL Death Benefit" fill="#6d9b4c" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>IUL provides an immediate tax-free family safety net from day one—coverage that traditional savings takes decades to accumulate.</p>
      </div>
    );
  }

  if (type === 'tax-history') {
    const data = [
      { year: '1913', rate: 7 },
      { year: '1918', rate: 77 },
      { year: '1925', rate: 25 },
      { year: '1935', rate: 63 },
      { year: '1944', rate: 94 },
      { year: '1954', rate: 91 },
      { year: '1964', rate: 77 },
      { year: '1981', rate: 70 },
      { year: '1988', rate: 28 },
      { year: '2000', rate: 39.6 },
      { year: '2018', rate: 37 },
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>U.S. Historical Top Marginal Tax Rates</h4>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 12, left: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis width={60} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => `${val}%`} label={{ value: 'Tax Rate (%)', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`${value}%`, 'Top Rate']}
              />
              <Line type="stepAfter" dataKey="rate" stroke="#363636" strokeWidth={2.5} dot={{ r: 3.5, fill: '#ffffff', stroke: '#363636', strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>Current marginal rates remain low relative to the past century of U.S. tax history.</p>
      </div>
    );
  }

  if (type === 'market-recovery') {
    const data = [
      { loss: 10, recovery: 11 },
      { loss: 20, recovery: 25 },
      { loss: 30, recovery: 43 },
      { loss: 40, recovery: 67 },
      { loss: 50, recovery: 100 },
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>The Asymmetric Math of Market Losses</h4>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 10, right: 20, left: 16, bottom: 22 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} label={{ value: 'Gain Needed to Break Even (%)', position: 'insideBottom', offset: -12, fontSize: 12, fill: '#64748b' }} />
              <YAxis width={82} dataKey="loss" type="category" tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => `-${val}%`} label={{ value: 'Market Loss', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`+${value}%`, 'Gain Needed to Recover']}
              />
              <Bar dataKey="recovery" name="Gain Needed to Break Even" fill="#dc2626" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>A 50% loss requires a 100% gain just to get back to zero. An IUL's 0% index floor prevents negative index crediting years.</p>
      </div>
    );
  }

  if (type === 'sp500-history') {
    const data = [
      { year: '1990', value: 330 },
      { year: '1991', value: 417 },
      { year: '1992', value: 435 },
      { year: '1993', value: 466 },
      { year: '1994', value: 459 },
      { year: '1995', value: 615 },
      { year: '1996', value: 740 },
      { year: '1997', value: 970 },
      { year: '1998', value: 1229 },
      { year: '1999', value: 1469 },
      { year: '2000', value: 1320 },
      { year: '2001', value: 1148 },
      { year: '2002', value: 879 },
      { year: '2003', value: 1111 },
      { year: '2004', value: 1211 },
      { year: '2005', value: 1248 },
      { year: '2006', value: 1418 },
      { year: '2007', value: 1468 },
      { year: '2008', value: 903 },
      { year: '2009', value: 1115 },
      { year: '2010', value: 1257 },
      { year: '2011', value: 1257 },
      { year: '2012', value: 1426 },
      { year: '2013', value: 1848 },
      { year: '2014', value: 2058 },
      { year: '2015', value: 2043 },
      { year: '2016', value: 2238 },
      { year: '2017', value: 2673 },
      { year: '2018', value: 2506 },
      { year: '2019', value: 3230 },
      { year: '2020', value: 3756 },
      { year: '2021', value: 4766 },
      { year: '2022', value: 3839 },
      { year: '2023', value: 4769 },
      { year: '2024', value: 5000 },
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>Historical S&P 500 Price Index</h4>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 12, left: 10, bottom: 22 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="year" minTickGap={30} tick={{ fontSize: 12, fill: '#64748b' }} label={{ value: 'Year', position: 'insideBottom', offset: -12, fontSize: 12, fill: '#64748b' }} />
              <YAxis width={60} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => Math.round(val).toLocaleString()} label={{ value: 'Index Value', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [Math.round(Number(value)).toLocaleString(), 'Index Value']}
              />
              <Line type="linear" dataKey="value" stroke="#363636" strokeWidth={2} dot={false} activeDot={{ r: 5, fill: '#6d9b4c' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>Long-term upward movement punctuated by sharp drawdowns—yet the index has never stayed flat or negative for more than three consecutive years.</p>
      </div>
    );
  }

  if (type === 'treasury-10yr') {
    const data = [
      { year: '1974', rate: 7.56 }, { year: '1975', rate: 7.99 }, { year: '1976', rate: 7.61 },
      { year: '1977', rate: 7.42 }, { year: '1978', rate: 8.41 }, { year: '1979', rate: 9.43 },
      { year: '1980', rate: 11.43 }, { year: '1981', rate: 13.92 }, { year: '1982', rate: 13.00 },
      { year: '1983', rate: 11.10 }, { year: '1984', rate: 12.44 }, { year: '1985', rate: 10.62 },
      { year: '1986', rate: 7.67 }, { year: '1987', rate: 8.39 }, { year: '1988', rate: 8.85 },
      { year: '1989', rate: 8.49 }, { year: '1990', rate: 8.55 }, { year: '1991', rate: 7.86 },
      { year: '1992', rate: 7.01 }, { year: '1993', rate: 5.87 }, { year: '1994', rate: 7.09 },
      { year: '1995', rate: 6.57 }, { year: '1996', rate: 6.44 }, { year: '1997', rate: 6.35 },
      { year: '1998', rate: 5.26 }, { year: '1999', rate: 5.65 }, { year: '2000', rate: 6.03 },
      { year: '2001', rate: 5.02 }, { year: '2002', rate: 4.61 }, { year: '2003', rate: 4.01 },
      { year: '2004', rate: 4.27 }, { year: '2005', rate: 4.29 }, { year: '2006', rate: 4.80 },
      { year: '2007', rate: 4.63 }, { year: '2008', rate: 3.66 }, { year: '2009', rate: 3.26 },
      { year: '2010', rate: 3.22 }, { year: '2011', rate: 2.78 }, { year: '2012', rate: 1.80 },
      { year: '2013', rate: 2.35 }, { year: '2014', rate: 2.54 }, { year: '2015', rate: 2.14 },
      { year: '2016', rate: 1.84 }, { year: '2017', rate: 2.33 }, { year: '2018', rate: 2.91 },
      { year: '2019', rate: 2.14 }, { year: '2020', rate: 0.89 }, { year: '2021', rate: 1.45 },
      { year: '2022', rate: 2.95 }, { year: '2023', rate: 3.96 }, { year: '2024', rate: 4.20 }
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>10-Year U.S. Treasury Yield (Last 50 Years)</h4>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 12, left: 10, bottom: 22 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="year" minTickGap={30} tick={{ fontSize: 12, fill: '#64748b' }} label={{ value: 'Year', position: 'insideBottom', offset: -12, fontSize: 12, fill: '#64748b' }} />
              <YAxis width={60} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => `${val}%`} label={{ value: 'Yield (%)', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`${value}%`, 'Yield']}
              />
              <Line type="linear" dataKey="rate" stroke="#6d9b4c" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>Even across a 40-year multi-generational decline in interest rates, yields never stayed at zero.</p>
      </div>
    );
  }

  if (type === 'iul-bucket') {
    return (
      <div className={`${cardClass} flex flex-col items-center justify-center`}>
        <h4 className={`${titleClass} self-start w-full`}>The IUL "Bucket Strategy"</h4>
        <div className="py-6 flex items-center justify-center">
          <div className="relative w-44 h-56 border-2 border-slate-300 dark:border-slate-600 border-t-0 rounded-b-lg overflow-hidden bg-slate-50 dark:bg-slate-900/50">
            {/* Water/Cash */}
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: '80%' }}
              transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }}
              className="absolute bottom-0 w-full bg-primary/30 border-t-2 border-primary flex flex-col items-center justify-center"
            >
              <span className="text-[#4A6F3C] dark:text-primary font-bold text-xs tracking-wider">CASH VALUE</span>
            </motion.div>
            {/* Spigot */}
            <div className="absolute -right-4 bottom-8 w-8 h-3.5 bg-slate-400 rounded-sm" />
            <motion.div
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="absolute -right-6 bottom-4 w-1 h-7 bg-slate-400/60 rounded-full"
            />
            <div className="absolute -right-24 bottom-7 text-[10px] font-bold text-slate-500 leading-tight">INSURANCE COSTS<br/>(The Spigot)</div>
          </div>
        </div>
        <p className={`${footnoteClass} w-full`}>
          Maximize the "water" (premium) up to IRS limits while minimizing the "spigot" (insurance costs) through the lowest allowable death benefit.
        </p>
      </div>
    );
  }

  if (type === 'max-funded-ledger') {
    const data = [
      { year: 1, premium: "227,223", rate: "6.86%", accum: "195,799", deathBenefit: "3,845,395" },
      { year: 2, premium: "227,223", rate: "6.86%", accum: "403,511", deathBenefit: "4,053,107" },
      { year: 3, premium: "227,223", rate: "6.86%", accum: "623,766", deathBenefit: "4,273,362" },
      { year: 4, premium: "227,223", rate: "6.86%", accum: "857,371", deathBenefit: "4,506,967" },
      { year: 5, premium: "227,223", rate: "6.86%", accum: "1,105,293", deathBenefit: "4,754,889" },
      { year: 6, premium: "227,223", rate: "6.86%", accum: "1,370,451", deathBenefit: "5,020,047" },
      { year: 7, premium: "227,223", rate: "6.86%", accum: "1,654,086", deathBenefit: "5,303,682" },
      { year: 8, premium: "0", rate: "6.86%", accum: "1,735,011", deathBenefit: "3,649,596" },
      { year: 9, premium: "0", rate: "6.86%", accum: "1,822,289", deathBenefit: "3,649,596" },
      { year: 10, premium: "0", rate: "6.86%", accum: "1,916,597", deathBenefit: "3,649,596" },
    ];
    return (
      <div className="my-9 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="bg-[#363636] text-white px-5 py-3 text-sm font-bold tracking-tight">
          Illustrated Policy Performance
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left tabular-nums">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 text-xs uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Year</th>
                <th className="py-3 px-4">Premium Paid</th>
                <th className="py-3 px-4">Index Rate</th>
                <th className="py-3 px-4">Accum Value</th>
                <th className="py-3 px-4">Death Benefit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {data.map((row) => (
                <tr key={row.year} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">{row.year}</td>
                  <td className="py-2.5 px-4">${row.premium}</td>
                  <td className="py-2.5 px-4">{row.rate}</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">${row.accum}</td>
                  <td className="py-2.5 px-4">${row.deathBenefit}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#f8f9fa] dark:bg-slate-800/60 font-bold border-t border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white">
              <tr>
                <td className="py-3 px-4">Total</td>
                <td className="py-3 px-4">$1,590,561</td>
                <td className="py-3 px-4">6.86%</td>
                <td className="py-3 px-4"></td>
                <td className="py-3 px-4"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  if (type === 'design-fees') {
    const data = [
      { name: 'Year 5', commission: 61374, correct: 28761 },
      { name: 'Year 20', commission: 181060, correct: 74921 },
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>Cumulative Internal Expenses: Commission vs. Correct Design</h4>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 10, left: 16, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis width={72} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={formatCurrencyCompact} label={{ value: 'Total Expenses ($)', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`$${Number(value).toLocaleString()}`, '']}
              />
              <Legend verticalAlign="top" height={34} wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="commission" name="Commission-Driven Design" fill="#dc2626" radius={[2, 2, 0, 0]} />
              <Bar dataKey="correct" name="Correct (Max-Efficient) Design" fill="#6d9b4c" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>Correct max-efficient policy design cuts cumulative fee drag by over 50%, keeping more dollars compounding inside the policy.</p>
      </div>
    );
  }

  if (type === 'design-growth') {
    const data = [
      { year: 0, commission: 0, correct: 0 },
      { year: 5, commission: 161029, correct: 182390 },
      { year: 10, commission: 391738, correct: 438199 },
      { year: 15, commission: 494243, correct: 597286 },
      { year: 20, commission: 676557, correct: 834678 },
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>Account Value Growth: The Cost of Improper Design</h4>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 15, left: 16, bottom: 22 }}>
              <defs>
                <linearGradient id="colorCorrect" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6d9b4c" stopOpacity={0.22}/>
                  <stop offset="95%" stopColor="#6d9b4c" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorCommission" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#dc2626" stopOpacity={0.08}/>
                  <stop offset="95%" stopColor="#dc2626" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#64748b' }} label={{ value: 'Policy Year', position: 'insideBottom', offset: -12, fontSize: 12, fill: '#64748b' }} />
              <YAxis width={72} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={formatCurrencyCompact} label={{ value: 'Account Value ($)', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`$${Number(value).toLocaleString()}`, '']}
              />
              <Legend verticalAlign="top" height={34} wrapperStyle={{ fontSize: '12px' }} />
              <Area type="monotone" dataKey="correct" name="Correct Design" stroke="#6d9b4c" fillOpacity={1} fill="url(#colorCorrect)" strokeWidth={2.5} />
              <Area type="monotone" dataKey="commission" name="Commission Design" stroke="#dc2626" fillOpacity={1} fill="url(#colorCommission)" strokeWidth={2} strokeDasharray="4 4" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>Proper policy architecture produces $158k+ more cash value over 20 years despite lower total out-of-pocket premiums.</p>
      </div>
    );
  }

  if (type === 'iul-proof-comparison') {
    const data = [
      { year: 2008, actual: 36009, illustrated: 38308 },
      { year: 2009, actual: 71906, illustrated: 78870 },
      { year: 2010, actual: 127078, illustrated: 121871 },
      { year: 2011, actual: 178018, illustrated: 167479 },
      { year: 2012, actual: 217696, illustrated: 215869 },
      { year: 2013, actual: 234299, illustrated: 223172 },
      { year: 2014, actual: 259167, illustrated: 232582 },
      { year: 2015, actual: 282200, illustrated: 242216 },
      { year: 2016, actual: 279632, illustrated: 254557 },
      { year: 2017, actual: 304583, illustrated: 270216 },
      { year: 2018, actual: 330608, illustrated: 286696 },
      { year: 2019, actual: 348300, illustrated: 302563 },
      { year: 2020, actual: 347679, illustrated: 319181 },
      { year: 2021, actual: 386674, illustrated: 335116 },
      { year: 2022, actual: 385900, illustrated: 353831 },
      { year: 2023, actual: 384827, illustrated: 372372 },
      { year: 2024, actual: 418476, illustrated: 391805 },
      { year: 2025, actual: 445940, illustrated: 433299 },
      { year: 2026, actual: 482947, illustrated: 455641 },
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>Actual Performance vs. Original 2008 Illustration</h4>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 15, left: 16, bottom: 16 }}>
              <defs>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6d9b4c" stopOpacity={0.22}/>
                  <stop offset="95%" stopColor="#6d9b4c" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis width={72} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={formatCurrencyCompact} label={{ value: 'Cash Value ($)', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`$${Number(value).toLocaleString()}`, '']}
              />
              <Legend verticalAlign="top" height={34} wrapperStyle={{ fontSize: '12px' }} />
              <Area type="monotone" dataKey="actual" name="Actual Cash Value" stroke="#6d9b4c" fillOpacity={1} fill="url(#colorActual)" strokeWidth={2.5} />
              <Area type="monotone" dataKey="illustrated" name="Original Illustration (5.95%)" stroke="#64748b" fillOpacity={0} strokeDasharray="5 5" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>Despite starting with two consecutive 0% years during the 2008 crash, actual cash value moved ahead of projections by year three.</p>
      </div>
    );
  }

  if (type === 'iul-proof-rates') {
    const data = [
      { year: '08', rate: 0 },
      { year: '09', rate: 0 },
      { year: '10', rate: 18.8 },
      { year: '11', rate: 9.52 },
      { year: '12', rate: 1.76 },
      { year: '13', rate: 7.1 },
      { year: '14', rate: 12.25 },
      { year: '15', rate: 10.15 },
      { year: '16', rate: 0 },
      { year: '17', rate: 8.59 },
      { year: '18', rate: 8.24 },
      { year: '19', rate: 5.18 },
      { year: '20', rate: 0 },
      { year: '21', rate: 12.39 },
      { year: '22', rate: 0 },
      { year: '23', rate: 0 },
      { year: '24', rate: 9.1 },
      { year: '25', rate: 6.87 },
      { year: '26', rate: 8.94 },
    ];
    return (
      <div className={cardClass}>
        <h4 className={titleClass}>Annual Index Interest Credits (2008–2026)</h4>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis width={60} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => `${val}%`} label={{ value: 'Interest Credit (%)', angle: -90, position: 'insideLeft', offset: 6, fontSize: 12, fill: '#64748b' }} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`${value}%`, 'Interest Credit']}
              />
              <Bar dataKey="rate" fill="#6d9b4c" radius={[2, 2, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.rate === 0 ? '#dc2626' : '#6d9b4c'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className={footnoteClass}>Six years of 0% index credits were offset by strong positive years—without ever losing prior gains to market drawdowns.</p>
      </div>
    );
  }

  return null;
};

interface LedgerEntry {
  year: string | number;
  premium: string;
  rate: string;
  accum: string;
  deathBenefit: string;
}

interface SuccessStory {
  id: number;
  title: string;
  age: number;
  policyYears: number;
  return: string;
  category: string;
  details?: {
    totalPremium: string;
    indexRate: string;
    interestCredited: string;
    accumulationValue: string;
    deathBenefit: string;
    costOfInsurance: string;
  };
  actualLedger?: LedgerEntry[];
  illustratedLedger?: LedgerEntry[];
  actualTotals?: { premium: string; rate: string };
  illustratedTotals?: { premium: string; rate: string };
  deathClaim?: {
    amount: string;
    paidYear: number;
    statementEndDate: string;
    stampSrc: string;
  };
  finalAnalysis?: string;
}

interface EducationItem {
  id: number;
  title: string;
  description: string;
  type: 'article' | 'video';
  duration: string;
  category: string;
  image: string;
  content: string;
  videoUrl?: string;
  audioUrl?: string;
  keyPoints?: string[];
}

const EDUCATION_CONTENT: EducationItem[] = [
  {
    id: 1,
    title: "The Evolution of Indexed Universal Life",
    description: "From Term Insurance to IUL: A journey through the history of life insurance and why IUL is the pinnacle of financial technology.",
    type: 'article',
    duration: '10 min read',
    category: 'Basics',
    image: 'https://picsum.photos/seed/evolution-tech/800/600',
    audioUrl: '/audio/the-evolution-of-indexed-universal-life-kevin-nuber.mp3',
    keyPoints: [
      "Why term insurance becomes unaffordable at older ages and rarely pays a claim.",
      "How Whole Life, UL, and VUL each solved one problem while introducing another.",
      "How an IUL pairs upside market participation with a guaranteed 0% index floor."
    ],
    content: `
## The Evolution of Indexed Universal Life - From Term Insurance to IUL

Imagine, for a moment, the very first car you ever owned. For many of us, it was a rusty, clunky relic—perhaps an old Chevy Corsica or in my case, a beat-up Dodge Ram van. It wasn't pretty, and it certainly wasn't efficient, but it served a purpose: it got you from Point A to Point B. It was the bare minimum I could afford.

![image](/picture/my-dodge-van.jpeg|My first car: A Dodge Ram van that started it all.)

However, if you were going on a cross-country road trip today, you wouldn't want to drive that old van. You’d want something modern, efficient, and packed with the latest safety features and technology.

Life insurance is exactly the same way. Over the decades, financial vehicles have evolved to meet the changing needs of consumers. To truly understand why Indexed Universal Life (IUL) is the pinnacle of financial technology—the "Tesla" of life insurance, we have to look at the vehicles that came before it. Let's take a journey through the evolution of life insurance.

### Stage 1: Term Insurance (The "Dodge Ram Van")

Term insurance is the most basic, bare-bones type of life insurance. It is the old Dodge Ram van of the financial world. It does exactly one thing: if you die during the specified "term," it pays a death benefit to your family. It meets the minimum insurance need and costs the least amount of money.

The math behind it is incredibly simple. If there is a 0.6% chance a 50-year-old male will pass away this year, the insurance company pools the risk and charges just enough to cover those statistical losses. But here is the fatal flaw of the term insurance van: as you get older, the statistical chance of death increases, meaning the cost of the insurance skyrockets.

[chart:term-cost]

By the time you reach your 80s, the premiums become so astronomically expensive that almost no one can afford to keep the policy. For a $100,000 policy, it could cost $25,000 per year and nobody can afford it. Consequently, people are forced to drop it before they actually need it, less than 2% of all term life insurance policies ever pay out a death claim.

### Stage 2: Whole Life (The "1996 Volvo" with the Hood Welded Shut)

To solve the problem of term insurance getting too expensive in old age, the industry created Whole Life insurance. Think of Whole Life as a sturdy 1996 Volvo. It was safe and dependable. The term insurance problem was solved by introducing a fixed, level premium that never increases, and it added a "cash value" component that grows over time and eventually equals the death benefit when the policy matures.

The insurance company structured the costs based on a “worst-case-scenario” so that policy owners overpaid their premium every year. Those overpayments would be refunded at the end of the year, with interest, based on the actual mortality rates experienced by the company in the form of a dividend. The policy owner now participated in the success (or lack thereof) of the insurance company.

But the Whole Life Volvo has two major mechanical issues. First, it is incredibly inflexible. You must pay your fixed premium every single year; if you miss a payment, your cash value and death benefit can suffer.

Second, it operates like a "black box". The primary way your cash value grows is through a dividend declared by the insurance company. But how do they calculate that dividend? They take the premiums, add mortality credits and interest, and then subtract their own corporate expenses (like employee bonuses or new buildings) and reserve holdbacks. They never disclose the exact math to you. It is exactly like going to a car dealership, asking to see the engine of the car you are buying, and having the salesman say, "Trust me, you aren't allowed to look under the hood". Furthermore, a landmark 1979 study by the Federal Trade Commission revealed that the actual rates of return inside these secretive policies were often 2% or less. Consumers weren’t buying it and demanded something different.

![image](/picture/WL Article.jpg|A 1979 Federal Trade Commission report revealed that Whole Life insurance often yielded returns of 2% or less.|small)

### Stage 3: Universal Life (The Transparent "Checking Account")

In the late 1970s and 1980s, interest rates were going through the roof, hitting 14% to 16%. Consumers realized that earning a secretive 2% in a Whole Life policy made no sense when they could get double-digit returns elsewhere. Insurance companies needed to innovate.

Enter Universal Life (UL). This vehicle was a massive upgrade in transparency. Think of UL like your personal checking account: you can see exactly what your payroll deposit is, you see exactly what your expenses are, and you earn an interest rate on the excess money left over. Universal Life unbundled the costs so you could see every fee clearly. Furthermore, it introduced flexibility—you could finally choose to pay more or less premium depending on your financial situation.

Think of it like a checking account. You have your paycheck as a direct deposit going in (premium payments) and you have your expenses coming out every month (insurance costs). You have more deposits going in then deductions coming out, but with a UL account, you can earn a very high interest rate, tax deferred (potentially tax free).

Flexible premiums also means you can pay as much as your want, up to the IRS limits. Or you can pay an affordable amount and have the company issue the minimum amount of death benefit the IRS allows. Either way you are making your deposits high and your expense low.

During the 80s, when you could easily earn 13% or 14% interest inside a UL policy, it was the greatest vehicle on the road. But what goes up must come down. When interest rates plummeted over the next two decades down to around 4%, these policies began to crash and burn because they couldn't sustain their costs on such low returns. They were built to run on high interest rate fuel and the fuel ran dry.

### Stage 4: Variable Universal Life (The "Sports Car" with No Brakes)

As interest rates fell, the stock market was simultaneously booming in the 1990s. Wall Street and the insurance industry combined forces to create Variable Universal Life (VUL).

VUL was a high-speed sports car. Instead of being tied to a fixed, declining interest rate, VUL allowed you to invest your cash value directly into the stock market. In the roaring 90s, everyone felt like a genius as their cash values soared. Furthermore, the gains on selling positions inside the policy were not taxable because they were in a tax free wrapper.

But sports cars are dangerous if they don't have brakes. Between 2000 and 2012, the market suffered two devastating crashes (the dot-com bubble and the 2008 financial crisis) and was essentially flat for over a decade. Investors learned a painful lesson: suffering a 30% or 40% market loss inside a life insurance policy—while internal insurance costs are still being deducted—will destroy your wealth. The high risk of the VUL sports car proved too volatile for long-term retirement security.

### Stage 5: Indexed Universal Life (The "Tesla" of Insurance)

Consumers and advisors alike were left with a dilemma: How do we get the upside potential of the stock market without suffering the catastrophic losses of a market crash?

This brings us to the final stage of our evolutionary journey: Indexed Universal Life (IUL).

If term is a van and whole life is an old Volvo, IUL is the modern Tesla. It takes the best parts of its predecessors and engineers out the flaws.

Here is the magic of the IUL engine: your cash value is not invested directly in the stock market, so you are entirely insulated from market crashes. Instead, the insurance company credits your account based on the upward movement of a market index (like the S&P 500), up to a "cap" (often around 8% to 12%). In exchange for capping your upside, the insurance company provides a guaranteed “0% floor”.

[chart:iul-floor]

Let that sink in. If the stock market drops 30% or 40%, your IUL account simply credits 0%. Your money stays exactly where it is (minus insurance costs), safe and secure, while everyone else's VULs and 401(k)s are tumbling. When the market inevitably rebounds, you capture the gains without having to dig yourself out of a massive hole first.

### Why IUL is the Ultimate Wealth Accumulation Vehicle:

1. **Full Disclosure**: Just like the UL policy of the 80s, you see exactly what your costs and interest credits are. No black box.
2. **Total Flexibility**: You control your premium inputs. You can dial them up to maximize your tax-advantaged cash value, or scale them back if you have a tight month. Or you can reduce the death benefit to lower costs.
3. **The Best Risk/Return Profile**: You participate in the market's growth but completely eliminate downside market risk (minus insurance costs).
4. **Tax-Advantaged Retirement Income**: When structured correctly, an IUL allows you to access your cash value later in life through policy loans that are entirely income-tax-free.

We don't drive 1990s minivans on road trips anymore, and we shouldn't rely on outdated financial vehicles to get us to retirement. IUL is the beautiful result of decades of financial evolution, allowing you to build wealth securely, transparently, and tax-efficiently. You never see a Dodge Ram Van on the road anymore because nobody wants them, but every day, you see more and more people driving Teslas.
    `
  },
  {
    id: 8,
    title: "Why IUL?",
    description: "Discover why Indexed Universal Life is the only financial vehicle designed to conquer the three biggest threats to your wealth.",
    type: 'article',
    duration: '12 min read',
    category: 'Strategy',
    image: 'https://picsum.photos/seed/financial-fortress/800/600',
    audioUrl: '/audio/why-iul-the-ultimate-financial-fortress-kevin-nuber.mp3',
    keyPoints: [
      "How mortality risk, tax risk, and market risk threaten traditional retirement accounts.",
      "Why an immediate tax-free death benefit and living benefits protect your family from day one.",
      "How IUL combines uncapped tax-advantaged growth with a 0% downside market floor."
    ],
    content: `
## Why IUL? - The Ultimate Financial Fortress

In the world of personal finance, finding the perfect wealth-building tool can feel like searching for a mythical creature. If you look at the typical financial vehicles—401(k)s, IRAs, mutual funds, and bank accounts—each one does something well, but they all have glaring vulnerabilities. They are like a beautiful house with a leaky roof, a cracked foundation, or an unlocked front door. 

To build true, lasting wealth, your financial house must be fortified against the three biggest threats to your money: 

1. **Mortality Risk**
2. **Tax Risk**
3. **Market Risk**

Most traditional investments might solve one or maybe two of these problems, but they completely ignore the rest. Indexed Universal Life (IUL) is the only financial vehicle on the market designed to conquer all three of these major life risks at the exact same time. 

Here is exactly why IUL is the ultimate financial fortress.

### Risk #1: Mortality Risk (The "What if I don't make it home?" Risk)

Mortality risk is the fundamental threat that you might pass away before you have had the time to build a sufficient nest egg for your family, and IUL solves this by providing an immediate, tax-free financial safety net.

Imagine you are a 40-year-old who just started aggressively saving $15,000 a year into a 401(k) or a mutual fund. If tragedy strikes in year two and you do not make it home from work, your family gets exactly what you saved: a meager $30,000. A traditional investment account simply does not care if you have a spouse to support, children to put through college, or a mortgage to pay. It only pays out the exact balance you accumulated. 

An IUL, however, is built on a chassis of permanent life insurance. If you fund that same $15,000 into an IUL and pass away in year two, your family does not receive your account balance; they receive a massive, tax-free death benefit that could be worth millions of dollars.

[chart:mortality-gap]

Furthermore, modern IUL policies offer "living benefits." If you don't die but suffer a critical, chronic, or terminal illness, you can access a portion of that death benefit while you are still alive to pay for medical care or replace lost income. 

By providing a massive, tax-free payout from day one—whether you pass away prematurely or suffer a devastating illness—IUL effectively neutralizes mortality risk, ensuring your family's financial survival is never left to chance.

### Risk #2: Tax Risk (The "Silent Wealth Killer")

We are living in a historically low tax environment despite soaring national debt, meaning taxes are practically guaranteed to rise; IUL solves this by providing an uncapped environment to generate tax-free wealth. 

Ask anyone today if they think taxes are high, and they will almost certainly say yes. But history tells a different story. Historically, the top marginal tax rate in the U.S. has averaged around 57%, and during World War II, it skyrocketed to an astonishing 94%. Today, we are actually experiencing historically low tax rates, all while the federal government drowns in massive national debt. Eventually, the bill will come due, and taxes will have to go up.

[chart:tax-history]

You might think, "I don't make millions, so tax hikes won't hurt me." Think again. To be in the top 25% of wage earners in the United States, a married couple only needs to make about $85,853 a year. Shockingly, that top 25% pays 84% of all federal income taxes collected. If you make an uncommon income, you do not have a cash flow problem; you have a *tax problem*. When you put your money into a traditional 401(k) or IRA, you are simply postponing your taxes, entering into a loan agreement with Uncle Sam to pay him back at some unknown, likely higher, future tax rate. 

IUL completely solves this tax trap. When properly structured, the cash value inside an IUL grows tax-deferred, and you can access your money through policy loans that are 100% income-tax-free. Even better, unlike a Roth IRA or 401(k), an IUL has absolutely no IRS contribution limits based on your income, allowing high earners to shelter massive amounts of wealth. And if you need your money before age 59 ½? IUL allows you to access your cash via a loan without the 10% early withdrawal penalty that the IRS slaps on traditional retirement accounts. 

### Risk #3: Market Risk (The "Rollercoaster" Risk)

Traditional retirement accounts are fully exposed to stock market crashes that can permanently destroy your wealth, but IUL utilizes an indexing strategy that completely eliminates the risk of stock market losses while still capturing substantial growth.

Investing directly in the stock market is like riding a rollercoaster without a seatbelt. In the early 2000s and again in 2008, the S&P 500 suffered devastating crashes, with the market dropping nearly 40% at its worst. The math of losing money is brutal: if your traditional 401(k) drops by 30%, you don't just need a 30% gain to recover; you need a 42% gain just to get back to where you started.

[chart:market-recovery]

IUL solves this by taking your money out of the direct market entirely. Instead, the insurance company places your principal in their safe general portfolio and uses the interest to purchase options on an index, like the S&P 500. This strategy gives you an upside "cap" (often around 8% to 12%) and a guaranteed floor of 0%. If the market crashes 40%, you lose nothing from market losses—your account credits 0%, and your previous gains are locked in. When the market rebounds, you capture the growth up to the cap. 

By utilizing an indexing strategy that mathematically eliminates negative returns with a 0% floor, IUL successfully conquers market risk, ensuring you build compounding wealth without ever suffering a devastating loss.

### The Final Verdict

When you step back and look at the financial landscape, the reality becomes glaringly obvious. A 401(k) exposes you to market crashes and future tax hikes. A Roth IRA restricts how much you can contribute and penalizes you for touching your money early. A traditional savings account guarantees you will lose purchasing power to inflation while still taxing your minuscule growth. 

No single product available today can solve these three risks: **Mortality, Tax and Market**—except for Indexed Universal Life. By protecting your family from the tragedy of early death, shielding your hard-earned money from greedy future tax rates, and insulating your wealth from stock market disasters, IUL stands alone. It is the most complete, dynamic, and powerful wealth accumulation vehicle available to secure your financial future.
    `
  },
  {
    id: 9,
    title: "What is a Maximum Funded IUL?",
    description: "Learn the strategy of buying the least amount of insurance to maximize your tax-free cash accumulation.",
    type: 'article',
    duration: '15 min read',
    category: 'Advanced',
    image: 'https://picsum.photos/seed/max-funded/800/600',
    audioUrl: '/audio/what-is-a-maximum-funded-iul-kevin-nuber-chunked-normalized.m4a',
    keyPoints: [
      "How buying the minimum IRS-allowed death benefit minimizes internal insurance costs.",
      "How TEFRA (1982), DEFRA (1984), and TAMRA (1988) set funding corridors and the 7-Pay Test.",
      "How the Bucket Strategy funds a policy up to the MEC line without losing tax advantages."
    ],
    content: `
## What is a Maximum Funded IUL?

Imagine you are taking your family to an amusement park like Disneyland. To get inside and enjoy all the incredible rides, you have to pay the cost of admission at the front gate. However, once you are inside the park, all of the rides are completely free. 

Life insurance operates on a very similar principle. The IRS offers incredible "free rides"—specifically, tax-deferred growth and tax-free income distributions—but you must pay the "admission fee" to get access, which is the actual cost of the life insurance coverage. 

If you are a savvy consumer, your goal is to pay the absolute minimum admission fee required while bringing the maximum amount of spending money inside the park. In the financial world, this strategy is known as a “Maximum Funded Indexed Universal Life (IUL) policy”. You purchase the absolute least amount of death benefit the IRS allows and pump in the most amount of premium as quickly as legally possible. By purposefully squeezing down the life insurance costs, you supercharge your cash value growth and maximize your tax-free earning potential.

To fully appreciate how this strategy works today, we have to look back at the history of IRS regulations and the three major laws that changed how we fund life insurance forever.

### The Golden Era and the IRS Crackdown

Back in the early 1980s, financial heavyweights like E.F. Hutton realized that permanent life insurance was the ultimate tax shelter. Because there were virtually no funding limits at the time, people were dumping hundreds of thousands of dollars into policies with tiny, $10,000 death benefits. They used these policies purely to accumulate massive amounts of capital on a tax-free basis for retirement. 

Banks and credit unions began to panic as money flooded out of their institutions and into these tax-advantaged life insurance policies. In response, the government and the IRS stepped in to close the floodgates, passing three pieces of legislation to define exactly how much money could be put into a policy relative to its death benefit.

### Stage 1: TEFRA (1982) and DEFRA (1984)

The government first passed the Tax Equity and Fiscal Responsibility Act (TEFRA) in 1982, followed shortly by the Deficit Reduction Act (DEFRA) in 1984. 

These two laws created the “TEFRA/DEFRA corridor”, which dictated the mandatory minimum amount of death benefit you had to purchase to legally accommodate the premium you wanted to deposit. DEFRA specifically established maximum premium limits, known as the Guideline Single Premium (the absolute maximum lump sum you can pay) and the Guideline Level Premium (the maximum level annual premium you can pay over the life of the policy). In order to be a life insurance policy, it must comply with these corridor rules. If you tried to send in a check that would exceed the limits, the company wouldn’t cash it.

### Stage 2: TAMRA (1988) - The Speed Limit

Even with TEFRA and DEFRA in place, wealthy individuals were still dropping massive lump-sum single premiums into their policies on day one to grow their wealth tax-free. 

To slow down the velocity of money entering these contracts, the government passed the Technical and Miscellaneous Revenue Act (TAMRA) in 1988. You can think of TAMRA as a financial speed limit. TAMRA introduced the “7-Pay Test”, which mandated that you could no longer dump your maximum allowable premium into the policy in a single year; instead, the funds had to be spread out.

If you break the TAMRA speed limit and fund the policy too fast, your policy is slapped with a penalty classification known as a “Modified Endowment Contract (MEC)”. You never want your policy to become a MEC, because it permanently loses its best tax advantages. Withdrawals change from being tax-free to being taxed on the gains first (LIFO), and the IRS slaps a 10% early withdrawal penalty on any distributions taken before age 59 ½. Lastly, loans are no longer completely tax free. 

[chart:max-funded-ledger]

### How We Fund Up to the IRS Maximum Today

Knowing these rules, how do we design the perfect, maximum-funded IUL today? We use what is called the “Bucket Strategy”. 

Imagine your IUL policy is a bucket. The size of your bucket is determined by the amount of premium you want to contribute and the minimum IRS-required death benefit for your age and health. At the bottom of this bucket is a small spigot, which represents the pure cost of the life insurance and administrative fees. 

Our goal is to pour water (cash) into the bucket as fast as the IRS will allow without splashing over the TAMRA MEC limit, while keeping the spigot at the bottom as tightly closed as possible by using the least amount of death benefit.

[chart:iul-bucket]

Because the TAMRA 7-pay test prevents us from dumping all our money in at once, we solve for the absolute maximum limit and structure your contributions over a short-term window—typically 5 to 7 equal annual payments. By carefully bringing your funding right up to the MEC line—but never crossing over it—we construct a highly efficient, Maximum Funded IUL policy. 

### What is a Maximum Funded Policy?

By buying the least amount of death benefit legally required and paying the maximum allowable premium, your IUL becomes extremely max-efficient. The costs dragging on the policy are minimized, ensuring the vast majority of your dollars go directly toward compounding, tax-advantaged cash value growth that you can access completely tax-free in retirement.
    `
  },
  {
    id: 10,
    title: "The Math Behind Maximum Funded IULs",
    description: "Decoding the IRS speed limits: GSP, GLP, and the 7-Pay Test explained with real math.",
    type: 'article',
    duration: '12 min read',
    category: 'Advanced',
    image: 'https://picsum.photos/seed/math-finance/800/600',
    keyPoints: [
      "How Guideline Single Premium (GSP) caps your total day-one lump-sum capacity.",
      "How Guideline Level Premium (GLP) sets the long-term cumulative funding pace.",
      "How the TAMRA 7-Pay Premium acts as an annual speed limit to avoid MEC penalties."
    ],
    content: `
## Decoding the IRS Speed Limits: The Math Behind Maximum Funded IULs

Imagine you are trying to fill a high-performance sports car with the maximum amount of premium fuel possible. You want to go fast, but there are strict rules: the manufacturer dictates the absolute size of the gas tank, the gas station limits how much fuel you can pump per minute, and a regulatory agency has a cap on how much total fuel you can buy over your lifetime.

When you purchase an Indexed Universal Life (IUL) policy, you are entering into a highly regulated tax environment. The IRS grants life insurance incredible "free rides"—specifically tax-deferred growth and tax-free income—but to prevent people from using it as a pure, unregulated tax shelter, they installed a series of financial "speed limits" and "capacity limits".

If you want to build a max-funded IUL policy, you choose the Guideline Premium Test (GPT), which limits the amount of premium you can pay rather than limiting your cash value growth. To understand how we engineer the perfect policy, let’s meet our test subject: a 45-year-old male who wants to purchase a minimum life insurance death benefit of $273,063.

To safely guide him, we have to navigate three critical IRS premiums: the Guideline Single Premium (GSP), the Guideline Level Premium (GLP), and the 7-Pay Premium. Let's look under the hood.

### 1. The Guideline Single Premium (GSP): The "Gas Tank" Capacity
(The maximum one-time lump sum limit)

The Concept: The Guideline Single Premium (GSP) is the absolute maximum amount of money the IRS will allow you to put into a life insurance policy in a single, one-time lump sum on day one to fund all future benefits. If you exceed this limit, the IRS revokes the policy's status as life insurance entirely, and all your tax advantages vanish.

The Formula: Because this is a one-time lump sum calculation at the inception of the policy, it is the simplest formula: 
It is simply the Present Value of Future Benefits (PVFB).

GSP = PVFB

To calculate this present value, the IRS mandates the use of a statutory interest rate, which is currently 4%. By using a relatively low 4% discount rate, the formula increases the GSP "capacity," allowing you to move more cash into the policy without violating the rules.

Example: For our 45-year-old male with a $273,063 death benefit, the actuaries run the GSP = PVFB formula and determine his absolute maximum capacity is $100,000. If he tried to drop $100,001 into this policy on the first day, the insurance company would be legally required to refund the excess dollar with interest to maintain the contract's life insurance status.

![image](/picture/guideline-single.png|The GSP represents the total capacity of your policy's "gas tank".)

### 2. The Guideline Level Premium (GLP): The "Marathon" Pace
(The maximum lifetime annual payment limit)

The Concept: While the GSP is for lump sums, the Guideline Level Premium (GLP) dictates the maximum average annual premium you can steadily pay into the policy over its entire lifetime (usually up to age 95, 100, or 121) to keep its life insurance status.

The Formula: Instead of calculating a single lump sum, the GLP determines a level annual payment. Mathematically, it takes the Present Value of Future Benefits and divides it by the present value of a life-contingent annuity that stretches all the way to the policy's maturity. 

![image](/picture/guideline-level-formula.png|The GLP formula determines the sustainable annual funding limit.)

Here is the secret weapon of the GLP: The IRS dictates that this calculation must use an even lower statutory interest rate, currently 2%. Because a lower interest rate is used in the denominator of the fraction, it mathematically results in a higher allowable cumulative premium over the long term.

Example: For our 45-year-old male's $273,063 policy, the GLP formula generates a limit of $6,620 per year.

However, the Guideline Premium Test is cumulative. The rules state you cannot exceed the greater of the GSP or the sum of your GLPs. In year one, his limit is the $100,000 GSP. But if he pays $6,620 every year for 20 years, his cumulative GLP limit would eventually surpass the $100,000 GSP limit, giving him more room to build wealth over a marathon timeframe.

![image](/picture/guideline-level.png|The GLP allows for consistent, long-term wealth accumulation.)

### 3. The 7-Pay Premium: The "Speed Limit"
(The maximum annual limit to avoid tax penalties)

The Concept: Back in the 1980s, people realized they could just drop the entire $100,000 GSP into a policy on day one and immediately take tax-free loans. The government didn't like this, so they created the Technical and Miscellaneous Revenue Act (TAMRA) of 1988, introducing the 7-Pay Test to act as a financial speed limit.

If you fund your policy too fast during the first seven years, your policy is slapped with a penalty label called a Modified Endowment Contract (MEC). If your policy becomes a MEC, you lose your best tax advantages: your withdrawals are taxed on the gains first (LIFO), and the IRS slaps a 10% penalty on withdrawals before age 59 ½.

The Formula: The 7-pay premium is the exact annual amount required to have the policy fully paid-up after exactly seven level annual payments. 

![image](/picture/7pay-formula.png|The 7-Pay formula calculates the maximum speed at which you can fund your policy.)

PVFB = Present value of future benefits

Present Value of a 7-year Temporary Life Annuity-Due. This is just the present value of $1 paid at the beginning of each year for 7 years.

Unlike the GLP's lifetime annuity denominator, the 7-pay denominator only stretches for 7 years, making the annual allowable premium much higher.

Example: For our 45-year-old male, the 7-Pay formula dictates his MEC "speed limit" is $20,844 per year.

![image](/picture/7pay-premium.png|The 7-Pay limit ensures your policy maintains its tax-free status.)

If he wants to get his entire $100,000 GSP capacity into the policy as fast as legally possible without triggering MEC taxes, he cannot just dump $100,000 in on day one. Instead, he must obey the $20,844 speed limit. By paying roughly $20,844 a year for four years, then the balance of the GSP in year five, he successfully fills his $100,000 bucket just under the radar.

### The Ultimate Wealth Strategy

By engineering a policy that perfectly balances these three formulas, we achieve the holy grail of IUL design. For this 45-year-old man, we purposefully purchased the absolute lowest death benefit the IRS allowed ($273,063) to legally accommodate his $100,000 cash goal. We then funded it right up to the $20,844 TAMRA 7-pay speed limit for five years.

The result? The life insurance costs dragging on the policy are completely minimized, ensuring the vast majority of his premium dollars go directly toward compounding, tax-advantaged cash value growth. He successfully leveraged the IRS guidelines to build a massive, tax-free financial fortress.
`
  },
  {
    id: 11,
    title: "Building an IUL the Correct Way",
    description: "Commission Way vs. Correct Way: Learn why your policy's architecture is the difference between wealth and wasted fees.",
    type: 'article',
    duration: '15 min read',
    category: 'Advanced',
    image: 'https://picsum.photos/seed/financial-architecture/800/600',
    audioUrl: '/audio/building-an-iul-the-correct-way-kevin-nuber.mp3',
    keyPoints: [
      "Side-by-side 5-year and 20-year math comparing commission-driven vs. max-efficient design.",
      "How squeezing the initial death benefit cuts internal policy expenses by more than half.",
      "Why paying less total premium in a properly designed policy can yield $158k+ more cash value."
    ],
    content: `
## Building an IUL the Correct Way vs. the Commission Way

Imagine you are hiring a general contractor to build your dream home. You hand them a budget of $200,000. Now, suppose you found out that the contractor took $61,000 of your budget strictly for their own "management fees" and used the remaining money to actually build your house. You would fire them on the spot! You want a contractor who minimizes their overhead so the vast majority of your money goes into the equity and beauty of your actual home.

When you purchase an Indexed Universal Life (IUL) policy, you are hiring a financial architect to build your financial house. As we discussed in our previous articles on [IRS guidelines](article:10) and [maximum funding](article:9), the "admission fee" to get the tax-free benefits of life insurance is the cost of the death benefit.

If you structure the policy correctly, the vast majority of your money goes straight to your cash value. But if an agent builds it incorrectly—focusing on maximizing their own commission rather than your wealth—your cash value will be suffocated by massive fees.

Let’s look at a real-world case study of the exact same 46-year-old client putting money into an IUL. We will compare a policy built the "Wrong Way" (for commissions) versus a policy built the "Correct Way" (for the client).

### The "Commission" Way: Built for the Agent
(How to destroy your wealth with fees)

When a life insurance agent gets paid, their commission is almost entirely based on the size of the base death benefit they sell you. Therefore, an agent who is either poorly trained or simply greedy will sell you a massive death benefit, ensuring they get a massive paycheck.

Let's look at an actual policy illustration designed for maximum commissions.

Our 46-year-old client decides to contribute $38,168 per year. The agent sets the policy up with a massive, level death benefit of $1,463,273 right out of the gate.

Because the client is buying almost $1.5 million of pure life insurance, the internal costs dragging on the policy are astronomical. Let's look at the cumulative expenses over the first five years:

- Year 1 Expenses: $13,626
- Year 2 Expenses: $12,038
- Year 3 Expenses: $11,974
- Year 4 Expenses: $11,905
- Year 5 Expenses: $11,831

**Total Expenses in 5 Years: $61,374**

By year 5, the client has contributed $190,840 into the policy, but because over $61,000 was eaten up by insurance charges and fees, their actual account value is only $161,029. They are effectively losing money because the policy is starving under the weight of its own expenses.

![image](/picture/commission-ledger.png|The Commission-Driven design ledger showing a $1.46M death benefit and high expenses.)

### The "Correct" Way: Built for the Client
(Squeezing the death benefit to maximize cash)

Now, let's look at how a true financial architect designs an IUL. As we discussed in our previous article on the [IRS Guideline Premium Tests](article:10), the goal is to buy the absolute minimum amount of death benefit the IRS legally requires to shelter your specific premium.

Let's look at the exact same 46-year-old client, putting in the same $38,168 for the first four years.

![image](/picture/correct-ledger.png|The Correct Design ledger with a minimized death benefit to maximize cash accumulation.)

Instead of an arbitrarily huge death benefit, the agent squeezes the initial death benefit down to just $500,000. Because the death benefit is a third of the size of the "Commission" policy, the agent takes a substantial pay cut, but look at what happens to the client's internal fees:

- Year 1 Expenses: $7,129
- Year 2 Expenses: $5,613
- Year 3 Expenses: $5,613
- Year 4 Expenses: $5,613
- Year 5 Expenses: $4,793 (Note: In year 5, the client's premium drops to $21,765 to keep the policy perfectly max-funded against IRS limits).

**Total Expenses in 5 Years: $28,761**

[chart:design-fees]

By aggressively shrinking the death benefit, the cumulative expenses over the first five years drop from over $61,000 down to just $28,761.

Now, let's look at the ultimate scoreboard: The Account Value. By year 5, the client in this "Correct" policy has an account value of $182,390.

### The Long-Term Impact: Fast Forward to Year 20
(The Compounding Cost of Bad Design)

The differences between these two designs only get more staggering over time.

The "Commission" Design at Year 20: By year 20, the client in the commission-driven policy has paid a total of $381,680 in premium out of pocket. Because they were forced to carry a nearly $1.5 million death benefit from day one, the cumulative internal expenses dragging on the policy have ballooned to a staggering $181,060. As a result of this massive fee drag, their account value at year 20 sits at $676,557.

The "Correct" Design at Year 20: Now look at the client whose agent acted as a true financial architect. Over the exact same 20-year period, this client actually paid less in total premium—only $348,874—because the agent appropriately dialed back contributions in certain years to strictly obey IRS speed limits.

By aggressively squeezing the death benefit down and prioritizing cash value, the cumulative expenses over 20 years were slashed to just $74,921. Because those saved fees were allowed to stay in the account and compound with index interest, the client's account value at year 20 is a robust $834,678.

[chart:design-growth]

The Staggering Reality: Over a 20-year timeframe, the "Commission" policy swallowed over $106,000 MORE in junk fees and insurance costs than the "Correct" policy.

By having the policy engineered the correct way, the client paid nearly $33,000 LESS out of pocket, yet ended up with over $158,000 MORE in actual tax-free wealth sitting in their account.

### The Staggering Reality of Proper Design

Let the math of this sink in for a moment.

In the "Commission" design, the client put in $190,840 over five years and ended up with $161,029 in cash value. In the "Correct" design, the client actually put in less total money—only $174,437 over five years (because their premium dropped in year 5 to obey IRS speed limits)—but they ended up with $182,390 in cash value.

By building the policy the correct way, the client put in $16,400 less out of their own pocket, yet had $21,361 MORE in actual cash wealth sitting in their account by year five. Furthermore, they saved over $32,600 in junk fees and insurance costs. Over a 20 or 30-year timeframe, that fee savings will compound into hundreds of thousands of dollars of extra tax-free retirement income.

### Conclusion

An Indexed Universal Life policy is arguably the greatest wealth accumulation vehicle on the planet—but only if it is engineered for your benefit. If you are going to use an IUL to build your financial fortress, you must ensure your agent is acting as a true architect, minimizing your death benefit, slashing your fees, and keeping your money where it belongs: working for you.
`
  }
];

const NEW_ARTICLE: EducationItem = {
  id: 12,
  title: "Proof IUL Works: A 19-Year-Old IUL Policy",
  description: "Moving from theory to proof: A real-world examination of a policy that survived the 2008 crash and came out ahead.",
  type: 'article',
  duration: '12 min read',
  category: 'Case Study',
  image: 'https://picsum.photos/seed/iul-proof/800/600',
  keyPoints: [
    "Real 19-year tracking of an in-force IUL policy issued in 2008 right before the Great Recession.",
    "How the 0% floor protected principal during six zero-credit years without losing prior gains.",
    "Why low internal COIs let strong rebound years push actual cash value ahead of illustration."
  ],
  content: `
## Proof IUL Works: A 19-Year-Old IUL Policy

If you spend enough time researching Indexed Universal Life (IUL) insurance online, you will inevitably run into critics who claim that these policies never perform as illustrated. They argue that the projections are unrealistic, the fees will eventually eat your cash value, and the policies are destined to fail. 

But as we have explored throughout our Education Library—in articles like [Building an IUL the Correct Way](article:11) and [What is a Maximum Funded IUL?](article:9)—an IUL is only as good as its architect. When built the "Commission Way," it will struggle; but when engineered the "Correct Way," it is arguably the greatest wealth accumulation vehicle on the planet.

Today, we are moving away from theory and hypothetical math. Let's look at the undeniable proof by examining a real-life policy that was put in force 19 years ago.

### The "Perfectly Wrong" Start

If you want to talk about bad timing, this specific policy started off perfectly wrong. Issued back in 2008, the client committed to funding the policy with $44,000 a year.

Almost immediately after his first premium payment, the Great Recession hit, and the global stock market completely crashed. Because the market plummeted, the client received two consecutive years of a 0% index return.

If you were to lay his [actual policy statements](https://www.iulsuccessstories.com/?nav=Stories&story=2) side-by-side with the original illustration—which assumed a steady, positive 5.95% return every single year—he had fallen far behind the plan right out of the gate.

![image](/picture/IUL-Year2.jpg|Detailed view of the policy statement's early years performance.)

### The Power of the 0% Floor

You might expect a client in this scenario to be furious about the lack of growth, but he wasn’t mad at all.

While millions of Americans were watching their traditional risk-based 401(k)s and mutual funds get decimated by 30% to 40% losses, his IUL account didn't lose a single dime to the market. He was thrilled to have his IUL serving as a safe, secure alternative. As we covered in our article [Why IUL?](article:8), this is the exact power of the 0% floor—conquering market risk by ensuring your wealth is never destroyed in a crash. Zero became his hero.

### The Massive Rebound

Because the client didn't suffer any market losses in years one and two, he didn't have to spend the next several years just digging himself out of a massive hole. His money was perfectly positioned at the starting line.

When the market finally rebounded in year three, the client captured a massive 18.8% index credit. Suddenly, in the blink of an eye, his cash value shot past the original illustration. He was now way ahead of his original plan.

[chart:iul-proof-rates]

### Weathering the Storms with Low COIs

As the years went by, the policy continued to perform beautifully. In fact, it even sustained another two consecutive years with 0% credits later on, yet it still remained far ahead of his original, projected plan. 

How is it mathematically possible for a policy to suffer multiple years of 0% returns and still beat a spreadsheet that assumed a steady 6% growth every year? 

It all comes back to the core principles we discussed in our previous articles: [Proper Design](article:11).

This policy was designed to be maximum efficient. The advisor purchased the absolute minimum death benefit the IRS legally allowed and funded it right up to the [7-Pay limit](article:10). Because the death benefit was aggressively squeezed down, the internal Cost of Insurance (COI) charges have stayed incredibly low. For example, even nearly two decades into the policy, the pure insurance charges dragging on the account are tiny—only taking a minuscule fraction of the cash value.

Because the policy wasn't suffocating under the weight of massive, commission-driven fees, the client's money stayed in the account and compounded efficiently during the good market years.

[chart:iul-proof-comparison]

### The Final Verdict

Today, this [19-year-old policy](https://www.iulsuccessstories.com/?nav=Stories&story=2) stands as undeniable proof. You don't have to rely on blind trust or empty marketing promises to believe in Indexed Universal Life.

When you strip away the arbitrarily huge death benefits and build an IUL the right way—maximizing the cash value and minimizing the fees—it operates exactly as expected. It protects you from market crashes, captures upside growth, and serves as the ultimate financial fortress for your family.
`
};

const IUL_GUARANTEES_ARTICLE: EducationItem = {
  id: 13,
  title: "IUL Guarantees are Misleading",
  description: "Understand why the 'Guaranteed' ledger in a life insurance illustration is a worst-case scenario, and the statistical improbability of it actually happening.",
  type: 'article',
  duration: '10 min read',
  category: 'Misconceptions',
  image: '/picture/1782708948709.jpeg',
  audioUrl: '/audio/iul-guarantees-are-misleading-kevin-nuber.mp3',
  keyPoints: [
    "Why the 'Guaranteed' ledger is a regulatory worst-case stress test, not a projected outcome.",
    "What the COVID-19 pandemic proved about carrier mortality charges and CSO table maximums.",
    "Why hitting both maximum COIs and 0% returns forever is statistically near impossible."
  ],
  content: `
## IUL Guarantees are Misleading

When you open a life insurance illustration, one of the first things that catches your eye is the "Guaranteed" ledger. If you are like most consumers, seeing the word "guaranteed" makes you assume that this is the contract's projected path, or perhaps a highly probable outcome.

In any other financial vehicle—whether you are investing in mutual funds, individual stocks, or purchasing a piece of real estate—regulators do not force you to look at a year-by-year "worst-case scenario" where everything falls apart. But for life insurance, showing this guaranteed ledger is a strict regulatory requirement.

This creates a massive communication gap. Because of this legal mandate, consumers are handed a ledger of numbers that look incredibly poor and are led to believe: *"This is what's guaranteed to happen to my money."*

In reality, the word "guaranteed" is a misnomer. It is not a projection of your policy's future; it is the absolute financial "Worst-Case Scenario."

To fully understand why this is the case, we have to look at the physics of how the guaranteed ledger is calculated, what it actually takes to trigger it, and why a real-world crisis proved that this worst-case scenario is virtually impossible to hit.

### The Physics of the "Perfect Storm"

To explain the likelihood of your policy hitting its guaranteed minimums, imagine a game of pool. When you hit a rack of pool balls with your cue, they scatter across the table in every direction. Theoretically, according to the laws of physics, it is mathematically possible that if you hit the balls with the exact right force and angle, they will bounce off the cushions and magically realign themselves back into a perfect, intact triangle.

But while it is theoretically possible, the actual probability of that happening is virtually zero.

To trigger the worst-case guaranteed ledger of an Indexed Universal Life (IUL) policy, a similar "perfect storm" of devastating events must occur. Specifically, the day after you sign your policy delivery requirements and mail in your first check, two things must happen simultaneously and continue every single day for the rest of your life:

1.  Mortality rates must spike immediately, and the insurance company must charge their absolute contractual maximum rates every single year.
2.  The stock market must be completely flat or negative every single year, crediting your index strategies 0% for the rest of your life.

If a prolonged, multigenerational catastrophe of this scale actually took place, every traditional financial asset in the world—from the S&P 500 to your local real estate market—would be completely decimated. If the sky is truly falling to that degree, you wouldn't sit around waiting decades for your IUL to expire. Instead, you would simply surrender your contract, cash out your accumulated values, and walk away with your money much sooner. It’s highly likely that the worst-case scenario of your IUL is far better than all the other assets you have.

### "But Wait... Didn't We Just Have a Global Pandemic?"

For most of my career, I would explain to clients: *"To trigger the maximum mortality charges, we would need some kind of unprecedented global pandemic that kills millions of people, disrupts global supply chains, and throws the economy into chaos."*

And then, the COVID-19 pandemic actually happened.

![image](/picture/COVID.png|Global Pandemic Impact|float-right)

It was an incredibly disruptive global event. According to the World Health Organization (WHO), the pandemic caused tens of millions of deaths worldwide, including over 1 million unplanned, excess deaths in the United States alone. It was exactly the type of severe real-world stress test critics claimed would cause IUL policies to collapse under skyrocketing internal costs.

But what did the insurance companies actually do? Under this immense financial and mortality strain, not a single major IUL company increased their internal mortality charges or dropped their caps and participation rates to the minimum guarantees on in-force policies.

If a once-in-a-century global pandemic that claimed millions of lives couldn’t push insurance companies to increase their mortality charges, the event required to trigger the absolute contractual maximums would have to be something far more cataclysmic.

### The Cost of Insurance (COI) Guarantee

The internal insurance charges in an IUL are contractually capped by a maximum mortality table filed with state insurance departments, and even if a historic crisis forced a company to charge these maximum rates, a properly structured policy guarantees a solid baseline of cash value.

**Proof**: When a life insurance company issues a policy, they cannot arbitrarily charge whatever fees they want. Every policy is contractually bound to a published Maximum Cost of Insurance (COI) table approved by the state’s Department of Insurance. These maximum charges are based on standardized mortality tables (such as the 2001 or 2017 CSO tables).

![image](/picture/CSO%20tables.png|CSO Tables)

For an insurance company to legally charge you these maximum rates, overall mortality rates across the country would need to permanently increase by 40% to 50% year-over-year.

To see how a maximum-funded, properly structured policy protects you even during this "zombie apocalypse" scenario, let’s look at a real-world policy ledger for a 45-year-old male paying $25,000 annually into a $357,068 death benefit policy:

**Under Current (Non-Guaranteed) Rates (6.00% illustrated return)**:
*   **Year 1**: He pays $25,000. His internal charges are $5,059, leaving an ending accumulation value of $21,214.
*   **Year 5**: After contributing a total of $125,000, his Year 5 charges are $4,117, and the accumulation value is $124,025.
*   **Year 21**: Total contributions are $500,000, Year 21 charges are $1,146, and the accumulation value is $865,040.

![image](/picture/current_scenario.png|Years 1 through 5 current mortality charges)

**Under the Guaranteed (Worst-Case) Scenario (Assumes maximum charges and a 0.10% guaranteed minimum return)**:
*   **Year 1**: He pays $25,000. Because mortality charges immediately spike to the contractual limit, his charges rise to $5,179 with an accumulation value of $19,842.
*   **Year 5**: After contributing $125,000, his Year 5 guaranteed charges are $5,286, and the accumulation value is $99,156.
*   **Year 21**: Total contributions are $500,000, Year 21 maximum charges are $2,871, and the worst-case scenario cash value is $383,995.

![image](/picture/worst_case.png|Years 1 to 5 worst-case mortality charges and cash values)

Even if a catastrophic and permanent 50% spike in national mortality occurred the day after policy issue, a properly structured, max-funded policy prevents your cash value from being wiped out. The client still maintains nearly 76% of their paid premium in guaranteed cash value while keeping a $383,995 in cash value by year 21.

![image](/picture/year_21.png|Year 21 worst-case scenario)

### The Interest Rate & External Market Worst Case Scenario

The other Doomsday Scenario of an IUL would be if the policy only earned the contractually minimum guaranteed interest rate. These rates can range from 0% to 2% depending on the contract. The likelihood of the external indexes performing this low forever is near zero. After applying a 0% floor to the strategies, it becomes even closer to zero.

This "perfect storm" needs two things to happen forever. First, the stock market must be flat or negative every single year for the rest of your life. A common indexing strategy is linked to the S&P 500 Price Index. Below is the historical performance, which has never been 0% for more than three years in a row:

[chart:sp500-history]

IUL utilizes an indexing strategy to eliminate this market risk. The contract contains a guaranteed 0% floor on all index allocations, meaning that even if the S&P 500 drops 20%, 30%, or 40% in a single year, your policy is credited exactly 0%.

*(Please visit our [IUL Hypothetical Return Calculator](/#calculator) to run a more detailed analysis of S&P 500 Price returns AFTER a cap and floor are applied)*

Furthermore, the worst-case scenario assumes that the insurance carrier lowers your caps and participation rates to their absolute minimums. For instance, a current cap of 11% could contractually be lowered to a guaranteed minimum cap of 3.00% or 2.10%.

However, an insurance company would only do this if external interest rates go to zero and remain at 0% for a prolonged period of time. The insurance company uses their underlying investments, which generate an interest rate, to create the option budget used to purchase options and perform hedging that generates caps and participation rates. The only scenario where they would reduce caps to minimums is if market rates for bonds, treasuries, and alternatives were 0%. This has also never happened before.

[chart:treasury-10yr]

Because the contract legally binds the insurer to a 0% floor and a guaranteed minimum surrender interest rate, an IUL mathematically prevents market volatility from ever destroying your cash, serving as a secure bucket when traditional investments are failing.

### Conclusion

I’ll never forget explaining the “guarantees” of an IUL policy to a client who just wasn't catching on. Then, it suddenly dawned on me: they thought “guaranteed” meant the worst-case scenario was *bound* to happen.

The truth? While that guaranteed ledger could happen, it almost certainly never will. It is statistically the least likely scenario to ever occur. Think of it like watching a clock spontaneously run backward—the laws of physics say it's technically possible, but the odds are so infinitesimally low it won't happen any time soon.

Once you understand the two main drivers behind an IUL’s worst-case scenario—maximum mortality charges and minimum interest rates—and realize how unlikely it is for those two events to occur simultaneously, you can feel much more confident that the “guaranteed” ledger will never actually come to pass.
`
};

const AVERAGE_RETURN_ARTICLE: EducationItem = {
  id: 14,
  title: "Illustrating an IUL at an Average Return Isn't Good Enough",
  description: "When financial planners or life insurance agents illustrate a retirement plan using an 'average' rate of return, they are doing their clients a massive disservice.",
  type: 'article',
  duration: '8 min read',
  category: 'Misconceptions',
  image: '/picture/image2.png',
  audioUrl: '/audio/illustrating-an-iul-at-an-average-return-isnt-good-enough-kevin-nuber.mp3',
  keyPoints: [
    "Why illustrating at a historical average return implies a 50/50 coin-flip probability.",
    "How AG 49-A look-back windows produce narrow single-average illustration rates.",
    "How rolling-period backtesting establishes 80%, 90%, and 100% historical confidence benchmarks."
  ],
  content: `
## Illustrating an IUL at an Average Return Isn't Good Enough

When financial planners or life insurance agents illustrate a retirement plan or an Indexed Universal Life (IUL), or a Fixed Indexed Annuity (FIA) policy using an "average" rate of return, they are doing their clients a massive disservice.

Mathematically, an average return means that the projected results only have a 50% chance of coming true. Why has a 50% probability somehow become an acceptable industry standard of success? How can we sit across from a client and suggest they implement a plan that will fail half the time?  

Imagine boarding an airplane, and right before takeoff, the pilot comes over the intercom to announce, "Welcome aboard. You have exactly a 50% chance of actually making it to your destination. Don’t worry, we make it most of the way there though." Every single passenger would immediately get off that flight. Yet, for some reason, the financial industry has accepted a 50/50 coin flip as the standard benchmark for illustrating your life savings and retirement income.

Your client's financial future deserves something better.

![image](/picture/image2.png|This infographic, titled "Historical Return Summary," showcases selected 20-year rolling-period results, highlighting a 9.66% maximum return and a 7.82% average return)

### The Flaw in the "Average" Methodology 

Why are illustrations built this way? It comes down to how insurance companies and regulators determine default illustration rates.

Insurance carriers set their maximum illustrated rates based on actuarial guidelines, such as AG 49-A, which are established by regulatory boards of actuaries. These guidelines dictate the allowable average return by looking at a rigid, specific time period—such as an average annual look-back of 25-year periods over the most recent 65 calendar years—and frequently focus heavily on a single reference index, like the S&P 500.

But that just determines the average and it still means the policy will underperform 50% of the time over those periods. Relying on a single, static actuarial snapshot to dictate the default "average" rate of return creates a narrow and flawed projection of what your money will actually do in the real world.

![image](/picture/image1.png|This infographic, titled "Why the Average Is Not Enough," presents a bell-curve distribution of 9,688 complete 20-year rolling periods, illustrating how outcomes vary around the 7.82% average.)

### The Solution: High-Confidence Backtesting 

Clients deserve something much better than a 50% probability, but the problem has always been that the industry lacked a reliable method to determine a back-tested rate of return that offered a genuinely high degree of confidence.

That is exactly why we developed the [IUL Performance Backtester](nav:Calculator) (our hypothetical back-testing calculator).

Instead of relying on a single arbitrary start date, this calculator stress-tests IUL scenarios across thousands of different rolling time periods—analyzing every single trading day over decades of historical market data. By running thousands of periods across multiple indexes, the tool doesn't just tell us what the basic "average" rate of return is. Instead, it drills down into the data to calculate the exact rate of return that historically came true **80% of the time, 90% of the time, or even 100% of the time**.

![image](/animation/historical-crediting-animation.mp4|This infographic, titled "Historical Crediting Snapshot," shows the probability of reaching specific annual return benchmarks: 80% at 7.34%, 90% at 7.14%, and 100% at 6.10%.)

For example, the calculator allows us to calculate probabilities higher than a 50%, which result in the following:

- **The Typical Scenario:** The annual return that was achieved or exceeded in 80% of the historical periods is **7.34%**.
- **The Conservative Scenario:** The annual return that was achieved or exceeded in 90% of the historical periods is **7.14%**.
- **The Worst-Case Scenario:** The baseline return that was achieved 100% of the time across all tested historical periods is **6.10%**.

### Building With Confidence 

If we want an IUL policy to perform exactly as expected over twenty, thirty, or forty years, we have to stop showing clients averages. By shifting our focus away from the insurance company's default average and instead illustrating an IUL policy using one of these high-probability benchmarks, we position the policy to under-promise and over-deliver.  

You can still sell a policy if you illustrate at a **6.14%**. You can also use a show a client a calculated result and make them feel more confident in their plan.

**When you purchase a properly structured Indexed Universal Life policy today, you should not have to gamble.** By utilizing rigorous back-tested data to set your expectations, you have the ability to feel completely comfortable and confident that the illustration you are looking at has a much higher degree of coming true than just a simple coin flip.
`
};

const HEDGING_ARTICLE: EducationItem = {
  id: 15,
  title: "The Mechanics of IUL Hedging",
  description: "A step-by-step mathematical breakdown of how insurance companies deliver downside protection and capped upside potential through institutional hedging.",
  type: 'article',
  duration: '10 min read',
  category: 'Advanced',
  image: '/picture/maxresdefault (1).webp',
  videoUrl: 'https://www.youtube.com/embed/8tuBc6dCJJg',
  keyPoints: [
    "How carriers split premiums into a ~95% bond portfolio (0% floor) and a ~5% option budget.",
    "How packaged call spreads hedge down, moderate, and bull market scenarios without gambling.",
    "Why bond yields and option volatility—not carrier profit-taking—drive cap rate changes."
  ],
  content: `
## The Mechanics of IUL Hedging

Many times the IUL promise sounds too good to be true: **you capture a substantial portion of the stock market’s upside (up to a cap), but if the market crashes, you are contractually guaranteed a 0% floor**.

To the average consumer, this sounds like a classic sales pitch. Skeptics rightly assume there must be a catch, or that the insurance company is taking on an astronomical amount of risk that will eventually cause the policy to collapse.

But when you lift the hood and look at the actual engine of an IUL, you realize there are no tricks, no speculation, and no gambling. **It is simple math combined with institutional hedging**.

Here is an in-depth, step-by-step mathematical breakdown of how insurance companies deliver downside protection and capped upside potential without taking on market risk.

### Part 1: The General Account and the "Two-Bucket" Method

An IUL policy is fundamentally a general account life insurance product. This means that when you pay your premium, your money is not actually invested in the stock market. You do not own shares of any index, and you do not capture stock dividends. You also won’t ever receive a negative interest rate if the market goes down.

Instead, the insurance company splits every single dollar of premium you pay into two distinct "buckets":

![image](/picture/two buckets.svg|The Two-Bucket Allocation: 95% General Portfolio & 5% Option Budget)

- **The General Portfolio:** Roughly **95%** of your premium is immediately allocated to the insurance company's general portfolio. This portfolio is highly conservative, consisting almost entirely of highly rated, investment-grade corporate bonds, government debt, mortgage-backed securities and are highly regulated.
- **The Option Budget:** The remaining **5%** is carved out as an "option budget". This is the only portion of your money that is put at “risk” to generate index-linked growth.

Let's look at the exact mathematical mechanics using a **$1,000 premium payment**.

### Securing the 0% Floor

To guarantee that you never lose your principal, the insurance company takes **$950** of your $1,000 premium and invests it in their conservative bond portfolio. At an illustrative general account yield of **5.3%**, look at what happens to that $950 over the course of a 365-day policy year:

**$950 × 1.053 = $1,000.35**

By the end of the year, **your $950 has grown back to your full original premium of $1,000**.

This is how the **0% floor** is guaranteed. The stock market could drop by 40%, but because 95% of your money was locked in safe, interest-bearing bonds, your core principal remains completely untouched and fully intact at the end of the year.

### Phase 2: The Option Budget

If $950 went to secure your principal, what happens to the remaining **$50**?

![image](/picture/Option Budget.svg|Option Budget: Institutional Options Call Spread Allocation)

This $50 is the insurance company’s **option budget**. Rather than speculating or taking a directional bet on the market, the insurance carrier uses this budget to engage in a process called **replicative hedging**. They do this by purchasing derivative contracts—specifically, options—from major institutional investment banks. Some insurance companies do the hedging internally, eliminating the investment bank.

Because the insurance company is writing a contract that promises to pay the client a return equal to the index's growth (up to a cap), the carrier has created an equity liability on its balance sheet. To offload this risk, they purchase an options package that perfectly mirrors that liability.

### The Mechanics of the Packaged Call Spread

To hedge a typical IUL strategy (for example, a 12% S&P 500 cap with a 0% floor), the insurance company purchases a **packaged call spread** from an investment bank.

A call spread consists of two simultaneous option trades:

- **Buying an "At-The-Money" Call Option:** The carrier buys a call option on the S&P 500 with a strike price at the current index level (representing a 0% gain). This option pays off dollar-for-dollar as the index rises.
- **Selling an "Out-of-The-Money" Call Option:** At the exact same time, the carrier *sells* (writes) a call option to the investment bank with a strike price set at the policy's cap rate (e.g., 12%).

The money received from selling the 12% option partially offsets the cost of buying the 0% option. The net cost of this combined "call spread" is designed to fit perfectly within the carrier's **$50 option budget**.

### Phase 3: The Three Market Scenarios

Once the hedge is in place, the mathematical payouts align perfectly under every possible market condition:

### Scenario A: The Market Plummets (e.g., S&P 500 drops 30%)

![image](/picture/Scenario A.png|Scenario A: Down Market Protection (0% Floor))

- **The Options:** Because the S&P 500 finished below the starting strike price, the call options expire completely worthless. The $50 option budget is lost.
- **The Bonds:** The $950 general portfolio matures, earning its interest, and grows back to exactly $1,000.
- **The Result:** The client is credited **0%**. The principal is intact, and "Zero becomes the Hero".

### Scenario B: Moderate Market Growth (e.g., S&P 500 rises 8%)

![image](/picture/Scenario B.png|Scenario B: Moderate Growth Participation (8% Credit))

- **The Options:** The S&P 500 grew by 8%. The institutional investment bank pays the insurance company an 8% return on the option contract.
- **The Bonds:** The general portfolio matures to $1,000.
- **The Result:** The insurance company passes the 8% option payout directly to the client's cash value. The client's account is credited **8%**.

### Scenario C: A Bull Market Run (e.g., S&P 500 shoots up 25%)

![image](/picture/Scenario C.png|Scenario C: Bull Market Cap Participation (12% Cap))

- **The Options:** The index grew past the 12% cap. The carrier's purchased 0% option pays out the full 25%. However, because the carrier *sold* an option at the 12% strike, they owe the investment bank 13% (25% minus 12%).
- **The Math:** 25% (received) minus 13% (owed) = a net payoff of exactly **12%**.
- **The Result:** The client's account is credited the maximum cap of **12%**.

### Does the Carrier Keep the Excess Market Gains?

A very common misconception in the IUL marketplace is that if the S&P 500 goes up 30%, and your policy is capped at 12%, the insurance company pockets the remaining 18% as pure profit.

**This is completely false.**

Because the insurance company uses a fully hedged call spread, they have contractually neutralized any upside above the cap. When the market hits 30%, the excess 18% is legally transferred back to the investment bank that held the other side of the option trade.

The insurance company is in the business of managing **insurance risk**, not gambling on equity markets. They design the product to be completely market-neutral. Whether the market goes up 100% or down 50%, the carrier's profit margin remains virtually identical. They are the "house," and the house always immunizes its book.

### What Causes Caps and Floors to Change?

Because IUL crediting relies on real option pricing, the cap rates on these policies cannot be guaranteed at high levels forever. They fluctuate over time based on rational, market-based pricing.

Life insurance carriers review two primary variables to declare their cap rates:

### 1. The Option Budget (Derived from Bond Yields)

The size of the option budget is dictated by the yields of the general account's bond portfolio.

- **Low-Interest Rate Environments:** When interest rates are low, the carrier's bond portfolio yields less. The carrier must allocate more than $950 (e.g., $960) to guarantee the 0% floor. This leaves a smaller option budget ($40), which naturally compresses cap rates down.
- **High-Interest Rate Environments:** As interest rates rise, the general portfolio yield increases. The carrier can allocate less money (e.g., $940) to guarantee the floor, leaving a larger option budget ($60) to purchase higher caps.

### 2. The Cost of Options (Market Volatility)

Option prices are set by Wall Street investment banks and are heavily influenced by market volatility (often measured by the VIX), treasury rates, and dividend yields.

- **High Volatility:** When the stock market is experiencing wild swings, option prices skyrocket. Because options are more expensive, the carrier's fixed option budget can only afford to buy a lower cap.
- **Low Volatility:** When the market is calm, options are cheap. The same option budget can purchase a significantly wider call spread, resulting in higher cap rates for policyholders.

### The Summary

Indexed Universal Life is not a get-rich-quick scheme, nor is it a magical investment. It is a highly engineered, structured fixed-income instrument designed to provide a risk-premium return over traditional fixed accounts.

By accepting a cap on the very best market years, you legally bind the insurance company to absorb 100% of your market downside. It is institutional math working exactly as designed—shielding your principal so your wealth can compound safely, year after year.
`
};

EDUCATION_CONTENT.push(NEW_ARTICLE);
EDUCATION_CONTENT.push(IUL_GUARANTEES_ARTICLE);
EDUCATION_CONTENT.push(AVERAGE_RETURN_ARTICLE);
EDUCATION_CONTENT.push(HEDGING_ARTICLE);

  const STORIES: SuccessStory[] = [
  { 
    id: 1, 
    title: "$600k Premium Paid with $65,437", 
    age: 48, 
    policyYears: 11, 
    return: "9.00%", 
    category: "Growth",
    details: {
      totalPremium: "$600,000",
      indexRate: "9.00%",
      interestCredited: "$65,437",
      accumulationValue: "$785,050",
      deathBenefit: "$6,454,036",
      costOfInsurance: "$16,374"
    },
    actualLedger: [
      { year: 2017, premium: "120,000", rate: "12.5%", accum: "110,118", deathBenefit: "6,454,036" },
      { year: 2018, premium: "120,000", rate: "12.25%", accum: "231,905", deathBenefit: "6,454,036" },
      { year: 2019, premium: "120,000", rate: "0%", accum: "328,687", deathBenefit: "6,454,036" },
      { year: 2020, premium: "120,000", rate: "11%", accum: "472,654", deathBenefit: "6,454,036" },
      { year: 2021, premium: "120,000", rate: "10.5%", accum: "629,178", deathBenefit: "6,454,036" },
      { year: 2022, premium: "0", rate: "9%", accum: "667,599", deathBenefit: "6,454,036" },
      { year: 2023, premium: "0", rate: "0%", accum: "650,446", deathBenefit: "6,454,036" },
      { year: 2024, premium: "0", rate: "9.25%", accum: "692,816", deathBenefit: "6,454,036" },
      { year: 2025, premium: "0", rate: "8.75%", accum: "735,987", deathBenefit: "6,454,036" },
      { year: 2026, premium: "0", rate: "9%", accum: "785,050", deathBenefit: "6,454,036" },
    ],
    illustratedLedger: [
      { year: 1, premium: "120,000", rate: "7.06%", accum: "110,118", deathBenefit: "6,454,036" },
      { year: 2, premium: "120,000", rate: "7.06%", accum: "231,905", deathBenefit: "6,454,036" },
      { year: 3, premium: "120,000", rate: "7.06%", accum: "328,687", deathBenefit: "6,454,036" },
      { year: 4, premium: "120,000", rate: "7.06%", accum: "472,654", deathBenefit: "6,454,036" },
      { year: 5, premium: "120,000", rate: "7.06%", accum: "629,178", deathBenefit: "6,454,036" },
      { year: 6, premium: "0", rate: "7.06%", accum: "667,599", deathBenefit: "6,454,036" },
      { year: 7, premium: "0", rate: "7.06%", accum: "650,446", deathBenefit: "6,454,036" },
      { year: 8, premium: "0", rate: "7.06%", accum: "678,586", deathBenefit: "6,454,036" },
      { year: 9, premium: "0", rate: "7.06%", accum: "709,193", deathBenefit: "6,454,036" },
      { year: 10, premium: "0", rate: "7.06%", accum: "742,250", deathBenefit: "6,454,036" },
    ],
    actualTotals: { premium: "600,000", rate: "8.23%" },
    illustratedTotals: { premium: "600,000", rate: "7.06%" },
    finalAnalysis: "This policy was issued in 2017 with Allianz Life Insurance Company and the LifePro + product. The policy was designed with a level death benefit and it was maximum funded up to the Modified Endowment Contract (MEC) limit of $120,000 for 5 years. Although it has experienced two 0% interest credits, after 11 full years, the policy has averaged 8.23% and has an accumulation value of $785,050. The original illustration projected the client should have $742,250. This is well within the margin of error. This policy has performed EXACTLY as originally illustrated."
  },
  { 
    id: 2, 
    title: "19-year-old policy ahead of schedule", 
    age: 57, 
    policyYears: 19, 
    return: "8.94%", 
    category: "Stability",
    details: {
      totalPremium: "$220,000",
      indexRate: "8.94%",
      interestCredited: "$39,909",
      accumulationValue: "$482,947",
      deathBenefit: "$715,000",
      costOfInsurance: "$2,813"
    },
    actualLedger: [
      { year: 2008, premium: "44,000", rate: "0.00%", accum: "36,009", deathBenefit: "715,000" },
      { year: 2009, premium: "44,000", rate: "0.00%", accum: "71,906", deathBenefit: "715,000" },
      { year: 2010, premium: "44,000", rate: "18.80%", accum: "127,078", deathBenefit: "715,000" },
      { year: 2011, premium: "44,000", rate: "9.52%", accum: "178,018", deathBenefit: "715,000" },
      { year: 2012, premium: "44,000", rate: "1.76%", accum: "217,696", deathBenefit: "715,000" },
      { year: 2013, premium: "0", rate: "7.10%", accum: "234,299", deathBenefit: "715,000" },
      { year: 2014, premium: "0", rate: "12.25%", accum: "259,167", deathBenefit: "715,000" },
      { year: 2015, premium: "0", rate: "10.15%", accum: "282,200", deathBenefit: "715,000" },
      { year: 2016, premium: "0", rate: "0.00%", accum: "279,632", deathBenefit: "715,000" },
      { year: 2017, premium: "0", rate: "8.59%", accum: "304,583", deathBenefit: "715,000" },
      { year: 2018, premium: "0", rate: "8.24%", accum: "330,608", deathBenefit: "715,000" },
      { year: 2019, premium: "0", rate: "5.18%", accum: "348,300", deathBenefit: "715,000" },
      { year: 2020, premium: "0", rate: "0%", accum: "347,679", deathBenefit: "715,000" },
      { year: 2021, premium: "0", rate: "12.39%", accum: "386,674", deathBenefit: "715,000" },
      { year: 2022, premium: "0", rate: "0%", accum: "385,900", deathBenefit: "715,000" },
      { year: 2023, premium: "0", rate: "0%", accum: "384,827", deathBenefit: "715,000" },
      { year: 2024, premium: "0", rate: "9.10%", accum: "418,476", deathBenefit: "715,000" },
      { year: 2025, premium: "0", rate: "6.87%", accum: "445,940", deathBenefit: "715,000" },
      { year: 2026, premium: "0", rate: "8.94%", accum: "482,947", deathBenefit: "715,000" },
    ],
    illustratedLedger: [
      { year: 1, premium: "44,000", rate: "5.95%", accum: "38,308", deathBenefit: "715,000" },
      { year: 2, premium: "44,000", rate: "5.95%", accum: "78,870", deathBenefit: "715,000" },
      { year: 3, premium: "44,000", rate: "5.95%", accum: "121,871", deathBenefit: "715,000" },
      { year: 4, premium: "44,000", rate: "5.95%", accum: "167,479", deathBenefit: "715,000" },
      { year: 5, premium: "44,000", rate: "5.95%", accum: "215,869", deathBenefit: "715,000" },
      { year: 6, premium: "0", rate: "5.95%", accum: "223,172", deathBenefit: "715,000" },
      { year: 7, premium: "0", rate: "5.95%", accum: "232,582", deathBenefit: "715,000" },
      { year: 8, premium: "0", rate: "5.95%", accum: "242,216", deathBenefit: "715,000" },
      { year: 9, premium: "0", rate: "5.95%", accum: "254,557", deathBenefit: "715,000" },
      { year: 10, premium: "0", rate: "5.95%", accum: "270,216", deathBenefit: "715,000" },
      { year: 11, premium: "0", rate: "5.95%", accum: "286,696", deathBenefit: "659,987" },
      { year: 12, premium: "0", rate: "5.95%", accum: "302,563", deathBenefit: "629,752" },
      { year: 13, premium: "0", rate: "5.95%", accum: "319,181", deathBenefit: "597,540" },
      { year: 14, premium: "0", rate: "5.95%", accum: "335,116", deathBenefit: "563,220" },
      { year: 15, premium: "0", rate: "5.95%", accum: "353,831", deathBenefit: "526,655" },
      { year: 16, premium: "0", rate: "5.95%", accum: "372,372", deathBenefit: "487,698" },
      { year: 17, premium: "0", rate: "5.95%", accum: "391,805", deathBenefit: "446,192" },
      { year: 18, premium: "0", rate: "5.95%", accum: "433,299", deathBenefit: "401,971" },
      { year: 19, premium: "0", rate: "5.95%", accum: "455,641", deathBenefit: "375,584" },
    ],
    actualTotals: { premium: "220,000", rate: "6.26%" },
    illustratedTotals: { premium: "220,000", rate: "5.95%" },
    finalAnalysis: "This policy was issued in 2008 and has been active for 19 years. With a total premium of $220,000 paid over the first 5 years, the policy has grown to an accumulation value of $482,947. Despite several years of 0% interest credits, the policy has achieved a cumulative average return of approximately 6.26%, outperforming the original illustration's projection of $455,641. This demonstrates the stability and long-term growth potential of the IUL product even through volatile market cycles."
  },
  { 
    id: 3, 
    title: "12 Year Old Policy Averaging 6.52%",
    age: 47,
    policyYears: 12,
    return: "4.72%",
    category: "Stability",
    details: {
      totalPremium: "$1,226,985",
      indexRate: "4.72%",
      interestCredited: "$75,178",
      accumulationValue: "$1,662,175",
      deathBenefit: "$4,833,576",
      costOfInsurance: "$7,638"
    },
    actualLedger: [
      { year: 2015, premium: "245,397", rate: "0.00%", accum: "204,388", deathBenefit: "5,038,661" },
      { year: 2016, premium: "245,397", rate: "6.82%", accum: "432,626", deathBenefit: "5,496,281" },
      { year: 2017, premium: "245,397", rate: "16.91%", accum: "738,586", deathBenefit: "5,572,162" },
      { year: 2018, premium: "245,398", rate: "5.89%", accum: "987,512", deathBenefit: "5,821,088" },
      { year: 2019, premium: "245,398", rate: "2.70%", accum: "1,207,611", deathBenefit: "6,038,547" },
      { year: 2020, premium: "0", rate: "8.25%", accum: "1,274,249", deathBenefit: "6,107,825" },
      { year: 2021, premium: "0", rate: "8.69%", accum: "1,352,300", deathBenefit: "6,185,876" },
      { year: 2022, premium: "0", rate: "0.00%", accum: "1,321,808", deathBenefit: "6,155,384" },
      { year: 2023, premium: "0", rate: "3.52%", accum: "1,342,234", deathBenefit: "4,833,576" },
      { year: 2024, premium: "0", rate: "15.85%", accum: "1,527,636", deathBenefit: "4,833,576" },
      { year: 2025, premium: "0", rate: "4.85%", accum: "1,594,081", deathBenefit: "4,833,576" },
      { year: 2026, premium: "0", rate: "4.72%", accum: "1,662,175", deathBenefit: "4,833,576" },
    ],
    illustratedLedger: [
      { year: 1, premium: "245,397", rate: "7.50%", accum: "220,705", deathBenefit: "5,054,283" },
      { year: 2, premium: "245,397", rate: "7.50%", accum: "457,405", deathBenefit: "5,290,983" },
      { year: 3, premium: "245,397", rate: "7.50%", accum: "711,151", deathBenefit: "5,544,729" },
      { year: 4, premium: "245,398", rate: "7.50%", accum: "982,999", deathBenefit: "5,816,577" },
      { year: 5, premium: "245,398", rate: "7.50%", accum: "1,274,044", deathBenefit: "6,107,622" },
      { year: 6, premium: "0", rate: "7.50%", accum: "1,340,207", deathBenefit: "4,833,578" },
      { year: 7, premium: "0", rate: "7.50%", accum: "1,411,903", deathBenefit: "4,833,578" },
      { year: 8, premium: "0", rate: "7.50%", accum: "1,489,672", deathBenefit: "4,833,578" },
      { year: 9, premium: "0", rate: "7.50%", accum: "1,574,288", deathBenefit: "4,833,578" },
      { year: 10, premium: "0", rate: "7.50%", accum: "1,666,599", deathBenefit: "4,833,578" },
      { year: 11, premium: "0", rate: "7.50%", accum: "1,758,280", deathBenefit: "4,833,578" },
      { year: 12, premium: "0", rate: "7.50%", accum: "1,861,410", deathBenefit: "4,833,578" },
    ],
    actualTotals: { premium: "1,226,985", rate: "6.52%" },
    illustratedTotals: { premium: "1,226,985", rate: "7.50%" },
    finalAnalysis: "After 12 completed policy years, this policy has an accumulation value of $1,662,175 against total premiums of $1,226,985. For the year ending October 4, 2026, no additional premium was paid. The policy earned $75,177.54 in interest credits at a blended index rate of approximately 4.72%, with $7,637.64 in insurance charges and $90 in expense charges. Accumulation value increased by $67,449.90 from the statement's adjusted beginning value of $1,594,725.10. Across the 12 recorded years, the arithmetic average index rate is 6.52%; this measures index crediting before policy charges. The original illustration assumed a 7.50% index rate and projected $1,861,410 in accumulation value at the end of year 12. Actual accumulation value is $199,235, or approximately 10.70%, below that projection. The policy continues to grow and maintains a $4,833,576 death benefit, while the comparison shows the effect of actual index credits averaging below the illustrated assumption."
  },
  { 
    id: 4, 
    title: "16 Year Old Policy Performance", 
    age: 44, 
    policyYears: 16, 
    return: "9.25%", 
    category: "Safety",
    details: {
      totalPremium: "$100,000",
      indexRate: "9.25%",
      interestCredited: "$12,364",
      accumulationValue: "$189,405",
      deathBenefit: "$512,549",
      costOfInsurance: "$1,981"
    },
    actualLedger: [
      { year: 2010, premium: "20,000", rate: "5.90%", accum: "16,399", deathBenefit: "512,549" },
      { year: 2011, premium: "20,027", rate: "3.70%", accum: "33,777", deathBenefit: "512,549" },
      { year: 2012, premium: "20,000", rate: "6.70%", accum: "52,693", deathBenefit: "512,549" },
      { year: 2013, premium: "20,000", rate: "3.80%", accum: "71,232", deathBenefit: "512,549" },
      { year: 2014, premium: "19,972", rate: "10.43%", accum: "96,235", deathBenefit: "512,549" },
      { year: 2015, premium: "0", rate: "13.40%", accum: "105,644", deathBenefit: "512,549" },
      { year: 2016, premium: "0", rate: "6.87%", accum: "109,534", deathBenefit: "512,549" },
      { year: 2017, premium: "0", rate: "12.00%", accum: "118,478", deathBenefit: "512,549" },
      { year: 2018, premium: "0", rate: "12.50%", accum: "129,467", deathBenefit: "512,549" },
      { year: 2019, premium: "0", rate: "4.80%", accum: "129,809", deathBenefit: "512,549" },
      { year: 2020, premium: "0", rate: "6.10%", accum: "135,804", deathBenefit: "512,549" },
      { year: 2021, premium: "0", rate: "5.60%", accum: "141,887", deathBenefit: "512,549" },
      { year: 2022, premium: "0", rate: "9.71%", accum: "154,030", deathBenefit: "512,549" },
      { year: 2023, premium: "0", rate: "8.75%", accum: "164,543", deathBenefit: "512,549" },
      { year: 2024, premium: "0", rate: "9.25%", accum: "175,253", deathBenefit: "512,549" },
      { year: 2025, premium: "0", rate: "9.25%", accum: "189,405", deathBenefit: "512,549" },
    ],
    illustratedLedger: [
      { year: 1, premium: "20,000", rate: "7.42%", accum: "17,539", deathBenefit: "512,549" },
      { year: 2, premium: "20,000", rate: "7.42%", accum: "36,269", deathBenefit: "512,549" },
      { year: 3, premium: "20,000", rate: "7.42%", accum: "56,279", deathBenefit: "512,549" },
      { year: 4, premium: "20,000", rate: "7.42%", accum: "77,614", deathBenefit: "512,549" },
      { year: 5, premium: "20,000", rate: "7.42%", accum: "100,430", deathBenefit: "512,549" },
      { year: 6, premium: "0", rate: "7.42%", accum: "104,736", deathBenefit: "512,549" },
      { year: 7, premium: "0", rate: "7.42%", accum: "109,249", deathBenefit: "512,549" },
      { year: 8, premium: "0", rate: "7.42%", accum: "114,037", deathBenefit: "512,549" },
      { year: 9, premium: "0", rate: "7.42%", accum: "119,021", deathBenefit: "512,549" },
      { year: 10, premium: "0", rate: "7.42%", accum: "124,268", deathBenefit: "512,549" },
      { year: 11, premium: "0", rate: "7.42%", accum: "132,100", deathBenefit: "512,549" },
      { year: 12, premium: "0", rate: "7.42%", accum: "140,357", deathBenefit: "512,549" },
      { year: 13, premium: "0", rate: "7.42%", accum: "149,081", deathBenefit: "512,549" },
      { year: 14, premium: "0", rate: "7.42%", accum: "158,319", deathBenefit: "512,549" },
      { year: 15, premium: "0", rate: "7.42%", accum: "168,120", deathBenefit: "512,549" },
      { year: 16, premium: "0", rate: "7.42%", accum: "178,541", deathBenefit: "512,549" },
    ],
    actualTotals: { premium: "100,000", rate: "8.05%" },
    illustratedTotals: { premium: "100,000", rate: "7.42%" },
    finalAnalysis: "This 16-year-old policy demonstrates consistent growth and the long-term reliability of the IUL strategy. After 16 years, the policy has an accumulation value of $189,405, having averaged an 8.05% annual return. This performance outperforms the original illustration's 7.42% projection, proving that even with market fluctuations, the strategy remains outstanding over the long term."
  },
  { 
    id: 5, 
    title: "14 Year Old LSW IUL On 28 Year Old", 
    age: 28, 
    policyYears: 14, 
    return: "9.25%", 
    category: "Stability",
    details: {
      totalPremium: "$58,964",
      indexRate: "9.25%",
      interestCredited: "$7,531",
      accumulationValue: "$90,036",
      deathBenefit: "$316,381",
      costOfInsurance: "$925"
    },
    actualLedger: [
      { year: 2012, premium: "5,850", rate: "0.00%", accum: "5,189", deathBenefit: "255,227" },
      { year: 2013, premium: "5,400", rate: "7.59%", accum: "10,296", deathBenefit: "260,296" },
      { year: 2014, premium: "5,400", rate: "6.92%", accum: "16,181", deathBenefit: "255,858" },
      { year: 2015, premium: "4,950", rate: "11.43%", accum: "22,264", deathBenefit: "251,255" },
      { year: 2016, premium: "5,400", rate: "5.41%", accum: "28,107", deathBenefit: "278,107" },
      { year: 2017, premium: "5,433", rate: "4.72%", accum: "34,077", deathBenefit: "268,444" },
      { year: 2018, premium: "5,366", rate: "10.67%", accum: "42,254", deathBenefit: "251,972" },
      { year: 2019, premium: "5,400", rate: "7.92%", accum: "50,109", deathBenefit: "278,538" },
      { year: 2020, premium: "5,400", rate: "6.85%", accum: "58,019", deathBenefit: "292,804" },
      { year: 2021, premium: "5,400", rate: "6.81%", accum: "66,381", deathBenefit: "288,674" },
      { year: 2022, premium: "1,284", rate: "9.69%", accum: "73,724", deathBenefit: "253,266" },
      { year: 2023, premium: "1,227", rate: "1.82%", accum: "75,990", deathBenefit: "253,266" },
      { year: 2024, premium: "1,227", rate: "6.15%", accum: "81,578", deathBenefit: "253,266" },
      { year: 2025, premium: "1,227", rate: "9.25%", accum: "90,036", deathBenefit: "253,266" },
    ],
    illustratedLedger: [
      { year: 1, premium: "5,400", rate: "7.00%", accum: "4,911", deathBenefit: "254,911" },
      { year: 2, premium: "5,400", rate: "7.00%", accum: "10,139", deathBenefit: "260,139" },
      { year: 3, premium: "5,400", rate: "7.00%", accum: "15,704", deathBenefit: "264,704" },
      { year: 4, premium: "5,400", rate: "7.00%", accum: "21,630", deathBenefit: "271,630" },
      { year: 5, premium: "5,400", rate: "7.00%", accum: "27,940", deathBenefit: "277,940" },
      { year: 6, premium: "5,400", rate: "7.00%", accum: "34,658", deathBenefit: "284,658" },
      { year: 7, premium: "5,400", rate: "7.00%", accum: "41,812", deathBenefit: "291,812" },
      { year: 8, premium: "5,400", rate: "7.00%", accum: "49,425", deathBenefit: "299,425" },
      { year: 9, premium: "5,400", rate: "7.00%", accum: "57,532", deathBenefit: "307,532" },
      { year: 10, premium: "5,400", rate: "7.00%", accum: "66,132", deathBenefit: "316,132" },
      { year: 11, premium: "5,400", rate: "7.00%", accum: "75,765", deathBenefit: "325,765" },
      { year: 12, premium: "5,400", rate: "7.00%", accum: "86,072", deathBenefit: "336,072" },
      { year: 13, premium: "5,400", rate: "7.00%", accum: "97,098", deathBenefit: "347,098" },
      { year: 14, premium: "5,400", rate: "7.00%", accum: "108,895", deathBenefit: "358,895" },
    ],
    actualTotals: { premium: "58,964", rate: "6.80%" },
    illustratedTotals: { premium: "75,600", rate: "7.00%" },
    finalAnalysis: "This 14-year-old policy, issued to a 28-year-old client, demonstrates the power of starting early and the stability of the IUL strategy. With a total premium of $58,964 paid, the policy has grown to an accumulation value of $90,036. Over the 14-year period, the policy has achieved an average annual return of 6.80%, tracking closely with the original illustration's 7.00% projection. This case study highlights how consistent funding and market-linked growth can build significant cash value over time, while maintaining a substantial death benefit for long-term security."
  },
  { 
    id: 6, 
    title: "10 Year Old Premium Finance Policy", 
    age: 54, 
    policyYears: 10, 
    return: "3.75%", 
    category: "Stability",
    details: {
      totalPremium: "$1,590,561",
      indexRate: "3.75%",
      interestCredited: "$7,531",
      accumulationValue: "$1,701,487",
      deathBenefit: "$3,649,596",
      costOfInsurance: "$30,229"
    },
    actualLedger: [
      { year: 2016, premium: "227,223", rate: "6.98%", accum: "196,026", deathBenefit: "3,842,698" },
      { year: 2017, premium: "227,223", rate: "15.00%", accum: "435,746", deathBenefit: "4,085,342" },
      { year: 2018, premium: "227,223", rate: "0.00%", accum: "614,877", deathBenefit: "4,264,473" },
      { year: 2019, premium: "227,223", rate: "13.45%", accum: "901,275", deathBenefit: "4,550,871" },
      { year: 2020, premium: "227,223", rate: "7.05%", accum: "1,154,330", deathBenefit: "4,800,605" },
      { year: 2021, premium: "227,223", rate: "7.75%", accum: "1,434,893", deathBenefit: "5,081,190" },
      { year: 2022, premium: "227,223", rate: "0.00%", accum: "1,606,671", deathBenefit: "5,253,638" },
      { year: 2023, premium: "0", rate: "2.28%", accum: "1,611,282", deathBenefit: "3,649,596" },
      { year: 2024, premium: "0", rate: "5.50%", accum: "1,669,033", deathBenefit: "3,649,596" },
      { year: 2025, premium: "0", rate: "3.75%", accum: "1,701,487", deathBenefit: "3,649,596" },
    ],
    illustratedLedger: [
      { year: 1, premium: "227,223", rate: "6.86%", accum: "195,799", deathBenefit: "3,845,395" },
      { year: 2, premium: "227,223", rate: "6.86%", accum: "403,511", deathBenefit: "4,053,107" },
      { year: 3, premium: "227,223", rate: "6.86%", accum: "623,766", deathBenefit: "4,273,362" },
      { year: 4, premium: "227,223", rate: "6.86%", accum: "857,371", deathBenefit: "4,506,967" },
      { year: 5, premium: "227,223", rate: "6.86%", accum: "1,105,293", deathBenefit: "4,754,889" },
      { year: 6, premium: "227,223", rate: "6.86%", accum: "1,370,451", deathBenefit: "5,020,047" },
      { year: 7, premium: "227,223", rate: "6.86%", accum: "1,654,086", deathBenefit: "5,303,682" },
      { year: 8, premium: "0", rate: "6.86%", accum: "1,735,011", deathBenefit: "3,649,596" },
      { year: 9, premium: "0", rate: "6.86%", accum: "1,822,289", deathBenefit: "3,649,596" },
      { year: 10, premium: "0", rate: "6.86%", accum: "1,916,597", deathBenefit: "3,649,596" },
    ],
    actualTotals: { premium: "1,590,561", rate: "6.18%" },
    illustratedTotals: { premium: "1,590,561", rate: "6.86%" },
    finalAnalysis: "The policy started off ahead of schedule and fell behind after 3 years of below average index credits and because the client took an unplanned loan sooner than expected. Despite these challenges, the policy maintains a significant accumulation value of $1,701,487 and continues to provide a substantial death benefit, demonstrating the long-term viability of the premium finance strategy even when adjustments are required."
  },
  { 
    id: 7, 
    title: "$8.9M Premium Policy Performance", 
    age: 53, 
    policyYears: 10, 
    return: "9.00%", 
    category: "Stability",
    details: {
      totalPremium: "$8,925,383",
      indexRate: "9.00%",
      interestCredited: "$918,379",
      accumulationValue: "$11,060,647",
      deathBenefit: "$17,813,619",
      costOfInsurance: "$55,701"
    },
    actualLedger: [
      { year: 2017, premium: "1,275,054", rate: "11.68%", accum: "1,135,087", deathBenefit: "17,813,619" },
      { year: 2018, premium: "1,275,055", rate: "7.02%", accum: "2,307,254", deathBenefit: "17,813,619" },
      { year: 2019, premium: "1,275,055", rate: "4.68%", accum: "3,489,793", deathBenefit: "17,813,619" },
      { year: 2020, premium: "1,275,055", rate: "1.59%", accum: "4,591,922", deathBenefit: "17,813,619" },
      { year: 2021, premium: "1,275,055", rate: "10.50%", accum: "6,226,500", deathBenefit: "17,813,619" },
      { year: 2022, premium: "1,275,054", rate: "0.00%", accum: "7,271,770", deathBenefit: "17,813,619" },
      { year: 2023, premium: "1,275,055", rate: "8.75%", accum: "9,058,615", deathBenefit: "17,813,619" },
      { year: 2024, premium: "0", rate: "8.75%", accum: "9,702,795", deathBenefit: "17,813,619" },
      { year: 2025, premium: "0", rate: "7.38%", accum: "10,276,988", deathBenefit: "17,813,619" },
      { year: 2026, premium: "0", rate: "9.00%", accum: "11,060,647", deathBenefit: "17,813,619" },
    ],
    illustratedLedger: [
      { year: 1, premium: "1,275,055", rate: "6.90%", accum: "1,081,113", deathBenefit: "17,813,619" },
      { year: 2, premium: "1,275,055", rate: "6.90%", accum: "2,243,846", deathBenefit: "17,813,619" },
      { year: 3, premium: "1,275,055", rate: "6.90%", accum: "3,492,738", deathBenefit: "17,813,619" },
      { year: 4, premium: "1,275,055", rate: "6.90%", accum: "4,833,222", deathBenefit: "17,813,619" },
      { year: 5, premium: "1,275,055", rate: "6.90%", accum: "6,271,952", deathBenefit: "17,813,619" },
      { year: 6, premium: "1,275,055", rate: "6.90%", accum: "7,816,949", deathBenefit: "17,813,619" },
      { year: 7, premium: "1,275,055", rate: "6.90%", accum: "9,476,945", deathBenefit: "18,480,043" },
      { year: 8, premium: "0", rate: "6.90%", accum: "9,972,208", deathBenefit: "18,947,195" },
      { year: 9, premium: "0", rate: "6.90%", accum: "10,502,349", deathBenefit: "19,429,345" },
      { year: 10, premium: "0", rate: "6.90%", accum: "11,070,346", deathBenefit: "19,931,495" },
    ],
    actualTotals: { premium: "8,925,383", rate: "6.94%" },
    illustratedTotals: { premium: "8,925,385", rate: "6.90%" },
    finalAnalysis: "This 10-year-old policy demonstrates the power of high-premium funding in a growth-oriented IUL strategy. With nearly $9 million in total premiums paid over the first 7 years, the policy has reached an accumulation value of over $11 million. Despite a 0% credit in 2022, the policy's average performance remains strong, tracking closely with the original illustration and providing a substantial death benefit of over $17.8 million."
  },
  { 
    id: 8, 
    title: "First Anniversary, Ahead of Schedule", 
    age: 46, 
    policyYears: 1, 
    return: "14.15%", 
    category: "Growth",
    details: {
      totalPremium: "$78,000",
      indexRate: "14.15%",
      interestCredited: "$8,915",
      accumulationValue: "$72,496",
      deathBenefit: "$1,160,418",
      costOfInsurance: "$15,086"
    },
    actualLedger: [
      { year: 2026, premium: "78,000", rate: "14.15%", accum: "72,496", deathBenefit: "1,160,418" },
    ],
    illustratedLedger: [
      { year: 1, premium: "78,000", rate: "6.00%", accum: "67,597", deathBenefit: "1,155,519" },
    ],
    actualTotals: { premium: "78,000", rate: "14.15%" },
    illustratedTotals: { premium: "78,000", rate: "6.00%" },
    finalAnalysis: "This policy is just one year old, but it's already showing strong performance. Despite high initial costs, the policy has achieved a 14.15% index rate in its first year, resulting in an accumulation value of $72,496, which is ahead of the original illustration's projection of $67,597. This demonstrates the potential for IUL policies to outperform expectations even in their early stages, providing both growth and a significant death benefit."
  },
  { 
    id: 9, 
    title: "$37M Policy Far Ahead of Schedule", 
    age: 59, 
    policyYears: 11, 
    return: "2.85%", 
    category: "Growth",
    details: {
      totalPremium: "$14,214,552",
      indexRate: "2.85%",
      interestCredited: "$457,914",
      accumulationValue: "$16,468,963",
      deathBenefit: "$37,968,963",
      costOfInsurance: "$154,598"
    },
    actualLedger: [
      { year: 2015, premium: "1,579,395", rate: "0.00%", accum: "1,241,447", deathBenefit: "24,219,378" },
      { year: 2016, premium: "1,579,395", rate: "3.20%", accum: "2,555,007", deathBenefit: "24,055,007" },
      { year: 2017, premium: "1,579,394", rate: "21.04%", accum: "4,593,326", deathBenefit: "26,093,326" },
      { year: 2018, premium: "1,579,395", rate: "1.57%", accum: "5,887,715", deathBenefit: "27,387,715" },
      { year: 2019, premium: "1,579,395", rate: "9.52%", accum: "7,757,078", deathBenefit: "29,257,078" },
      { year: 2020, premium: "1,579,394", rate: "11.41%", accum: "9,974,215", deathBenefit: "31,447,772" },
      { year: 2021, premium: "1,579,395", rate: "7.64%", accum: "12,021,066", deathBenefit: "33,495,080" },
      { year: 2022, premium: "1,579,395", rate: "0.00%", accum: "13,209,656", deathBenefit: "34,709,656" },
      { year: 2023, premium: "1,579,394", rate: "2.88%", accum: "14,785,854", deathBenefit: "36,285,854" },
      { year: 2024, premium: "0", rate: "11.39%", accum: "16,165,736", deathBenefit: "37,665,736" },
      { year: 2025, premium: "0", rate: "2.85%", accum: "16,468,963", deathBenefit: "37,968,963" },
    ],
    illustratedLedger: [
      { year: 1, premium: "1,579,395", rate: "7.00%", accum: "1,336,657", deathBenefit: "22,836,657" },
      { year: 2, premium: "1,579,395", rate: "7.00%", accum: "2,755,519", deathBenefit: "24,255,519" },
      { year: 3, premium: "1,579,395", rate: "7.00%", accum: "4,259,907", deathBenefit: "25,759,907" },
      { year: 4, premium: "1,579,395", rate: "7.00%", accum: "5,852,756", deathBenefit: "27,352,756" },
      { year: 5, premium: "1,579,395", rate: "7.00%", accum: "7,537,506", deathBenefit: "29,037,506" },
      { year: 6, premium: "1,579,395", rate: "7.00%", accum: "9,338,994", deathBenefit: "30,838,994" },
      { year: 7, premium: "1,579,395", rate: "7.00%", accum: "11,268,839", deathBenefit: "32,768,839" },
      { year: 8, premium: "0", rate: "7.00%", accum: "11,823,364", deathBenefit: "21,500,000" },
      { year: 9, premium: "0", rate: "7.00%", accum: "12,426,207", deathBenefit: "21,500,000" },
      { year: 10, premium: "0", rate: "7.00%", accum: "13,082,060", deathBenefit: "21,500,000" },
      { year: 11, premium: "0", rate: "7.00%", accum: "13,728,794", deathBenefit: "21,500,000" },
    ],
    actualTotals: { premium: "14,214,552", rate: "6.50%" },
    illustratedTotals: { premium: "11,055,765", rate: "7.00%" },
    finalAnalysis: "This massive $37 million policy represents the pinnacle of high-performance IUL strategies. With over $14 million in premiums paid, the policy has achieved an accumulation value of $16.4 million in just 11 years, significantly outperforming the original illustration's projection of $13.7 million. Despite market volatility, including years with 0% credits, the policy's ability to capture high-performance years (like the 21.04% credit in 2017) has propelled it far ahead of schedule. This case study demonstrates how 'big numbers' and strategic funding can create a powerful financial engine that provides both substantial cash value growth and an extraordinary death benefit."
  },
  { 
    id: 10, 
    title: "Behind Plan, Underpaid Premiums", 
    age: 53, 
    policyYears: 6, 
    return: "8.53%", 
    category: "Underperform",
    details: {
      totalPremium: "$41,000",
      indexRate: "8.53%",
      interestCredited: "$2,341",
      accumulationValue: "$33,159",
      deathBenefit: "$191,504",
      costOfInsurance: "$2,577"
    },
    actualLedger: [
      { year: 2020, premium: "11,000", rate: "0.00%", accum: "8,652", deathBenefit: "188,198" },
      { year: 2021, premium: "6,000", rate: "9.75%", accum: "13,268", deathBenefit: "192,722" },
      { year: 2022, premium: "6,000", rate: "2.41%", accum: "17,274", deathBenefit: "196,728" },
      { year: 2023, premium: "6,000", rate: "5.76%", accum: "21,866", deathBenefit: "201,320" },
      { year: 2024, premium: "6,000", rate: "9.25%", accum: "27,397", deathBenefit: "196,523" },
      { year: 2025, premium: "6,000", rate: "8.53%", accum: "33,159", deathBenefit: "191,504" },
    ],
    illustratedLedger: [
      { year: 1, premium: "11,000", rate: "6.00%", accum: "9,082", deathBenefit: "188,536" },
      { year: 2, premium: "8,586", rate: "6.00%", accum: "16,176", deathBenefit: "195,630" },
      { year: 3, premium: "8,355", rate: "6.00%", accum: "23,355", deathBenefit: "202,809" },
      { year: 4, premium: "8,145", rate: "6.00%", accum: "30,661", deathBenefit: "199,615" },
      { year: 5, premium: "7,953", rate: "6.00%", accum: "38,123", deathBenefit: "196,052" },
      { year: 6, premium: "14,894", rate: "6.00%", accum: "52,836", deathBenefit: "199,189" },
    ],
    actualTotals: { premium: "41,000", rate: "5.95%" },
    illustratedTotals: { premium: "58,933", rate: "6.00%" },
    finalAnalysis: "The reason the policy is behind is mostly from the client not paying the planned premium. Past missed premiums can be caught up but it wll still be behind."
  },
  { 
    id: 11, 
    title: "Poor Index Performance", 
    age: 46, 
    policyYears: 5, 
    return: "4.42%", 
    category: "Underperform",
    details: {
      totalPremium: "$86,971",
      indexRate: "4.42%",
      interestCredited: "$3,400",
      accumulationValue: "$74,992",
      deathBenefit: "$385,690",
      costOfInsurance: "$3,033"
    },
    actualLedger: [
      { year: 2022, premium: "14,694", rate: "3.07%", accum: "11,372", deathBenefit: "322,070" },
      { year: 2023, premium: "17,694", rate: "0.00%", accum: "25,298", deathBenefit: "335,996" },
      { year: 2024, premium: "18,194", rate: "4.93%", accum: "41,308", deathBenefit: "352,006" },
      { year: 2025, premium: "18,194", rate: "4.20%", accum: "57,628", deathBenefit: "368,326" },
      { year: 2026, premium: "18,194", rate: "4.42%", accum: "74,992", deathBenefit: "385,690" },
    ],
    illustratedLedger: [
      { year: 1, premium: "12,194", rate: "6.00%", accum: "9,521", deathBenefit: "320,219" },
      { year: 2, premium: "12,194", rate: "6.00%", accum: "19,610", deathBenefit: "330,308" },
      { year: 3, premium: "12,194", rate: "6.00%", accum: "30,293", deathBenefit: "340,991" },
      { year: 4, premium: "12,194", rate: "6.00%", accum: "41,595", deathBenefit: "352,293" },
      { year: 5, premium: "12,194", rate: "6.00%", accum: "53,584", deathBenefit: "364,282" },
    ],
    actualTotals: { premium: "86,971", rate: "3.32%" },
    illustratedTotals: { premium: "60,970", rate: "6.00%" },
    finalAnalysis: "This policy is currently underperforming relative to the original illustration due to market returns trailing the 6% projection. Even though the client has significantly overfunded the contract by paying over $26,000 more in premium than originally planned, the average index credit of 3.32% is much less than it needs to be. The client is in one indexing strategy and has not diversified the allocations in order to acheive more consistent index credits."
  },
  {
    id: 12,
    title: "11 Year Old Policy Averaging 6.54%",
    age: 54,
    policyYears: 11,
    return: "4.49%",
    category: "Stability",
    details: {
      totalPremium: "$67,200",
      indexRate: "4.49%",
      interestCredited: "$3,609",
      accumulationValue: "$83,795",
      deathBenefit: "$232,946",
      costOfInsurance: "$384"
    },
    actualLedger: [
      { year: 2015, premium: "13,350", rate: "0.00%", accum: "10,653", deathBenefit: "232,946" },
      { year: 2016, premium: "13,350", rate: "6.56%", accum: "22,728", deathBenefit: "232,946" },
      { year: 2017, premium: "13,350", rate: "20.52%", accum: "40,351", deathBenefit: "232,946" },
      { year: 2018, premium: "13,350", rate: "0.00%", accum: "50,934", deathBenefit: "232,946" },
      { year: 2019, premium: "13,350", rate: "15.21%", accum: "70,996", deathBenefit: "232,946" },
      { year: 2020, premium: "450", rate: "8.53%", accum: "75,390", deathBenefit: "232,946" },
      { year: 2021, premium: "0", rate: "8.40%", accum: "79,672", deathBenefit: "232,946" },
      { year: 2022, premium: "0", rate: "0.00%", accum: "77,796", deathBenefit: "232,946" },
      { year: 2023, premium: "0", rate: "3.45%", accum: "78,648", deathBenefit: "232,946" },
      { year: 2024, premium: "0", rate: "4.78%", accum: "80,660", deathBenefit: "232,946" },
      { year: 2025, premium: "0", rate: "4.49%", accum: "83,795", deathBenefit: "232,946" },
    ],
    illustratedLedger: [
      { year: 1, premium: "13,350", rate: "7.00%", accum: "11,464", deathBenefit: "232,946" },
      { year: 2, premium: "13,350", rate: "7.00%", accum: "23,696", deathBenefit: "232,946" },
      { year: 3, premium: "13,350", rate: "7.00%", accum: "36,755", deathBenefit: "232,946" },
      { year: 4, premium: "13,350", rate: "7.00%", accum: "50,708", deathBenefit: "232,946" },
      { year: 5, premium: "13,350", rate: "7.00%", accum: "65,629", deathBenefit: "232,946" },
      { year: 6, premium: "450", rate: "7.00%", accum: "68,545", deathBenefit: "232,946" },
      { year: 7, premium: "0", rate: "7.00%", accum: "71,281", deathBenefit: "232,946" },
      { year: 8, premium: "0", rate: "7.00%", accum: "74,293", deathBenefit: "232,946" },
      { year: 9, premium: "0", rate: "7.00%", accum: "77,614", deathBenefit: "232,946" },
      { year: 10, premium: "0", rate: "7.00%", accum: "81,277", deathBenefit: "232,946" },
      { year: 11, premium: "0", rate: "7.00%", accum: "86,476", deathBenefit: "232,946" },
    ],
    actualTotals: { premium: "67,200", rate: "6.54%" },
    illustratedTotals: { premium: "67,200", rate: "7.00%" },
    finalAnalysis: "This Allianz Life Pro+ policy was issued in December 2014 at age 54. It received $13,350 in each of its first five policy years and $450 in year six, for total premiums of $67,200, with no further premiums recorded through year 11. The latest supplied statement, ending December 23, 2025, shows an accumulation value of $83,794.75 and a level death benefit of $232,946. During that year, the policy earned $3,608.93 in interest credits at a blended index rate of 4.49%. After $384.10 in insurance charges and $90 in expense charges, accumulation value increased by $3,134.83. Across the 11 recorded years, the arithmetic average index crediting rate is 6.54%, before policy charges; this is not a net policy return. The supplied illustration, prepared in November 2014, assumed 7.00% and projected $86,476 in accumulation value at the end of year 11. Actual accumulation is $2,681.25, or approximately 3.10%, below that projection. The policy was ahead of the illustration at year seven, but the 0% credit in 2022 and subsequent rates below 7.00%, together with ongoing charges, brought it slightly below the original projection. This comparison uses accumulation values before loans and shows both the growth achieved and the difference from the original assumptions."
  },
  {
    "id": 13,
    "title": "12 Year Old Policy Averaging 6.31%",
    "age": 44,
    "policyYears": 12,
    "return": "5.08%",
    "category": "Underperform",
    "details": {
      "totalPremium": "$515,700",
      "indexRate": "5.08%",
      "interestCredited": "$32,017",
      "accumulationValue": "$686,897",
      "deathBenefit": "$2,438,520",
      "costOfInsurance": "$4,454"
    },
    "actualLedger": [
      {
        "year": 2015,
        "premium": "111,762",
        "rate": "9.21%",
        "accum": "102,724",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2016,
        "premium": "111,762",
        "rate": "0.00%",
        "accum": "196,075",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2017,
        "premium": "111,762",
        "rate": "12.02%",
        "accum": "324,720",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2018,
        "premium": "111,762",
        "rate": "12.38%",
        "accum": "469,793",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2019,
        "premium": "52,952",
        "rate": "1.99%",
        "accum": "517,210",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2020,
        "premium": "0",
        "rate": "12.50%",
        "accum": "568,011",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2021,
        "premium": "0",
        "rate": "7.96%",
        "accum": "599,872",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2022,
        "premium": "0",
        "rate": "4.06%",
        "accum": "611,249",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2023,
        "premium": "0",
        "rate": "0.00%",
        "accum": "598,666",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2024,
        "premium": "0",
        "rate": "4.95%",
        "accum": "615,477",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2025,
        "premium": "0",
        "rate": "5.53%",
        "accum": "644,539",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2026,
        "premium": "15,700",
        "rate": "5.08%",
        "accum": "686,897",
        "deathBenefit": "2,438,520"
      }
    ],
    "illustratedLedger": [
      {
        "year": 1,
        "premium": "111,762",
        "rate": "7.00%",
        "accum": "100,536",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 2,
        "premium": "111,762",
        "rate": "7.00%",
        "accum": "207,881",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 3,
        "premium": "111,762",
        "rate": "7.00%",
        "accum": "322,563",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 4,
        "premium": "111,762",
        "rate": "7.00%",
        "accum": "445,212",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 5,
        "premium": "52,952",
        "rate": "7.00%",
        "accum": "516,588",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 6,
        "premium": "0",
        "rate": "7.00%",
        "accum": "539,299",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 7,
        "premium": "0",
        "rate": "7.00%",
        "accum": "563,720",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 8,
        "premium": "0",
        "rate": "7.00%",
        "accum": "589,950",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 9,
        "premium": "0",
        "rate": "7.00%",
        "accum": "618,141",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 10,
        "premium": "0",
        "rate": "7.00%",
        "accum": "648,500",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 11,
        "premium": "0",
        "rate": "7.00%",
        "accum": "689,606",
        "deathBenefit": "2,438,520"
      },
      {
        "year": 12,
        "premium": "0",
        "rate": "7.00%",
        "accum": "733,235",
        "deathBenefit": "2,438,520"
      }
    ],
    "actualTotals": {
      "premium": "515,700",
      "rate": "6.31%"
    },
    "illustratedTotals": {
      "premium": "500,000",
      "rate": "7.00%"
    },
    "finalAnalysis": "This Allianz Life Pro+ policy was issued in February 2014 at age 44. The first five policy years received $500,000 in premiums, matching the original plan, followed by no premiums in years six through eleven. A further $15,699.62 in gross premiums was paid in year twelve, bringing total premiums to $515,699.62. The latest supplied statement, ending February 12, 2026, shows an accumulation value of $686,897.37. During that year, $14,886.13 of premium was credited after premium charges, and the policy earned $32,017.00 in interest credits. After $4,454.40 in insurance charges and $90 in expense charges, accumulation value increased by $42,358.73. The latest blended crediting rate was 5.08%, including the fixed allocation. Across all twelve recorded years, the arithmetic average of annual crediting rates is 6.31% before policy charges; it includes zero-credit years and is not a net policy return. The original illustration, prepared in January 2014, assumed 7.00% and projected $733,235 in accumulation value at the end of year twelve. Actual accumulation is $46,337.63, or approximately 6.32%, below that projection despite the additional premium. The policy was ahead of the illustration at year eight, but subsequent annual credits below 7.00% and ongoing charges left it behind the original projection. The comparison uses accumulation values before loans and the level $2,438,520 basic death benefit before any loan deductions. These results show the policy's growth and its shortfall against the original assumptions; future results are not guaranteed."
  },
  {
    id: 14,
    title: "$39.46 Million Death Claim Paid",
    age: 37,
    policyYears: 9,
    return: "7.79%",
    category: "Safety",
    details: {
      totalPremium: "$10,836,889",
      indexRate: "7.79%",
      interestCredited: "$844,578",
      accumulationValue: "$11,537,593",
      deathBenefit: "$39,458,334.85",
      costOfInsurance: "$147,925"
    },
    actualLedger: [
      { year: 2017, premium: "1,548,127", rate: "13.19%", accum: "1,365,574", deathBenefit: "29,286,316" },
      { year: 2018, premium: "1,548,127", rate: "11.76%", accum: "2,949,136", deathBenefit: "30,851,259" },
      { year: 2019, premium: "1,548,127", rate: "3.06%", accum: "4,327,430", deathBenefit: "32,228,167" },
      { year: 2020, premium: "1,548,127", rate: "13.65%", accum: "6,322,110", deathBenefit: "34,243,852" },
      { year: 2021, premium: "1,548,127", rate: "6.82%", accum: "8,049,283", deathBenefit: "35,970,025" },
      { year: 2022, premium: "1,548,127", rate: "3.66%", accum: "9,584,726", deathBenefit: "37,505,468" },
      { year: 2023, premium: "1,548,127", rate: "0.00%", accum: "10,770,724", deathBenefit: "38,691,466" },
      { year: 2024, premium: "0", rate: "5.20%", accum: "11,020,226", deathBenefit: "38,913,700" },
      { year: 2025, premium: "0", rate: "7.79%", accum: "11,537,593", deathBenefit: "39,458,335" },
    ],
    illustratedLedger: [
      { year: 1, premium: "1,548,127", rate: "7.00%", accum: "1,346,820", deathBenefit: "29,267,562" },
      { year: 2, premium: "1,548,127", rate: "7.00%", accum: "2,773,742", deathBenefit: "30,694,484" },
      { year: 3, premium: "1,548,127", rate: "7.00%", accum: "4,283,938", deathBenefit: "32,204,680" },
      { year: 4, premium: "1,548,127", rate: "7.00%", accum: "5,882,584", deathBenefit: "33,803,326" },
      { year: 5, premium: "1,548,127", rate: "7.00%", accum: "7,573,815", deathBenefit: "35,494,557" },
      { year: 6, premium: "1,548,127", rate: "7.00%", accum: "9,370,406", deathBenefit: "37,291,148" },
      { year: 7, premium: "1,548,127", rate: "7.00%", accum: "11,278,754", deathBenefit: "39,199,496" },
      { year: 8, premium: "0", rate: "7.00%", accum: "11,844,161", deathBenefit: "27,920,742" },
      { year: 9, premium: "0", rate: "7.00%", accum: "12,434,228", deathBenefit: "27,920,742" },
    ],
    actualTotals: { premium: "10,836,889", rate: "7.24%" },
    illustratedTotals: { premium: "10,836,889", rate: "7.00%" },
    deathClaim: { amount: "$39,458,334", paidYear: 2025, statementEndDate: "February 9, 2025", stampSrc: "/picture/card14-death-claim-paid.png" },
    finalAnalysis: "This indexed universal life policy was issued in February 2016 at age 37. The recorded premium history shows seven annual payments of approximately $1,548,127, totaling $10,836,889, followed by no premium in the final two completed years. The final supplied statement, ending February 9, 2025, shows accumulation value of $11,537,592.85. In that year, $844,578.31 in interest credits exceeded $147,925.33 in insurance charges, $112,169.28 in rider charges, and $67,116.48 in expense charges, increasing accumulation by $517,367.22. The latest blended annual crediting rate was 7.79%, and the nine-year arithmetic average was 7.24% before policy charges, including the zero-credit year. That average measures annual credits rather than a compounded or net policy return. The original January 2016 illustration assumed 7.00% and projected $12,434,228 at the end of year nine. Actual accumulation was $896,635.15, or approximately 7.21%, below that projection. The original plan also called for a switch from increasing Option B to level Option A coverage at the beginning of year eight. The actual policy retained Option B, so the cash-value comparison reflects different death-benefit coverage as well as the timing of credits and ongoing charges. At the final statement, reported basic death benefit of $29,458,334.85 plus the $10,000,000 term rider provided total death-benefit coverage of $39,458,334.85. The insured died in 2025, and a $39,458,334 death claim was paid. The claim is presented separately as the policy's insurance benefit. The performance ledgers stop at the last statement date, and the accumulation comparison uses values before loans."
  },
  {
    "id": 15,
    "title": "12 Year Old Policy Averaging 5.97%",
    "age": 43,
    "policyYears": 12,
    "return": "9.50%",
    "category": "Stability",
    "details": {
      "totalPremium": "$300,000",
      "indexRate": "9.50%",
      "interestCredited": "$33,359",
      "accumulationValue": "$383,146",
      "deathBenefit": "$1,507,283",
      "costOfInsurance": "$2,853"
    },
    "actualLedger": [
      {
        "year": 2015,
        "premium": "50,000",
        "rate": "10.96%",
        "accum": "51,628",
        "deathBenefit": "1,175,313"
      },
      {
        "year": 2016,
        "premium": "50,000",
        "rate": "0.00%",
        "accum": "89,306",
        "deathBenefit": "1,212,972"
      },
      {
        "year": 2017,
        "premium": "50,000",
        "rate": "12.89%",
        "accum": "148,275",
        "deathBenefit": "1,272,412"
      },
      {
        "year": 2018,
        "premium": "50,000",
        "rate": "8.64%",
        "accum": "206,488",
        "deathBenefit": "1,377,603"
      },
      {
        "year": 2019,
        "premium": "50,000",
        "rate": "2.10%",
        "accum": "252,987",
        "deathBenefit": "1,424,105"
      },
      {
        "year": 2020,
        "premium": "50,000",
        "rate": "0.00%",
        "accum": "294,264",
        "deathBenefit": "1,418,401"
      },
      {
        "year": 2021,
        "premium": "0",
        "rate": "12.50%",
        "accum": "324,496",
        "deathBenefit": "1,448,633"
      },
      {
        "year": 2022,
        "premium": "0",
        "rate": "0.00%",
        "accum": "318,521",
        "deathBenefit": "1,442,658"
      },
      {
        "year": 2023,
        "premium": "0",
        "rate": "0.00%",
        "accum": "312,794",
        "deathBenefit": "1,436,931"
      },
      {
        "year": 2024,
        "premium": "0",
        "rate": "9.00%",
        "accum": "335,318",
        "deathBenefit": "1,459,232"
      },
      {
        "year": 2025,
        "premium": "0",
        "rate": "6.02%",
        "accum": "352,731",
        "deathBenefit": "1,476,868"
      },
      {
        "year": 2026,
        "premium": "0",
        "rate": "9.50%",
        "accum": "383,146",
        "deathBenefit": "1,507,283"
      }
    ],
    "illustratedLedger": [
      {
        "year": 1,
        "premium": "50,000",
        "rate": "7.00%",
        "accum": "45,408",
        "deathBenefit": "1,169,545"
      },
      {
        "year": 2,
        "premium": "50,000",
        "rate": "7.00%",
        "accum": "93,788",
        "deathBenefit": "1,217,925"
      },
      {
        "year": 3,
        "premium": "50,000",
        "rate": "7.00%",
        "accum": "145,314",
        "deathBenefit": "1,269,451"
      },
      {
        "year": 4,
        "premium": "50,000",
        "rate": "7.00%",
        "accum": "200,165",
        "deathBenefit": "1,324,302"
      },
      {
        "year": 5,
        "premium": "50,000",
        "rate": "7.00%",
        "accum": "258,507",
        "deathBenefit": "1,382,644"
      },
      {
        "year": 6,
        "premium": "0",
        "rate": "7.00%",
        "accum": "270,898",
        "deathBenefit": "1,124,137"
      },
      {
        "year": 7,
        "premium": "0",
        "rate": "7.00%",
        "accum": "284,260",
        "deathBenefit": "1,124,137"
      },
      {
        "year": 8,
        "premium": "0",
        "rate": "7.00%",
        "accum": "298,722",
        "deathBenefit": "1,124,137"
      },
      {
        "year": 9,
        "premium": "0",
        "rate": "7.00%",
        "accum": "314,425",
        "deathBenefit": "1,124,137"
      },
      {
        "year": 10,
        "premium": "0",
        "rate": "7.00%",
        "accum": "331,537",
        "deathBenefit": "1,124,137"
      },
      {
        "year": 11,
        "premium": "0",
        "rate": "7.00%",
        "accum": "352,758",
        "deathBenefit": "1,124,137"
      },
      {
        "year": 12,
        "premium": "0",
        "rate": "7.00%",
        "accum": "375,323",
        "deathBenefit": "1,124,137"
      }
    ],
    "actualTotals": {
      "premium": "300,000",
      "rate": "5.97%"
    },
    "illustratedTotals": {
      "premium": "250,000",
      "rate": "7.00%"
    },
    "finalAnalysis": "This indexed universal life policy was issued in March 2014 at age 43. The recorded history shows $50,000 in premiums in each of the first six policy years, totaling $300,000, with no further premiums through year twelve. The original January 2014 illustration planned five $50,000 payments, totaling $250,000. The latest supplied statement, ending March 16, 2026, reports $383,146.37 in accumulation value and a $1,507,283.37 death benefit. During that year, the funded blended annual point-to-point account earned a 9.50% crediting rate and $33,358.77 in interest. After $2,853.12 in insurance charges and $90 in expense charges, accumulation value increased by $30,415.65. This followed a 6.02% credit in 2025. Across twelve completed policy years, the arithmetic average annual crediting rate is 5.97% before policy charges, including four zero-credit years. This average is not a compounded return or policy IRR. The original illustration assumed 7.00% and projected $375,323 in accumulation value at the end of year twelve. Actual accumulation is $7,823.37, or approximately 2.08%, above that projection. The comparison also reflects $50,000 in additional premium and different death-benefit coverage: the original plan switched from increasing Option B to level Option A at the beginning of year six, while the actual policy retained Option B. The higher accumulation value therefore should not be read as evidence that index credits exceeded the original assumptions. The ledgers compare matching completed policy years and use accumulation values before loans. These results show the policy's accumulated value and insurance protection through the latest statement date; future results are not guaranteed."
  },

  {
    "id": 16,
    "title": "3 Year Old Policy Averaging 4.87%",
    "age": 58,
    "policyYears": 3,
    "return": "1.73%",
    "category": "Stability",
    "details": {
      "totalPremium": "$375,000",
      "indexRate": "1.73%",
      "interestCredited": "$5,661",
      "accumulationValue": "$332,471",
      "deathBenefit": "$1,627,646",
      "costOfInsurance": "$6,030"
    },
    "actualLedger": [
      {
        "year": 2024,
        "premium": "125,000",
        "rate": "9.54%",
        "accum": "113,042",
        "deathBenefit": "1,408,217"
      },
      {
        "year": 2025,
        "premium": "125,000",
        "rate": "3.33%",
        "accum": "223,525",
        "deathBenefit": "1,518,700"
      },
      {
        "year": 2026,
        "premium": "125,000",
        "rate": "1.73%",
        "accum": "332,471",
        "deathBenefit": "1,627,646"
      }
    ],
    "illustratedLedger": [
      {
        "year": 1,
        "premium": "125,000",
        "rate": "6.00%",
        "accum": "109,205",
        "deathBenefit": "1,404,380"
      },
      {
        "year": 2,
        "premium": "125,000",
        "rate": "6.00%",
        "accum": "225,272",
        "deathBenefit": "1,520,447"
      },
      {
        "year": 3,
        "premium": "125,000",
        "rate": "6.00%",
        "accum": "348,595",
        "deathBenefit": "1,643,770"
      }
    ],
    "actualTotals": {
      "premium": "375,000",
      "rate": "4.87%"
    },
    "illustratedTotals": {
      "premium": "375,000",
      "rate": "6.00%"
    },
    "finalAnalysis": "This indexed universal life policy was issued in December 2023 at age 58. Three annual premiums of $125,000 total $375,000 through the latest supplied statement, ending December 5, 2026, matching the original illustration's funding through policy year three. The first two years' values and crediting rates come from the prior policy review, and the latest year comes from the annual statement. Accumulation value is $332,471.40 and the death benefit is $1,627,646.40. For the latest year, the statement reports a 1.73% weighted interest rate, $5,661.12 in interest credits, and a separate $2,987.30 Classic bonus. Charges were $10,000 for premiums, $6,030.12 for insurance, $701.16 for riders, and $7,971 for expenses. Including the premium and both credit amounts, these charges reconcile the statement's $223,525.26 beginning balance to its $332,471.40 ending balance. The prior review reports that beginning balance as a rounded $223,525 in the 2025 history. The recorded annual crediting rates are 9.54%, 3.33%, and 1.73%, an arithmetic average of 4.87% before policy charges. The separate 2026 bonus is included in accumulation value and is not added to the reported 1.73% rate or this average. This average is not a compounded return or policy IRR. The original September 2023 illustration assumed 6.00% and projected $348,595 in accumulation value at the end of year three. Actual accumulation is $16,123.60, or approximately 4.63%, below that projection with the same cumulative premium. The increasing death benefit combines $1,295,175 of specified coverage with accumulation value; the displayed benefit already includes that value. Both ledgers compare the same three completed policy years using accumulation value before loans. This is an early policy history with results below the original projection; future performance is not guaranteed."
  },

];

const getCookie = (name: string) => {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  if (match) return match[2];
  return undefined;
};

const getFbc = () => {
  let fbc = getCookie('_fbc');
  if (!fbc) {
    const urlParams = new URLSearchParams(window.location.search);
    const fbclid = urlParams.get('fbclid');
    if (fbclid) {
      fbc = `fb.1.${Date.now()}.${fbclid}`;
    }
  }
  return fbc;
};

const ScrollVideoPlayer = ({ src, alt }: { src: string; alt: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.2 }
    );

    observer.observe(video);
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <video
      ref={videoRef}
      className="w-full h-auto block"
      muted
      playsInline
      loop
      preload="metadata"
      aria-label={alt}
    >
      <source src={src} type="video/mp4" />
      Your browser does not support the video tag.
    </video>
  );
};

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const [googleUser, setGoogleUser] = useState<any>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [syncedCard7Data, setSyncedCard7Data] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const storiesWithSync = useMemo(() => {
    if (!syncedCard7Data) return STORIES;
    return STORIES.map(story => {
      if (story.id === 7) {
        return {
          ...story,
          ...syncedCard7Data
        };
      }
      return story;
    });
  }, [syncedCard7Data]);

  const categories = ["All", "Growth", "Stability", "Safety", "Underperform"];

  const filteredStories = storiesWithSync.filter(story => 
    (activeCategory === "All" || story.category === activeCategory) &&
    story.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const [activeNav, setActiveNav] = useState("Home");
  const [selectedStoryId, setSelectedStoryId] = useState<number | null>(null);
  const [selectedEducationId, setSelectedEducationId] = useState<number | null>(null);

  const [pixelId, setPixelId] = useState<string | null>(null);

  // Safe client-side Meta Pixel initialisation
  useEffect(() => {
    const initClientPixel = async () => {
      try {
        const response = await fetch('/api/pixel-id');
        if (response.ok) {
          const data = await response.json();
          if (data.pixelId) {
            setPixelId(data.pixelId);
            
            // Standard Meta Pixel insertion snippet
            (function (f: any, b: any, e: string, v: string, n?: any,_t?: any, _s?: any) {
              if (f.fbq) return;
              n = f.fbq = function () {
                n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
              };
              if (!f._fbq) f._fbq = n;
              n.push = n;
              n.loaded = !0;
              n.version = '2.0';
              n.queue = [];
              const t = b.createElement(e);
              t.async = !0;
              t.src = v;
              const s = b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t, s);
            })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

            (window as any).fbq('init', data.pixelId);
            console.log(`[Meta Pixel] Dynamic Pixel initialized: ${data.pixelId}`);
          }
        }
      } catch (err) {
        console.warn('Failed to dynamically check or load Meta Pixel SDK:', err);
      }
    };
    initClientPixel();
  }, []);

  const isPopStateRef = useRef(false);

  // URL Deep Linking & PopState logic
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const navParam = params.get('nav');
    const storyParam = params.get('story');
    const educationParam = params.get('education');

    if (navParam) setActiveNav(navParam);
    if (storyParam) setSelectedStoryId(parseInt(storyParam));
    if (educationParam) setSelectedEducationId(parseInt(educationParam));

    // Listen to browser back/forward buttons
    const handlePopState = () => {
      isPopStateRef.current = true;
      const currentParams = new URLSearchParams(window.location.search);
      const currentNav = currentParams.get('nav') || "Home";
      const currentStory = currentParams.get('story');
      const currentEducation = currentParams.get('education');

      setActiveNav(currentNav);
      setSelectedStoryId(currentStory ? parseInt(currentStory) : null);
      setSelectedEducationId(currentEducation ? parseInt(currentEducation) : null);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Update URL history when navigation state changes
  useEffect(() => {
    const params = new URLSearchParams();
    if (activeNav !== "Home") params.set('nav', activeNav);
    if (selectedStoryId !== null) params.set('story', selectedStoryId.toString());
    if (selectedEducationId !== null) params.set('education', selectedEducationId.toString());
    
    const searchString = params.toString();
    const newUrl = `${window.location.pathname}${searchString ? '?' + searchString : ''}`;
    
    const currentSearch = window.location.search;
    const isSameUrl = currentSearch === (searchString ? '?' + searchString : '');

    if (isPopStateRef.current) {
      isPopStateRef.current = false;
    } else if (!isSameUrl) {
      window.history.pushState({}, '', newUrl);
    }
  }, [activeNav, selectedStoryId, selectedEducationId]);

  const lastTrackedEventRef = useRef<Map<string, number>>(new Map());

  const trackMetaEvent = async (eventName: string, params: any = {}) => {
    try {
      // Deduplicate and throttle high-frequency events within 1.5 seconds
      const eventKey = `${eventName}:${params.contentName || ''}:${params.contentCategory || ''}`;
      const now = Date.now();
      const lastTime = lastTrackedEventRef.current.get(eventKey) || 0;
      if (now - lastTime < 1500) {
        return; // Throttled duplicate event
      }
      lastTrackedEventRef.current.set(eventKey, now);

      const eventId = 'evt_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now();

      // Send to GTM (Google Tag Manager) DataLayer if GTM is injected
      if (typeof window !== "undefined") {
        (window as any).dataLayer = (window as any).dataLayer || [];
        (window as any).dataLayer.push({
          event: eventName,
          ...params,
          eventId
        });
      }

      // Send to the browser Meta Pixel (if loaded)
      if ((window as any).fbq) {
        try {
          const browserParams: any = {};
          if (params.contentName) browserParams.content_name = params.contentName;
          if (params.contentCategory) browserParams.content_category = params.contentCategory;
          
          if (['PageView', 'ViewContent', 'Search', 'AddToCart', 'InitiateCheckout', 'Purchase', 'Lead', 'Contact'].includes(eventName)) {
            (window as any).fbq('track', eventName, browserParams, { eventID: eventId });
          } else {
            (window as any).fbq('trackCustom', eventName, browserParams, { eventID: eventId });
          }
        } catch (fbErr) {
          console.warn('[Meta Pixel Browser tracking failed]', fbErr);
        }
      }

      const bodyPayload: any = {
        eventName,
        url: window.location.href,
        clientUserAgent: navigator.userAgent,
        eventId,
        fbc: getFbc(),
        fbp: getCookie('_fbp'),
        ...params
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      try {
        await fetch('/api/lead', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (error) {
      console.warn('Meta tracking non-critical error:', error);
    }
  };

  useEffect(() => {
    trackMetaEvent('PageView');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNav, selectedStoryId, selectedEducationId]);

  useEffect(() => {
    if (selectedStoryId !== null) {
      const story = storiesWithSync.find(s => s.id === selectedStoryId);
      if (story) {
        trackMetaEvent('ViewContent', {
          contentName: story.title,
          contentCategory: 'Case Study'
        });
      }
    }
  }, [selectedStoryId]);

  useEffect(() => {
    if (selectedEducationId !== null) {
      const article = EDUCATION_CONTENT.find(a => a.id === selectedEducationId);
      if (article) {
        trackMetaEvent('ViewContent', {
          contentName: article.title,
          contentCategory: article.category
        });
      }
    }
  }, [selectedEducationId]);

  const navItems = [
    { label: "Home" },
    { label: "Stories" },
    { label: "Education" },
    { label: "Calculator" },
    { label: "Contact" }
  ];

  const HowItWorksPage = () => {
    useEffect(() => {
      window.scrollTo(0, 0);
    }, []);

    return (
      <div className="bg-[#F9F9F9] dark:bg-slate-900 min-h-screen pt-24 pb-32">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-20">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-5xl md:text-6xl font-bold mb-6 text-slate-900 dark:text-white"
            >
              How it <span className="text-primary">Works</span>
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-xl text-slate-600 dark:text-slate-400 max-w-3xl mx-auto leading-relaxed"
            >
              A transparent, four-step process to ensure your Indexed Universal Life policy is designed for maximum performance and tracked for long-term success.
            </motion.p>
          </div>

          <div className="space-y-24">
            {/* Step 1 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex flex-col md:flex-row gap-12 items-center"
            >
              <div className="flex-1">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 text-primary font-bold text-xl mb-6">1</div>
                <h2 className="text-3xl font-bold mb-4 text-slate-900 dark:text-white">Precision Case Design</h2>
                <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                  We begin with a meticulous case design process. For an IUL to perform optimally, it must be structured with precision. We adhere to strict IRS tax guidelines to ensure the policy is issued with the absolute lowest allowable cost. Our specialized designers structure the policy to minimize the death benefit while maximizing the cash value potential. While there are countless ways to structure a policy, we focus on the single most efficient design to meet our rigorous specifications.
                </p>
              </div>
              <div className="flex-1 w-full">
                <div className="bg-white dark:bg-slate-800 rounded-[2rem] p-8 shadow-xl border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center gap-8 aspect-square md:aspect-auto md:h-80">
                  <div className="flex items-center gap-8 w-full max-w-xs">
                    <div className="flex-1 flex flex-col items-center text-center">
                      <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4 text-red-500">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white">Minimum</span>
                      <span className="text-sm text-slate-500">Death Benefit</span>
                    </div>
                    <div className="flex-1 flex flex-col items-center text-center">
                      <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4 text-green-500">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white">Maximum</span>
                      <span className="text-sm text-slate-500">Cash Value</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Step 2 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex flex-col md:flex-row-reverse gap-12 items-center"
            >
              <div className="flex-1">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 text-primary font-bold text-xl mb-6">2</div>
                <h2 className="text-3xl font-bold mb-4 text-slate-900 dark:text-white">Product Selection & Illustration</h2>
                <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                  Next, we research and select the optimal products. While dozens of IUL products exist, only a select few meet our stringent qualifications. We run detailed carrier illustrations, finalize the policy design, and put it in force. The "Final Issued Illustration" is saved as our definitive baseline plan. Moving forward, this illustration serves as the benchmark against which we measure all actual policy performance.
                </p>
              </div>
              <div className="flex-1 w-full">
                <div className="relative rounded-[2rem] overflow-hidden shadow-xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 aspect-[3/4] bg-slate-50">
                      <img src="/picture/Illustration 2.jpg" alt="Illustration Cover" className="w-full h-full object-cover object-top" />
                    </div>
                    <div className="grid grid-rows-2 gap-4">
                      <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 bg-slate-50">
                        <img src="/picture/illustration 3.jpg" alt="Illustration Guide" className="w-full h-full object-cover object-top" />
                      </div>
                      <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 bg-slate-50">
                        <img src="/picture/Illustration 1.jpg" alt="Illustration Ledger" className="w-full h-full object-cover object-top" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Step 3 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex flex-col md:flex-row gap-12 items-center"
            >
              <div className="flex-1">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 text-primary font-bold text-xl mb-6">3</div>
                <h2 className="text-3xl font-bold mb-4 text-slate-900 dark:text-white">Annual Performance Tracking</h2>
                <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                  Every year, we rigorously track the policy's performance. We monitor premium payments, index credits, and insurance cost deductions. We securely download and archive the official end-of-year statements. By extracting the exact values from these statements and comparing them directly to the Final Illustration, we can definitively determine whether the policy is behind, on track, or ahead of the original plan.
                </p>
              </div>
              <div className="flex-1 w-full">
                <div className="rounded-[2rem] overflow-hidden shadow-xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 bg-slate-50 aspect-[3/4]">
                      <img src="/picture/Statement 1.jpg" alt="Annual Statement" className="w-full h-full object-cover object-top" />
                    </div>
                    <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 bg-slate-50 aspect-[3/4]">
                      <img src="/picture/Statement 2.jpg" alt="Statement Details" className="w-full h-full object-cover object-top" />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Step 4 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex flex-col md:flex-row-reverse gap-12 items-center"
            >
              <div className="flex-1">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 text-primary font-bold text-xl mb-6">4</div>
                <h2 className="text-3xl font-bold mb-4 text-slate-900 dark:text-white">Policy Performance Summary</h2>
                <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                  Finally, we synthesize this data into a comprehensive Policy Performance Summary. Using the baseline Final Illustration and the actual year-by-year statement values, we create a clear, side-by-side comparison. This transparent report allows you to see exactly how your in-force IUL policy has performed each year relative to the original expectations, providing complete clarity and peace of mind.
                </p>
              </div>
              <div className="flex-1 w-full">
                <div className="rounded-[2rem] overflow-hidden shadow-xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 bg-slate-50">
                      <img src="/picture/Report 1.jpg" alt="Performance Summary" className="w-full h-auto object-cover" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 bg-slate-50">
                        <img src="/picture/Report 2.jpg" alt="Comparison Table" className="w-full h-full object-cover" />
                      </div>
                      <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 bg-slate-50">
                        <img src="/picture/Report 3.jpg" alt="Performance Graph" className="w-full h-full object-cover" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* CTA Section */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-32 text-center bg-white dark:bg-slate-800 rounded-[3rem] p-12 md:p-20 shadow-xl border border-slate-100 dark:border-slate-700"
          >
            <h2 className="text-3xl md:text-5xl font-bold mb-6 text-slate-900 dark:text-white">Ready to see the results?</h2>
            <p className="text-xl text-slate-600 dark:text-slate-400 mb-10 max-w-2xl mx-auto">
              Now that you understand our process, explore our library of real-life success stories to see these principles in action.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button 
                onClick={() => setActiveNav("Stories")}
                className="stitch-button bg-primary text-white"
              >
                Explore Success Stories
              </button>
              <button 
                onClick={() => setActiveNav("Education")}
                className="stitch-button bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600"
              >
                Learn More in Education
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  };

  interface ArticleAudioPlayerProps {
    audioUrl?: string;
    title: string;
    duration?: string;
  }

  const ArticleAudioPlayer: React.FC<ArticleAudioPlayerProps> = ({ audioUrl, title, duration }) => {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [audioDuration, setAudioDuration] = useState(0);
    const [playbackRate, setPlaybackRate] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [hasError, setHasError] = useState(false);

    const primaryAudioPath = audioUrl || '/audio/article.mp3';

    useEffect(() => {
      const audio = audioRef.current;
      if (!audio) return;

      const updateTime = () => setCurrentTime(audio.currentTime);
      const updateDuration = () => {
        if (!isNaN(audio.duration) && isFinite(audio.duration)) {
          setAudioDuration(audio.duration);
          setHasError(false);
        }
      };
      const handleEnded = () => setIsPlaying(false);
      const handleError = () => {
        setHasError(true);
        setIsPlaying(false);
      };

      audio.addEventListener('timeupdate', updateTime);
      audio.addEventListener('loadedmetadata', updateDuration);
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);

      return () => {
        audio.removeEventListener('timeupdate', updateTime);
        audio.removeEventListener('loadedmetadata', updateDuration);
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
      };
    }, [primaryAudioPath]);

    const togglePlay = () => {
      if (!audioRef.current) return;
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play().then(() => {
          setIsPlaying(true);
          setHasError(false);
        }).catch((err) => {
          console.warn("Audio play error:", err);
          setHasError(true);
        });
      }
    };

    const skipTime = (seconds: number) => {
      if (!audioRef.current) return;
      const newTime = Math.max(0, Math.min(audioRef.current.currentTime + seconds, audioDuration || 999999));
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newTime = parseFloat(e.target.value);
      setCurrentTime(newTime);
      if (audioRef.current) {
        audioRef.current.currentTime = newTime;
      }
    };

    const changePlaybackRate = () => {
      const rates = [1, 1.25, 1.5, 2];
      const nextIndex = (rates.indexOf(playbackRate) + 1) % rates.length;
      const newRate = rates[nextIndex];
      setPlaybackRate(newRate);
      if (audioRef.current) {
        audioRef.current.playbackRate = newRate;
      }
    };

    const toggleMute = () => {
      if (audioRef.current) {
        audioRef.current.muted = !isMuted;
        setIsMuted(!isMuted);
      }
    };

    const formatTime = (secs: number) => {
      if (isNaN(secs) || !isFinite(secs) || secs < 0) return '0:00';
      const minutes = Math.floor(secs / 60);
      const seconds = Math.floor(secs % 60);
      return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    };

    const progressPct = audioDuration > 0 ? Math.min(100, (currentTime / audioDuration) * 100) : 0;

    return (
      <div className="w-full max-w-[680px] text-left">
        <audio ref={audioRef} src={primaryAudioPath} preload="metadata" />

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg">
          {/* Play / Pause */}
          <button
            type="button"
            onClick={togglePlay}
            className="w-8 h-8 rounded bg-[#4A6F3C] hover:bg-[#3d5d31] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            title={isPlaying ? "Pause audio" : "Play audio narration"}
            aria-label={isPlaying ? "Pause audio" : "Play audio"}
          >
            {isPlaying ? <Pause size={14} className="fill-current" /> : <Play size={14} className="fill-current ml-0.5" />}
          </button>

          {/* Rewind / Forward */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => skipTime(-10)}
              title="Rewind 10 seconds"
              className="px-1.5 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors cursor-pointer tabular-nums"
            >
              -10s
            </button>
            <button
              type="button"
              onClick={() => skipTime(10)}
              title="Forward 10 seconds"
              className="px-1.5 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors cursor-pointer tabular-nums"
            >
              +10s
            </button>
          </div>

          {/* Listen Label */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            <Headphones size={14} className="text-[#4A6F3C] dark:text-primary" />
            <span>Listen</span>
          </div>

          {/* Scrubber + Time */}
          <div className="flex-1 flex items-center gap-2.5 min-w-[140px]">
            <input
              type="range"
              min={0}
              max={audioDuration || 100}
              value={currentTime}
              onChange={handleSeek}
              aria-label={`Seek ${title}`}
              style={{
                background: `linear-gradient(to right, #4A6F3C ${progressPct}%, #dbe2ea ${progressPct}%)`
              }}
              className="w-full h-1 rounded-sm appearance-none cursor-pointer accent-[#4A6F3C]"
            />
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
              {formatTime(currentTime)} / {audioDuration > 0 ? formatTime(audioDuration) : (duration || '0:00')}
            </span>
          </div>

          {/* Speed & Mute */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={changePlaybackRate}
              className="px-2 py-1 text-[11px] font-bold tabular-nums bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
              title="Change playback speed"
            >
              {playbackRate}x
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors cursor-pointer"
              title={isMuted ? "Unmute" : "Mute"}
              aria-label={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
        </div>

        {hasError && (
          <div className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 px-3 py-2 rounded-md mt-2">
            Audio file unavailable for <code className="font-mono">{primaryAudioPath}</code>.
          </div>
        )}
      </div>
    );
  };

  const EducationPage = () => {
    const selectedItem = EDUCATION_CONTENT.find(item => item.id === selectedEducationId);
    const [readingProgress, setReadingProgress] = useState(0);
    const [activeSectionId, setActiveSectionId] = useState<string>('article-intro');

    const parsedArticle = useMemo(() => {
      if (!selectedItem) return null;

      type Block =
        | { type: 'heading'; id: string; eyebrow?: string; title: string; subtitle?: string }
        | { type: 'paragraph'; text: string; isLead?: boolean }
        | { type: 'ul'; items: string[] }
        | { type: 'ol'; items: string[] }
        | { type: 'chart'; chartType: string }
        | { type: 'image'; url: string; caption: string; size?: string; figNum: number };

      const rawLines = selectedItem.content.split('\n');
      const blocks: Block[] = [];
      const toc: { id: string; label: string }[] = [{ id: 'article-intro', label: 'Overview' }];

      let skippedLeadingH2 = false;
      let headingIdx = 0;
      let figCounter = 0;
      let hasRenderedLead = false;

      const parseHeadingEyebrow = (rawTitle: string): { eyebrow?: string; title: string; tocLabel: string } => {
        const clean = rawTitle.trim();
        const prefixMatch = clean.match(/^(Stage\s+\d+|Risk\s+#?\d+|Part\s+\d+|Phase\s+\d+|Scenario\s+[A-Z]|\d+)\s*[:.]\s*(.+)$/i);
        if (prefixMatch) {
          const prefix = prefixMatch[1].trim();
          const rest = prefixMatch[2].trim();
          const isPlainNum = /^\d+$/.test(prefix);
          return {
            eyebrow: isPlainNum ? `Section 0${prefix}`.replace('010', '10') : prefix.toUpperCase(),
            title: rest,
            tocLabel: isPlainNum ? `${prefix}. ${rest.replace(/\s*\([^)]*\)\s*$/, '')}` : `${prefix}: ${rest.replace(/\s*\([^)]*\)\s*$/, '')}`
          };
        }
        return {
          title: clean,
          tocLabel: clean.replace(/\s*\([^)]*\)\s*$/, '')
        };
      };

      for (let i = 0; i < rawLines.length; i++) {
        const line = rawLines[i].trim();
        if (!line) continue;

        if (line.startsWith('## ')) {
          if (!skippedLeadingH2 && blocks.length === 0) {
            skippedLeadingH2 = true;
            continue;
          }
          headingIdx += 1;
          const id = `section-${headingIdx}`;
          const parsed = parseHeadingEyebrow(line.slice(3));
          toc.push({ id, label: parsed.tocLabel });
          blocks.push({ type: 'heading', id, eyebrow: parsed.eyebrow, title: parsed.title });
          continue;
        }

        if (line.startsWith('### ')) {
          headingIdx += 1;
          const id = `section-${headingIdx}`;
          const parsed = parseHeadingEyebrow(line.slice(4));
          let subtitle: string | undefined;
          // Look ahead for a parenthetical subtitle line right beneath a ### heading
          const nextLine = rawLines[i + 1]?.trim();
          if (nextLine && nextLine.startsWith('(') && nextLine.endsWith(')') && nextLine.length < 110) {
            subtitle = nextLine.slice(1, -1);
            i += 1;
          }
          toc.push({ id, label: parsed.tocLabel });
          blocks.push({ type: 'heading', id, eyebrow: parsed.eyebrow, title: parsed.title, subtitle });
          continue;
        }

        if (line.startsWith('[chart:')) {
          const chartType = line.match(/\[chart:(.*)\]/)?.[1]?.trim();
          if (chartType) {
            blocks.push({ type: 'chart', chartType });
          }
          continue;
        }

        if (line.startsWith('![image]')) {
          const match = line.match(/\!\[image\]\((.*?)\|(.*?)(?:\|(.*?))?\)/);
          if (match) {
            figCounter += 1;
            blocks.push({
              type: 'image',
              url: match[1].trim(),
              caption: match[2].trim(),
              size: match[3]?.trim(),
              figNum: figCounter
            });
          }
          continue;
        }

        if (line.startsWith('- ') || /^\*\s+/.test(line)) {
          const itemText = line.startsWith('- ') ? line.slice(2).trim() : line.replace(/^\*\s+/, '').trim();
          const last = blocks[blocks.length - 1];
          if (last && last.type === 'ul') {
            last.items.push(itemText);
          } else {
            blocks.push({ type: 'ul', items: [itemText] });
          }
          continue;
        }

        if (/^\d+\.\s+/.test(line)) {
          const itemText = line.replace(/^\d+\.\s+/, '').trim();
          const last = blocks[blocks.length - 1];
          if (last && last.type === 'ol') {
            last.items.push(itemText);
          } else {
            blocks.push({ type: 'ol', items: [itemText] });
          }
          continue;
        }

        const isLead = !hasRenderedLead && blocks.every(b => b.type !== 'heading');
        if (isLead) hasRenderedLead = true;
        blocks.push({ type: 'paragraph', text: line, isLead });
      }

      return { blocks, toc };
    }, [selectedItem]);

    useEffect(() => {
      window.scrollTo(0, 0);
      setReadingProgress(0);
      setActiveSectionId('article-intro');
    }, [selectedEducationId]);

    useEffect(() => {
      if (!selectedItem || !parsedArticle) return;

      const handleScroll = () => {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
        setReadingProgress(pct);

        let current = parsedArticle.toc[0]?.id || 'article-intro';
        for (const item of parsedArticle.toc) {
          const el = document.getElementById(item.id);
          if (el && el.getBoundingClientRect().top <= 160) {
            current = item.id;
          }
        }
        setActiveSectionId(current);
      };

      window.addEventListener('scroll', handleScroll, { passive: true });
      handleScroll();
      return () => window.removeEventListener('scroll', handleScroll);
    }, [selectedItem, parsedArticle]);

    if (selectedItem && parsedArticle) {
      const renderContentWithLinks = (text: string): React.ReactNode => {
        const combinedRegex = /\[(.*?)\]\((.*?)\)|\*\*(.*?)\*\*|\*([^*]+?)\*/g;
        const parts: React.ReactNode[] = [];
        let lastIndex = 0;
        let match;

        while ((match = combinedRegex.exec(text)) !== null) {
          if (match.index > lastIndex) {
            parts.push(text.substring(lastIndex, match.index));
          }

          if (match[3] !== undefined) {
            // Bold match
            parts.push(
              <strong key={match.index} className="font-semibold text-slate-900 dark:text-white">
                {match[3]}
              </strong>
            );
          } else if (match[4] !== undefined) {
            // Italic match (recursively parse links/bold inside italics)
            parts.push(
              <em key={match.index} className="italic text-slate-700 dark:text-slate-300">
                {renderContentWithLinks(match[4])}
              </em>
            );
          } else {
            // Link match
            const linkText = match[1];
            const linkUrl = match[2];

            if (linkUrl.startsWith('nav:')) {
              const navName = linkUrl.replace('nav:', '');
              parts.push(
                <button
                  key={match.index}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveNav(navName);
                    setSelectedEducationId(null);
                    setSelectedStoryId(null);
                    window.scrollTo(0, 0);
                  }}
                  className="text-[#4A6F3C] dark:text-primary hover:underline font-semibold transition-colors cursor-pointer inline"
                >
                  {linkText}
                </button>
              );
            } else if (linkUrl === '/calculator' || linkUrl === '#calculator' || linkUrl === '/#calculator') {
              parts.push(
                <button
                  key={match.index}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveNav("Calculator");
                    setSelectedEducationId(null);
                    setSelectedStoryId(null);
                    window.scrollTo(0, 0);
                  }}
                  className="text-[#4A6F3C] dark:text-primary hover:underline font-semibold transition-colors cursor-pointer inline"
                >
                  {linkText}
                </button>
              );
            } else if (linkUrl.startsWith('article:')) {
              const articleId = parseInt(linkUrl.replace('article:', ''), 10);
              parts.push(
                <button
                  key={match.index}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEducationId(articleId);
                    window.scrollTo(0, 0);
                  }}
                  className="text-[#4A6F3C] dark:text-primary hover:underline font-semibold transition-colors cursor-pointer inline"
                >
                  {linkText}
                </button>
              );
            } else {
              parts.push(
                <a
                  key={match.index}
                  href={linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#4A6F3C] dark:text-primary hover:underline font-semibold transition-colors"
                >
                  {linkText}
                </a>
              );
            }
          }

          lastIndex = combinedRegex.lastIndex;
        }

        if (lastIndex < text.length) {
          parts.push(text.substring(lastIndex));
        }

        return parts.length > 0 ? parts : text;
      };

      const currentArticleIdx = EDUCATION_CONTENT.findIndex(item => item.id === selectedItem.id);
      const prevArticle = currentArticleIdx > 0 ? EDUCATION_CONTENT[currentArticleIdx - 1] : null;
      const nextArticle = currentArticleIdx >= 0 && currentArticleIdx < EDUCATION_CONTENT.length - 1 ? EDUCATION_CONTENT[currentArticleIdx + 1] : null;

      const embedVideoUrl = selectedItem.videoUrl
        ? selectedItem.videoUrl.startsWith('https://youtu.be/')
          ? `https://www.youtube.com/embed/${selectedItem.videoUrl.split('youtu.be/')[1]?.split('?')[0]}`
          : selectedItem.videoUrl.includes('watch?v=')
          ? `https://www.youtube.com/embed/${selectedItem.videoUrl.split('watch?v=')[1]?.split('&')[0]}`
          : selectedItem.videoUrl
        : null;

      const scrollToTocSection = (id: string) => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };

      return (
        <div className="min-h-screen bg-white dark:bg-slate-950">
          {/* Thin Reading Progress Bar pinned right below sticky site header */}
          <div className="fixed top-20 left-0 right-0 z-40 h-[2px] bg-transparent pointer-events-none">
            <div
              className="h-full bg-primary transition-[width] duration-75 ease-linear"
              style={{ width: `${readingProgress}%` }}
            />
          </div>

          {/* Option 3: Compact Light Masthead Band */}
          <section className="bg-[#F8F9FA] dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 py-7 md:py-8">
            <div className="max-w-[1120px] mx-auto px-6">
              {/* Top Breadcrumb & Share Row */}
              <div className="flex items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-2 text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => setSelectedEducationId(null)}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowRight size={14} className="rotate-180" />
                    <span>Education</span>
                  </button>
                  <span className="text-slate-300 dark:text-slate-600">/</span>
                  <span className="px-2 py-0.5 rounded bg-[#EEF5E9] dark:bg-primary/15 text-[#4A6F3C] dark:text-primary border border-[#D5E6C8] dark:border-primary/30 text-[11px] font-bold uppercase tracking-wider">
                    {selectedItem.category}
                  </span>
                </div>

                <CopyLinkButton
                  nav="Education"
                  educationId={selectedItem.id}
                  className="!rounded !px-3 !py-1.5 !bg-white dark:!bg-slate-900 !border-slate-200 dark:!border-slate-700 !text-slate-700 dark:!text-slate-300 hover:!border-slate-300 hover:!text-slate-900 !shadow-none"
                />
              </div>

              {/* Split Masthead Grid: Headline/Meta/Audio on left, In This Article on right */}
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.85fr)] gap-6 lg:gap-10 items-end">
                <div className="min-w-0">
                  <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white leading-[1.16] tracking-tight mb-3">
                    {selectedItem.title}
                  </h1>
                  <p className="text-base sm:text-[17px] text-slate-500 dark:text-slate-400 leading-relaxed max-w-[62ch] mb-4">
                    {selectedItem.description}
                  </p>

                  {/* Compact Author & Reading Metadata */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-slate-500 dark:text-slate-400 mb-5">
                    <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                      <span className="w-6 h-6 rounded bg-slate-800 dark:bg-slate-700 text-white text-[11px] font-bold tracking-wide inline-flex items-center justify-center">
                        KN
                      </span>
                      Kevin Nuber
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} className="text-slate-400" />
                      {selectedItem.duration}
                    </span>
                    {currentArticleIdx >= 0 && (
                      <>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span>Article {currentArticleIdx + 1} of {EDUCATION_CONTENT.length}</span>
                      </>
                    )}
                  </div>

                  {/* Slim Single-Row Audio Player */}
                  {selectedItem.type === 'article' && selectedItem.audioUrl && (
                    <ArticleAudioPlayer
                      audioUrl={selectedItem.audioUrl}
                      title={selectedItem.title}
                      duration={selectedItem.duration}
                    />
                  )}
                </div>

                {/* Right Masthead Box: In This Article */}
                {selectedItem.keyPoints && selectedItem.keyPoints.length > 0 && (
                  <aside
                    aria-label="In this article"
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#4A6F3C] dark:text-primary mb-2.5">
                      In This Article
                    </div>
                    <ul className="space-y-2">
                      {selectedItem.keyPoints.map((point, idx) => (
                        <li key={idx} className="text-[13px] leading-snug text-slate-700 dark:text-slate-300 pl-3.5 relative">
                          <span className="absolute left-0 top-[7px] w-[5px] h-[5px] rounded-[1px] bg-primary" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </aside>
                )}
              </div>
            </div>
          </section>

          {/* Main 2-Column Reading Area: Sticky Left TOC + 68ch Reading Column */}
          <div className="max-w-[1120px] mx-auto px-6 py-10 md:py-12">
            <div className="grid grid-cols-1 lg:grid-cols-[224px_minmax(0,680px)] lg:gap-16 items-start">
              {/* Sticky Left TOC Rail */}
              <aside className="hidden lg:block sticky top-28" aria-label="On this page">
                <div className="text-[11px] font-bold uppercase tracking-[0.09em] text-slate-400 mb-3">
                  On this page
                </div>
                <ul className="border-l border-slate-200 dark:border-slate-800 space-y-0.5 mb-7">
                  {parsedArticle.toc.map((heading) => {
                    const isActive = activeSectionId === heading.id;
                    return (
                      <li key={heading.id}>
                        <button
                          type="button"
                          onClick={() => scrollToTocSection(heading.id)}
                          className={`block w-full text-left pl-3.5 py-1.5 -ml-[1px] border-l-2 text-[13px] leading-snug transition-colors cursor-pointer ${
                            isActive
                              ? 'border-primary text-slate-900 dark:text-white font-semibold'
                              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {heading.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="bg-[#F8F9FA] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                  <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-[#4A6F3C] dark:text-primary mb-1.5">
                    Real Policy Data
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 mb-2.5">
                    Compare these concepts against {storiesWithSync.length} actual in-force IUL policies tracked year by year.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNav("Stories");
                      setSelectedEducationId(null);
                      setSelectedStoryId(null);
                      window.scrollTo(0, 0);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A6F3C] dark:text-primary hover:underline cursor-pointer"
                  >
                    <span>View Case Studies</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </aside>

              {/* Focused Reading Column (~68ch) */}
              <article className="min-w-0">
                <div id="article-intro" className="scroll-mt-28">
                  {/* Embedded Video (e.g. Article 15) cleanly framed at top of reading column */}
                  {embedVideoUrl && (
                    <div className="mb-9 aspect-video w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                      <iframe
                        className="w-full h-full"
                        src={embedVideoUrl}
                        title={selectedItem.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    </div>
                  )}
                </div>

                {/* Rendered Article Content */}
                <div>
                  {parsedArticle.blocks.map((block, idx) => {
                    if (block.type === 'heading') {
                      return (
                        <div
                          key={block.id}
                          id={block.id}
                          className="mt-11 mb-4 pt-7 border-t border-slate-200 dark:border-slate-800 scroll-mt-28 clear-both"
                        >
                          {block.eyebrow && (
                            <div className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#4A6F3C] dark:text-primary mb-1.5">
                              {block.eyebrow}
                            </div>
                          )}
                          <h2 className="text-2xl font-bold text-slate-900 dark:text-white leading-snug tracking-tight">
                            {renderContentWithLinks(block.title)}
                          </h2>
                          {block.subtitle && (
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
                              {renderContentWithLinks(block.subtitle)}
                            </p>
                          )}
                        </div>
                      );
                    }

                    if (block.type === 'chart') {
                      return (
                        <div key={idx} className="clear-both">
                          <ArticleChart type={block.chartType} />
                        </div>
                      );
                    }

                    if (block.type === 'image') {
                      const isSmall = block.size === 'small';
                      const isFloatRight = block.size === 'float-right';
                      const isVideo = block.url.endsWith('.mp4');
                      return (
                        <figure
                          key={idx}
                          className={`my-9 ${isSmall ? 'max-w-md' : ''} ${
                            isFloatRight ? 'md:float-right md:w-[46%] md:max-w-sm md:ml-7 md:mt-1 md:mb-4' : ''
                          }`}
                        >
                          <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-900">
                            {isVideo ? (
                              <ScrollVideoPlayer src={block.url} alt={block.caption} />
                            ) : (
                              <img
                                src={block.url}
                                alt={block.caption}
                                className="w-full h-auto block"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  const target = e.currentTarget;
                                  if (!target.dataset.triedEncoded && block.url.includes(' ')) {
                                    target.dataset.triedEncoded = 'true';
                                    target.src = encodeURI(block.url);
                                  } else if (!target.dataset.triedTypo && block.url.includes('Scenario B')) {
                                    target.dataset.triedTypo = 'true';
                                    target.src = block.url.replace('Scenario B', 'Secnario B');
                                  }
                                }}
                              />
                            )}
                          </div>
                          <figcaption className="mt-2.5 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400 flex items-baseline gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-slate-200 shrink-0">
                              Fig. {block.figNum}
                            </span>
                            <span>{block.caption}</span>
                          </figcaption>
                        </figure>
                      );
                    }

                    if (block.type === 'ul') {
                      return (
                        <ul key={idx} className="my-6 space-y-3 pl-0 list-none">
                          {block.items.map((itemText, liIdx) => (
                            <li
                              key={liIdx}
                              className="text-[16.5px] leading-[1.72] text-slate-700 dark:text-slate-300 pl-5 relative"
                            >
                              <span className="absolute left-0 top-[11px] w-1.5 h-1.5 rounded-[1px] bg-primary" />
                              {renderContentWithLinks(itemText)}
                            </li>
                          ))}
                        </ul>
                      );
                    }

                    if (block.type === 'ol') {
                      return (
                        <ol key={idx} className="my-6 space-y-3 pl-6 list-decimal marker:font-semibold marker:text-[#4A6F3C] dark:marker:text-primary">
                          {block.items.map((itemText, liIdx) => (
                            <li
                              key={liIdx}
                              className="text-[16.5px] leading-[1.72] text-slate-700 dark:text-slate-300 pl-1"
                            >
                              {renderContentWithLinks(itemText)}
                            </li>
                          ))}
                        </ol>
                      );
                    }

                    return (
                      <p
                        key={idx}
                        className={
                          block.isLead
                            ? 'text-[18px] leading-[1.72] text-slate-900 dark:text-slate-100 mb-6'
                            : 'text-[17px] leading-[1.78] text-slate-700 dark:text-slate-300 mb-6'
                        }
                      >
                        {renderContentWithLinks(block.text)}
                      </p>
                    );
                  })}
                </div>

                {/* Clean Editorial Article Footer */}
                <div className="mt-14 pt-8 border-t border-slate-200 dark:border-slate-800 space-y-5 clear-both">
                  {/* Previous / Next Article Navigation */}
                  {(prevArticle || nextArticle) && (
                    <div className={`grid grid-cols-1 ${prevArticle && nextArticle ? 'sm:grid-cols-2' : ''} gap-3.5`}>
                      {prevArticle && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEducationId(prevArticle.id);
                            window.scrollTo(0, 0);
                          }}
                          className="group text-left p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary hover:bg-[#F8F9FA] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                        >
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                            <ArrowRight size={12} className="rotate-180" />
                            <span>Previous Article</span>
                          </div>
                          <div className="font-display font-bold text-[15px] text-slate-900 dark:text-white group-hover:text-[#4A6F3C] dark:group-hover:text-primary transition-colors leading-snug">
                            {prevArticle.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            {prevArticle.category} · {prevArticle.duration}
                          </div>
                        </button>
                      )}

                      {nextArticle && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEducationId(nextArticle.id);
                            window.scrollTo(0, 0);
                          }}
                          className="group text-left p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary hover:bg-[#F8F9FA] dark:hover:bg-slate-800/70 transition-colors cursor-pointer flex items-center justify-between gap-4"
                        >
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                              Next in Education
                            </div>
                            <div className="font-display font-bold text-[15px] text-slate-900 dark:text-white group-hover:text-[#4A6F3C] dark:group-hover:text-primary transition-colors leading-snug">
                              {nextArticle.title}
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                              {nextArticle.category} · {nextArticle.duration}
                            </div>
                          </div>
                          <ArrowRight size={18} className="text-[#4A6F3C] dark:text-primary shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Philosophy-Aligned Understated Footer Callout */}
                  <div className="p-6 bg-[#F8F9FA] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                    <div className="max-w-md">
                      <h4 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
                        See the theory tested on real policies
                      </h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                        No sales pitch—compare these concepts against {storiesWithSync.length} actual in-force IUL policies tracked year by year against their original illustrations.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveNav("Stories");
                          setSelectedEducationId(null);
                          setSelectedStoryId(null);
                          window.scrollTo(0, 0);
                        }}
                        className="px-4 py-2 rounded bg-[#4A6F3C] hover:bg-[#3d5d31] text-white text-sm font-semibold transition-colors cursor-pointer"
                      >
                        Explore Case Studies
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveNav("Contact");
                          setSelectedEducationId(null);
                          setSelectedStoryId(null);
                          window.scrollTo(0, 0);
                        }}
                        className="px-4 py-2 rounded bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-sm font-semibold transition-colors cursor-pointer"
                      >
                        Share Feedback
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-white dark:bg-slate-900">
        {/* Education Hero */}
        <section className="relative pt-32 pb-24 overflow-hidden">
          <div className="absolute inset-0 z-0">
            <img 
              src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=2000" 
              alt="Office Background" 
              className="w-full h-full object-cover opacity-20 dark:opacity-10"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-white via-white/80 to-white dark:from-slate-900 dark:via-slate-900/80 dark:to-slate-900" />
          </div>

          <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-bold mb-6"
            >
              <BookOpen size={16} />
              <span>Knowledge Base</span>
            </motion.div>
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-5xl md:text-7xl font-bold mb-8 text-slate-900 dark:text-white"
            >
              Master How <span className="text-primary">Indexed Universal Life</span> Works
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-xl text-slate-600 dark:text-slate-400 max-w-3xl mx-auto leading-relaxed"
            >
              Indexed Universal Life is a simple concept made complex from over 20 years of refinement and improvement. You don't need to understand every detail to start your IUL journey, but you deserve total clarity on how it builds your financial future.
            </motion.p>
          </div>
        </section>

        {/* Content Grid */}
        <section className="pb-24">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {EDUCATION_CONTENT.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => setSelectedEducationId(item.id)}
                  className="group cursor-pointer bg-white dark:bg-slate-800 rounded-[2rem] overflow-hidden border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-xl transition-all duration-300"
                >
                  <div className="aspect-video relative overflow-hidden">
                    <img 
                      src={item.image} 
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                    <div className="absolute top-4 left-4 flex flex-col gap-2">
                      <span className="px-3 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider shadow-sm">
                        {item.category}
                      </span>
                    </div>
                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <CopyLinkButton 
                        nav="Education" 
                        educationId={item.id} 
                        iconOnly 
                        className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-none shadow-lg text-primary" 
                      />
                    </div>
                    {(item.type === 'video' || item.videoUrl) && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-16 h-16 rounded-full bg-primary/90 text-white flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                          <PlayCircle size={32} fill="currentColor" />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="p-8">
                    <div className="flex items-center gap-4 mb-4 text-slate-400 text-xs font-bold uppercase tracking-widest">
                      <div className="flex items-center gap-1.5">
                        {item.type === 'video' || item.videoUrl ? <PlayCircle size={14} /> : <FileText size={14} />}
                        <span>{item.type === 'video' ? 'video' : item.videoUrl ? 'video + article' : 'article'}</span>
                      </div>
                      <span>•</span>
                      <div className="flex items-center gap-1.5">
                        <Clock size={14} />
                        <span>{item.duration}</span>
                      </div>
                    </div>
                    <h3 className="text-xl font-bold mb-4 text-slate-900 dark:text-white group-hover:text-primary transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6 line-clamp-2">
                      {item.description}
                    </p>
                    <div className="flex items-center text-primary font-bold text-sm gap-2">
                      <span>{item.type === 'video' ? 'Watch Video' : item.videoUrl ? 'Watch & Read' : 'Read Article'}</span>
                      <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  };

  const CaseStudyPage = ({ story }: { story: SuccessStory }) => {
    useEffect(() => {
      window.scrollTo(0, 0);
    }, []);

    const [isSyncing, setIsSyncing] = useState(false);
    const [syncMessage, setSyncMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const handleLogin = async () => {
      try {
        setSyncMessage(null);
        const result = await googleSignIn();
        if (result) {
          setGoogleUser(result.user);
          setGoogleToken(result.accessToken);
          setSyncMessage({ type: 'success', text: "Successfully connected to Google Drive. Click 'Sync Spreadsheet' to fetch the latest values." });
        }
      } catch (err: any) {
        setSyncMessage({ type: 'error', text: `Authentication failed: ${err.message || err}` });
      }
    };

    const handleLogout = async () => {
      try {
        await logout();
        setGoogleUser(null);
        setGoogleToken(null);
        setSyncMessage(null);
      } catch (err: any) {
        console.error("Sign out failed:", err);
      }
    };

    const handleSyncSpreadsheet = async () => {
      if (!googleToken) return;
      setIsSyncing(true);
      setSyncMessage(null);
      try {
        const spreadsheetId = "1NonnSuEzBlB5oWTNj3-u7ExHzVfLy5yIITFJX17ttL8";
        const freshData = await fetchSpreadsheetValues(spreadsheetId, googleToken);
        setSyncedCard7Data(freshData);
        setSyncMessage({ type: 'success', text: "Successfully synchronized Card #7 with the tracking spreadsheet!" });
      } catch (err: any) {
        console.error("Spreadsheet sync failed:", err);
        setSyncMessage({ type: 'error', text: `Sync failed: ${err.message || err}` });
      } finally {
        setIsSyncing(false);
      }
    };

    const navItems = [
      { id: 'summary', label: 'Performance Summary' },
      { id: 'comparison', label: 'Illustration Comparison' },
      { id: 'graph', label: 'Performance Graph' },
      { id: 'conclusion', label: 'Conclusion' }
    ];

    const scrollToSection = (id: string) => {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    return (
      <div className="bg-[#F0F0F0] min-h-screen relative">
        <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row">
          {/* Sticky Sidebar */}
          <div className="hidden lg:block w-80 shrink-0 bg-[#F0F0F0] border-r border-slate-200 min-h-screen">
            <div className="sticky top-0 p-12 pt-24 space-y-4">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">Navigation</div>
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className="w-full text-left px-4 py-3 rounded-xl hover:bg-white hover:shadow-sm text-slate-600 hover:text-primary font-bold transition-all border border-transparent hover:border-slate-200"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 bg-[#F9F9F9] min-w-0 p-8 md:p-16 lg:p-24">
            <div className="flex justify-between items-center mb-12">
              <button 
                onClick={() => setSelectedStoryId(null)}
                className="flex items-center gap-2 text-slate-600 hover:text-primary font-bold transition-colors"
              >
                <X size={20} />
                Back to Showcase
              </button>
              <CopyLinkButton nav="Stories" storyId={story.id} className="bg-white border-slate-200 shadow-none dark:bg-slate-800 dark:border-slate-700" />
            </div>

            <div className="mb-16">
              <div className="flex gap-4">
                <span className="px-4 py-1 rounded-full bg-primary/10 text-primary text-sm font-bold uppercase tracking-wider">
                  {story.deathClaim ? 'Death Claim Paid' : story.category}
                </span>
                <span className="px-4 py-1 rounded-full bg-slate-200 text-slate-600 text-sm font-bold uppercase tracking-wider">
                  Year {story.policyYears}
                </span>
              </div>
            </div>



            {story.details && (
              <div id="summary" className="mb-12 scroll-mt-32">
                <h2 className="text-3xl font-bold mb-2 text-slate-900">{story.deathClaim ? 'Final Policy Performance Summary' : 'Policy Performance Summary'}</h2>
                {story.deathClaim && (
                  <p className="text-slate-600 mb-4">Final statement through {story.deathClaim.statementEndDate}. The insured died in {story.deathClaim.paidYear}, and the death claim was paid.</p>
                )}
                <div className="w-24 h-1 bg-[#363636] mb-8"></div>
              </div>
            )}

            {story.details ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {[
                  { label: "Total Premium Paid", value: story.details.totalPremium },
                  { label: story.deathClaim ? "Final Annual Crediting Rate" : "Index Rate This Year", value: story.details.indexRate },
                  { label: story.deathClaim ? "Final Year Interest Credits" : "Interest Credited This Year", value: story.details.interestCredited },
                  { label: "Accumulation Value", value: story.details.accumulationValue },
                  { label: story.deathClaim ? "Death Benefit at Last Statement" : "Death Benefit", value: story.details.deathBenefit },
                  { label: "Cost of Insurance", value: story.details.costOfInsurance },
                ].map((item, idx) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ 
                      scale: 1.03, 
                      translateY: -8,
                      boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)"
                    }}
                    transition={{ 
                      delay: idx * 0.15,
                      duration: 0.5,
                      type: "spring",
                      stiffness: 260,
                      damping: 20
                    }}
                    key={idx} 
                    className={`bg-white border border-slate-200 text-left shadow-sm rounded-[2.5rem] transition-all hover:shadow-md flex items-center group ${story.deathClaim ? 'p-6 sm:p-8 gap-4' : 'p-10 gap-8'}`}
                  >
                    <div className="w-2 h-16 bg-[#4A6F3C] rounded-full flex-shrink-0 group-hover:scale-y-110 transition-transform" />
                    <div className="min-w-0">
                      <div className={`${story.deathClaim ? 'text-2xl xl:text-3xl tabular-nums' : 'text-3xl md:text-4xl'} font-bold text-[#4A6F3C] mb-1`}>
                        {item.value}
                      </div>
                      <div className="text-lg md:text-xl text-slate-600 font-medium">
                        {item.label}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="bg-white p-12 rounded-3xl text-center border border-slate-200">
                <h2 className="text-2xl font-bold mb-4">Detailed Case Study Coming Soon</h2>
                <p className="text-slate-500">We are currently compiling the full data for this specific policy.</p>
              </div>
            )}

            {story.details && (
              <div id="comparison" className="mt-32 pt-24 border-t-2 border-slate-400 scroll-mt-32">
                <h2 className="text-3xl font-bold mb-2 text-slate-900">Actual Policy vs. Original Illustration Comparison</h2>
                <p className="text-slate-500 text-sm mb-4 italic">{story.deathClaim ? `Comparison of actual policy performance through ${story.deathClaim.statementEndDate} to the original illustration.` : 'Comparison of actual historical data from an in-force policy to the original illustration.'}</p>
                <div className="w-24 h-1 bg-[#363636] mb-12"></div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                  {/* Actual Table */}
                  {story.actualLedger && (
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 }}
                    >
                      <div className="bg-[#83AE62] text-white text-center py-4 font-bold text-xl rounded-t-2xl">
                        Actual Policy Performance
                      </div>
                      <div className="bg-white border-x border-b border-slate-200 overflow-hidden rounded-b-2xl shadow-sm">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-center">
                            <thead className="bg-slate-50 border-b border-slate-200">
                              <tr>
                                <th className="py-4 px-2 font-bold text-slate-700">Year</th>
                                <th className="py-4 px-2 font-bold text-slate-700">Premium Paid</th>
                                <th className="py-4 px-2 font-bold text-slate-700">Index Rate</th>
                                <th className="py-4 px-2 font-bold text-slate-700">Accum Value</th>
                                <th className="py-4 px-2 font-bold text-slate-700">Death Benefit</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {story.actualLedger.map((row, i) => (
                                <tr key={i} className="hover:bg-slate-50 transition-colors">
                                  <td className="py-3 px-2 text-slate-600">{row.year}</td>
                                  <td className="py-3 px-2 text-slate-900 font-medium">{row.premium}</td>
                                  <td className="py-3 px-2 text-slate-900 font-medium">{row.rate}</td>
                                  <td className="py-3 px-2 text-slate-900 font-medium">{row.accum}</td>
                                  <td className="py-3 px-2 text-slate-900 font-medium">{row.deathBenefit}</td>
                                </tr>
                              ))}
                            </tbody>
                            {story.actualTotals && (
                              <tfoot className="bg-[#FFFDE7] font-bold border-t-2 border-slate-200">
                                <tr>
                                  <td className="py-4 px-2"></td>
                                  <td className="py-4 px-2">{story.actualTotals.premium}</td>
                                  <td className="py-4 px-2">{story.actualTotals.rate}</td>
                                  <td className="py-4 px-2"></td>
                                  <td className="py-4 px-2"></td>
                                </tr>
                              </tfoot>
                            )}
                          </table>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Illustrated Table */}
                  {story.illustratedLedger && (
                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.7 }}
                    >
                      <div className="bg-[#666666] text-white text-center py-4 font-bold text-xl rounded-t-2xl">
                        Illustrated Policy Performance
                      </div>
                      <div className="bg-white border-x border-b border-slate-200 overflow-hidden rounded-b-2xl shadow-sm">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-center">
                            <thead className="bg-slate-50 border-b border-slate-200">
                              <tr>
                                <th className="py-4 px-2 font-bold text-slate-700">Year</th>
                                <th className="py-4 px-2 font-bold text-slate-700">Premium Paid</th>
                                <th className="py-4 px-2 font-bold text-slate-700">Index Rate</th>
                                <th className="py-4 px-2 font-bold text-slate-700">Accum Value</th>
                                <th className="py-4 px-2 font-bold text-slate-700">Death Benefit</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {story.illustratedLedger.map((row, i) => (
                                <tr key={i} className="hover:bg-slate-50 transition-colors">
                                  <td className="py-3 px-2 text-slate-600">{row.year}</td>
                                  <td className="py-3 px-2 text-slate-900 font-medium">{row.premium}</td>
                                  <td className="py-3 px-2 text-slate-900 font-medium">{row.rate}</td>
                                  <td className="py-3 px-2 text-slate-900 font-medium">{row.accum}</td>
                                  <td className="py-3 px-2 text-slate-900 font-medium">{row.deathBenefit}</td>
                                </tr>
                              ))}
                            </tbody>
                            {story.illustratedTotals && (
                              <tfoot className="bg-[#FFFDE7] font-bold border-t-2 border-slate-200">
                                <tr>
                                  <td className="py-4 px-2">Tot:</td>
                                  <td className="py-4 px-2">{story.illustratedTotals.premium}</td>
                                  <td className="py-4 px-2">{story.illustratedTotals.rate}</td>
                                  <td className="py-4 px-2"></td>
                                  <td className="py-4 px-2"></td>
                                </tr>
                              </tfoot>
                            )}
                          </table>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>

                {story.deathClaim && (
                  <figure className="mt-12 mx-auto max-w-[560px] text-center">
                    <img
                      src={story.deathClaim.stampSrc}
                      alt={`${story.deathClaim.amount} Death Claim Paid`}
                      width={1448}
                      height={1086}
                      loading="lazy"
                      className="block h-auto w-full"
                    />
                    <figcaption className="mt-4 text-sm text-slate-600">
                      Death claim paid in {story.deathClaim.paidYear}. The ledgers end at the final statement dated {story.deathClaim.statementEndDate}.
                    </figcaption>
                  </figure>
                )}

                {/* Chart Section */}
                <div id="graph" className="mt-32 pt-24 border-t-2 border-slate-400 scroll-mt-32">
                  <h2 className="text-3xl font-bold mb-2 text-slate-900">Overall Policy Performance Review</h2>
                  <p className="text-slate-500 text-sm mb-4 italic">Visual comparison of actual vs. illustrated accumulation value growth over time.</p>
                  <div className="w-24 h-1 bg-[#363636] mb-12"></div>
                  
                  <div className="bg-white p-8 md:p-12 rounded-[2.5rem] border border-slate-200 shadow-sm">
                    <div className="text-center mb-8">
                      <h3 className="text-xl font-bold text-slate-800">Actual vs. Illustrated Accumulation Value</h3>
                    </div>
                    
                    <div className="h-[400px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={story.actualLedger?.map((row, i) => {
                            const parseVal = (v: string) => {
                              if (!v) return 0;
                              return parseFloat(v.replace(/[$,]/g, '')) || 0;
                            };
                            return {
                              year: row.year,
                              actual: parseVal(row.accum),
                              illustrated: story.illustratedLedger ? parseVal(story.illustratedLedger[i].accum) : 0
                            };
                          }) || []}
                          margin={{ top: 5, right: 30, left: 20, bottom: 25 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis 
                            dataKey="year" 
                            axisLine={true}
                            tickLine={false}
                            tick={{ fill: '#64748b', fontSize: 12 }}
                            label={{ value: 'Policy Year', position: 'insideBottom', offset: -15, fill: '#64748b', fontSize: 12, fontWeight: 'bold' }}
                          />
                          <YAxis 
                            axisLine={true}
                            tickLine={false}
                            tick={{ fill: '#64748b', fontSize: 12 }}
                            tickFormatter={(value) => `$${(value / 1000).toLocaleString()}k`}
                          />
                          <Tooltip 
                            formatter={(value: number) => [`$${value.toLocaleString()}`, '']}
                            contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          />
                          <Legend verticalAlign="top" height={36} />
                          <Line 
                            type="monotone" 
                            dataKey="actual" 
                            name="Actual" 
                            stroke="#83AE62" 
                            strokeWidth={4} 
                            dot={{ r: 6, fill: '#83AE62', strokeWidth: 2, stroke: '#fff' }}
                            activeDot={{ r: 8 }} 
                          />
                          <Line 
                            type="monotone" 
                            dataKey="illustrated" 
                            name="Illustrated" 
                            stroke="#666666" 
                            strokeWidth={4} 
                            strokeDasharray="5 5"
                            dot={{ r: 6, fill: '#666666', strokeWidth: 2, stroke: '#fff' }}
                            activeDot={{ r: 8 }} 
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Final Analysis Section */}
                {story.finalAnalysis && (
                  <div id="conclusion" className="mt-32 pt-24 border-t-2 border-slate-400 scroll-mt-32">
                    <div className="mb-12">
                      <h2 className="text-3xl font-bold mb-2 text-slate-900">Conclusion</h2>
                      <div className="w-24 h-1 bg-[#363636] mb-8"></div>
                    </div>
                    <div className="bg-white p-12 rounded-[2.5rem] border border-slate-200 shadow-sm">
                      <h2 className="text-3xl font-bold mb-8 text-[#4A6F3C]">Final Policy Analysis</h2>
                      <p className="text-xl text-slate-700 leading-relaxed">
                        {story.finalAnalysis}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const PerformanceShowcase = () => {
    const isHome = activeNav === "Home";
    const displayStories = isHome ? filteredStories.slice(0, 9) : filteredStories;

    return (
      <section className="py-24 bg-[#F0F0F0] dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Performance Showcase</h2>
              <p className="text-slate-500 dark:text-slate-400 max-w-xl">
                Filter through our library of real-life policy performance data to see how IUL handles different market conditions.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Search stories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 pr-6 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-primary/20 transition-all w-full sm:w-64 shadow-sm"
                />
              </div>
            </div>
          </div>

          {/* Categories */}
          <div className="flex flex-wrap gap-2 mb-12">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${
                  activeCategory === cat 
                    ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 shadow-sm'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <AnimatePresence mode="popLayout">
              {displayStories.map((story, index) => (
                <motion.div
                  layout
                  key={story.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.05 }}
                  className="group bg-white dark:bg-slate-900/70 backdrop-blur-md border border-white dark:border-slate-800/20 shadow-xl rounded-3xl p-8 hover:border-primary/30 transition-all duration-500"
                >
                  <div className="flex justify-between items-start mb-6">
                    <div className="px-3 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                      {story.category}
                    </div>
                    <div className="flex items-center gap-3">
                      <CopyLinkButton 
                        nav="Stories" 
                        storyId={story.id} 
                        iconOnly 
                        className="!p-0 border-none hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400" 
                      />
                      <div className="text-2xl font-bold text-primary">
                        {story.return}
                      </div>
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold mb-4 group-hover:text-primary transition-colors leading-snug">
                    {story.title}
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700">
                      <div className="text-xs text-slate-400 uppercase font-bold mb-1">Issue Age</div>
                      <div className="text-lg font-bold">{story.age}</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700">
                      <div className="text-xs text-slate-400 uppercase font-bold mb-1">{story.deathClaim ? 'Years Tracked' : 'Years Active'}</div>
                      <div className="text-lg font-bold">{story.policyYears}</div>
                    </div>
                  </div>

                  <button 
                    onClick={() => setSelectedStoryId(story.id)}
                    className="w-full py-4 rounded-2xl bg-slate-50 dark:bg-slate-800 group-hover:bg-primary group-hover:text-white font-bold transition-all flex items-center justify-center gap-2 border border-slate-100 dark:border-slate-700 cursor-pointer"
                  >
                    View Full Case Study
                    <ChevronRight size={18} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {isHome && filteredStories.length > 9 && (
            <div className="mt-16 text-center">
              <button 
                onClick={() => {
                  setActiveNav("Stories");
                  window.scrollTo(0, 0);
                }}
                className="stitch-button bg-primary text-white inline-flex items-center gap-2 group shadow-xl shadow-primary/20"
              >
                See More Stories
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          )}

          {displayStories.length === 0 && (
            <div className="text-center py-20">
              <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
                <Search className="text-slate-400" size={32} />
              </div>
              <h3 className="text-xl font-bold mb-2">No stories found</h3>
              <p className="text-slate-500">Try adjusting your search or category filters.</p>
            </div>
          )}
        </div>
      </section>
    );
  };

  const ArticleHighlight = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(true);

    const checkScroll = () => {
      if (containerRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = containerRef.current;
        setCanScrollLeft(scrollLeft > 10);
        setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
      }
    };

    useEffect(() => {
      checkScroll();
      window.addEventListener('resize', checkScroll);
      return () => window.removeEventListener('resize', checkScroll);
    }, []);

    const scroll = (direction: 'left' | 'right') => {
      if (containerRef.current) {
        const cardWidth = containerRef.current.querySelector('.article-card')?.clientWidth || 0;
        const gap = 32; // gap-8
        const scrollAmount = cardWidth + gap;
        containerRef.current.scrollBy({
          left: direction === 'right' ? scrollAmount : -scrollAmount,
          behavior: 'smooth'
        });
      }
    };

    return (
      <section className="py-24 bg-white dark:bg-slate-950 overflow-hidden border-t border-slate-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-end justify-between gap-8 mb-16">
            <div className="max-w-2xl">
              <h2 className="text-4xl md:text-5xl font-bold mb-6 text-slate-900 dark:text-white">
                Learn the <span className="text-primary">Mathematics</span> of IUL
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400">
                Explore our library of educational deep-dives. We strip away the marketing jargon and show you the actual engineering behind a successful policy.
              </p>
            </div>
            <div className="flex gap-4">
              <button 
                onClick={() => scroll('left')}
                disabled={!canScrollLeft}
                className={`w-14 h-14 rounded-full flex items-center justify-center border transition-all ${
                  !canScrollLeft 
                    ? 'border-slate-100 text-slate-300 cursor-not-allowed' 
                    : 'border-slate-300 text-slate-900 dark:text-white hover:border-primary hover:text-primary cursor-pointer shadow-lg'
                }`}
              >
                <ArrowRight size={24} className="rotate-180" />
              </button>
              <button 
                onClick={() => scroll('right')}
                disabled={!canScrollRight}
                className={`w-14 h-14 rounded-full flex items-center justify-center border transition-all ${
                  !canScrollRight 
                    ? 'border-slate-100 text-slate-300 cursor-not-allowed' 
                    : 'border-slate-300 text-slate-900 dark:text-white hover:border-primary hover:text-primary cursor-pointer shadow-lg'
                }`}
              >
                <ArrowRight size={24} />
              </button>
            </div>
          </div>

          <div 
            ref={containerRef}
            onScroll={checkScroll}
            className="flex gap-8 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-8 -mx-4 px-4"
          >
            {EDUCATION_CONTENT.map((item) => (
              <div 
                key={item.id}
                onClick={() => {
                  setSelectedEducationId(item.id);
                  setActiveNav("Education");
                  window.scrollTo(0, 0);
                }}
                className="article-card flex-shrink-0 w-[calc(100%-2rem)] sm:w-[calc(50%-1rem)] lg:w-[calc(33.33%-1.33rem)] snap-start group cursor-pointer"
              >
                <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-2xl transition-all duration-500 h-full flex flex-col">
                  <div className="aspect-[16/10] relative overflow-hidden">
                    <img 
                      src={item.image} 
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                    <div className="absolute top-6 left-6">
                      <span className="px-4 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-[10px] font-black text-slate-900 dark:text-white uppercase tracking-[0.2em] shadow-sm">
                        {item.category}
                      </span>
                    </div>
                    <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity">
                      <CopyLinkButton 
                        nav="Education" 
                        educationId={item.id} 
                        iconOnly 
                        className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-none shadow-lg text-primary" 
                      />
                    </div>
                  </div>
                  <div className="p-8 flex-grow flex flex-col">
                    <div className="flex items-center gap-4 mb-4 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                      <div className="flex items-center gap-1.5">
                        {item.type === 'video' ? <PlayCircle size={14} /> : <FileText size={14} />}
                        <span>{item.type}</span>
                      </div>
                      <span className="text-slate-200 dark:text-slate-700">•</span>
                      <div className="flex items-center gap-1.5">
                        <Clock size={14} />
                        <span>{item.duration}</span>
                      </div>
                    </div>
                    <h3 className="text-2xl font-bold mb-4 group-hover:text-primary transition-colors line-clamp-2 leading-tight">
                      {item.title}
                    </h3>
                    <p className="text-slate-500 dark:text-slate-400 line-clamp-2 text-sm leading-relaxed mb-6">
                      {item.description}
                    </p>
                    <div className="mt-auto flex items-center gap-2 text-primary font-bold text-sm">
                      <span>Read Full Article</span>
                      <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <button 
              onClick={() => {
                setActiveNav("Education");
                setSelectedEducationId(null);
                window.scrollTo(0, 0);
              }}
              className="stitch-button bg-[#363636] text-white inline-flex items-center gap-3 shadow-xl"
            >
              Explore Education Library
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </section>
    );
  };

  const StoryHighlight = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(true);

    const checkScroll = () => {
      if (containerRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = containerRef.current;
        setCanScrollLeft(scrollLeft > 10);
        setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
      }
    };

    useEffect(() => {
      checkScroll();
      window.addEventListener('resize', checkScroll);
      return () => window.removeEventListener('resize', checkScroll);
    }, []);

    const scroll = (direction: 'left' | 'right') => {
      if (containerRef.current) {
        const cardWidth = containerRef.current.querySelector('.story-highlight-card')?.clientWidth || 0;
        const gap = 32; // gap-8
        const scrollAmount = cardWidth + gap;
        containerRef.current.scrollBy({
          left: direction === 'right' ? scrollAmount : -scrollAmount,
          behavior: 'smooth'
        });
      }
    };

    return (
      <section className="py-24 bg-[#F0F0F0] dark:bg-slate-900/50 overflow-hidden border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-end justify-between gap-8 mb-16">
            <div className="max-w-2xl">
              <h2 className="text-4xl md:text-5xl font-bold mb-6 text-slate-900 dark:text-white">
                See it in <span className="text-primary">Action</span>
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400">
                Education is one thing, but seeing the actual policy math over 10+ years is where the value truly shows. Explore these real-world performance results.
              </p>
            </div>
            <div className="flex gap-4">
              <button 
                onClick={() => scroll('left')}
                disabled={!canScrollLeft}
                className={`w-14 h-14 rounded-full flex items-center justify-center border transition-all ${
                  !canScrollLeft 
                    ? 'border-slate-100 text-slate-300 cursor-not-allowed' 
                    : 'border-slate-300 text-slate-900 dark:text-white hover:border-primary hover:text-primary cursor-pointer shadow-lg'
                }`}
              >
                <ArrowRight size={24} className="rotate-180" />
              </button>
              <button 
                onClick={() => scroll('right')}
                disabled={!canScrollRight}
                className={`w-14 h-14 rounded-full flex items-center justify-center border transition-all ${
                  !canScrollRight 
                    ? 'border-slate-100 text-slate-300 cursor-not-allowed' 
                    : 'border-slate-300 text-slate-900 dark:text-white hover:border-primary hover:text-primary cursor-pointer shadow-lg'
                }`}
              >
                <ArrowRight size={24} />
              </button>
            </div>
          </div>

          <div 
            ref={containerRef}
            onScroll={checkScroll}
            className="flex gap-8 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-8 -mx-4 px-4"
          >
            {storiesWithSync.map((story) => (
              <div 
                key={story.id}
                onClick={() => {
                  setSelectedStoryId(story.id);
                  setActiveNav("Stories");
                  window.scrollTo(0, 0);
                }}
                className="story-highlight-card flex-shrink-0 w-[calc(100%-2rem)] sm:w-[calc(50%-1rem)] lg:w-[calc(33.33%-1.33rem)] snap-start group cursor-pointer"
              >
                <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-2xl transition-all duration-500 h-full flex flex-col">
                  <div className="flex justify-between items-start mb-6">
                    <div className="px-3 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                      {story.category}
                    </div>
                    <div className="flex items-center gap-3">
                      <CopyLinkButton 
                        nav="Stories" 
                        storyId={story.id} 
                        iconOnly 
                        className="!p-0 border-none hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400" 
                      />
                      <div className="text-2xl font-bold text-primary">
                        {story.return}
                      </div>
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold mb-6 group-hover:text-primary transition-colors leading-snug line-clamp-2">
                    {story.title}
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700">
                      <div className="text-xs text-slate-400 uppercase font-bold mb-1">Issue Age</div>
                      <div className="text-lg font-bold">{story.age}</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700">
                      <div className="text-xs text-slate-400 uppercase font-bold mb-1">Years Active</div>
                      <div className="text-lg font-bold">{story.policyYears}</div>
                    </div>
                  </div>

                  <div className="mt-auto flex items-center justify-center gap-2 py-4 rounded-2xl bg-slate-50 dark:bg-slate-800 group-hover:bg-primary group-hover:text-white font-bold transition-all border border-slate-100 dark:border-slate-700">
                    View Case Study
                    <ChevronRight size={18} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <button 
              onClick={() => {
                setActiveNav("Stories");
                setSelectedStoryId(null);
                window.scrollTo(0, 0);
              }}
              className="stitch-button bg-[#363636] text-white inline-flex items-center gap-3 shadow-xl"
            >
              See All Case Studies
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </section>
    );
  };

  const CalculatorPage = () => {
    const [activeCalcTab, setActiveCalcTab] = useState<"iul" | "roth">("iul");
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

    useEffect(() => {
      window.scrollTo(0, 0);
    }, []);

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
          date: rows[i][0],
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

    if (activeCalcTab === "iul" && isLoading) {
      return (
        <div className="py-24 bg-[#F8FAFC] dark:bg-slate-950 min-h-screen flex items-center justify-center">
          <div className="text-center p-8 glass-card rounded-3xl max-w-sm mx-auto">
            <div className="relative w-16 h-16 mx-auto mb-6">
              <span className="absolute inset-0 border-4 border-primary/25 rounded-full" />
              <span className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
            <h3 className="text-lg font-bold text-slate-950 dark:text-white mb-2">Analyzing Data Series</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading daily closures and building historical rolling backtester...</p>
          </div>
        </div>
      );
    }

    if (activeCalcTab === "iul" && error) {
      return (
        <div className="py-24 bg-[#F8FAFC] dark:bg-slate-950 min-h-screen flex items-center justify-center">
          <div className="text-center p-10 glass-card rounded-3xl max-w-md mx-auto">
            <div className="w-16 h-16 bg-red-150 dark:bg-red-950 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Info size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-950 dark:text-white mb-3">Database Load Error</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">{error}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="stitch-button bg-primary text-white hover:bg-primary-hover shadow-lg shadow-primary/25 cursor-pointer"
            >
              Retry Loading Database
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="py-16 md:py-24 bg-[#F8FAFC] dark:bg-slate-950 min-h-screen">
        <div className="max-w-7xl mx-auto px-6">
          {/* Global Segmented Tab Selector */}
          <div className="flex justify-center mb-16">
            <div className="inline-flex p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 p-1 rounded-[2rem] shadow-inner max-w-xl w-full">
              <button
                type="button"
                onClick={() => setActiveCalcTab("iul")}
                className={`flex-1 py-3 text-sm font-semibold tracking-tight rounded-full transition-all cursor-pointer ${
                  activeCalcTab === "iul"
                    ? "bg-primary text-white shadow-md shadow-primary/20 scale-[1.01]"
                    : "text-slate-650 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white"
                }`}
              >
                IUL Performance Backtester
              </button>
              <button
                type="button"
                onClick={() => setActiveCalcTab("roth")}
                className={`flex-1 py-3 text-sm font-semibold tracking-tight rounded-full transition-all cursor-pointer ${
                  activeCalcTab === "roth"
                    ? "bg-primary text-white shadow-md shadow-primary/20 scale-[1.01]"
                    : "text-slate-655 dark:text-slate-400 hover:text-slate-955 dark:hover:text-white"
                }`}
              >
                Roth Conversion Sandbox
              </button>
            </div>
          </div>

          {activeCalcTab === "roth" ? (
            <ErrorBoundary
              fallbackTitle="Roth Calculator Error"
              fallbackMessage="An error occurred while calculating the Roth conversion scenario. Please try resetting or refreshing."
            >
              <RothConversionCalculator />
            </ErrorBoundary>
          ) : (
            <>
              {/* Header */}
              <div className="text-center mb-16">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/15 text-primary text-xs font-bold mb-6 dark:bg-primary/20"
            >
              <Calculator size={14} />
              <span>Interactive Analytics Platform</span>
            </motion.div>
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl font-bold mb-6 text-slate-950 dark:text-white"
            >
              Historical <span className="text-primary">IUL Backtesting</span> Simulator
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-base md:text-lg text-slate-600 dark:text-slate-400 max-w-3xl mx-auto leading-relaxed"
            >
              Stress-test Indexed Universal Life scenarios across 35+ years of historical market data. Toggle indices, caps, and participation rates to see how the mathematical floor shields and compounds your cash value.
            </motion.p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-12">
            {/* Control Panel (Sliders and Options) */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="lg:col-span-12 xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 md:p-8 rounded-[2.5rem] shadow-xl relative overflow-hidden"
            >
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5 mb-8 pb-4 border-b border-slate-150/50 dark:border-slate-800/50">
                <span className="p-1.5 rounded-lg bg-primary/10 text-primary dark:bg-primary/20">
                  <Calculator size={18} />
                </span>
                Strategy Parameters
              </h3>

              <div className="space-y-6">
                {/* Select Index */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                    1. Reference Index Series
                  </label>
                  <select 
                    value={selectedIndexName}
                    onChange={(e) => setSelectedIndexName(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none font-medium text-slate-950 dark:text-white cursor-pointer"
                  >
                    {payload?.indexes.map((idx: any) => (
                      <option key={idx.name} value={idx.name}>
                        {idx.name}
                      </option>
                    ))}
                  </select>
                  {activeMetadata && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 ml-1 leading-normal">
                      Available: <span className="font-semibold text-slate-700 dark:text-slate-300">{formatDate(activeMetadata.firstDate)}</span> to <span className="font-semibold text-slate-700 dark:text-slate-300">{formatDate(activeMetadata.lastDate)}</span> (Max {activeMetadata.maxRollingYears} Years).
                    </p>
                  )}
                  {selectedIndexName.includes("S&P 500") && (
                    <div className="mt-4 pt-4 border-t border-slate-150/50 dark:border-slate-800/50">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                        Custom Start Date
                      </label>
                      <input 
                        type="date"
                        max="2005-12-31"
                        value={customStartDate}
                        onChange={(e) => setCustomStartDate(e.target.value)}
                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none font-medium text-slate-950 dark:text-white"
                      />
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 ml-1 leading-normal">
                        Filters out backtest periods that begin before this date. Must be 2005 or older.
                      </p>
                    </div>
                  )}
                </div>

                {/* Cap Mode Toggle */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                    2. Interest Crediting Cap
                  </label>
                  <div className="grid grid-cols-2 p-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl">
                    <button 
                      type="button"
                      onClick={() => setCapMode("Capped")}
                      className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                        capMode === "Capped" 
                          ? "bg-primary text-white shadow-sm" 
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
                      }`}
                    >
                      Capped Rate
                    </button>
                    <button 
                      type="button"
                      onClick={() => setCapMode("No Cap")}
                      className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                        capMode === "No Cap" 
                          ? "bg-primary text-white shadow-sm" 
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
                      }`}
                    >
                      Uncapped / No Cap
                    </button>
                  </div>
                </div>

                {/* Cap Rate Slider */}
                {capMode === "Capped" && (
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                        Cap Rate (%)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input 
                          type="number" 
                          step="0.05"
                          min="0"
                          max="25"
                          value={capRate}
                          onChange={(e) => setCapRate(Number(e.target.value))}
                          className="w-16 px-2 py-1 text-right text-xs bg-slate-50 border border-slate-200 dark:border-slate-850 dark:bg-slate-950 rounded-lg font-bold text-slate-950 dark:text-white"
                        />
                        <span className="text-xs font-bold text-slate-400 dark:text-slate-550">%</span>
                      </div>
                    </div>
                    <input 
                      type="range"
                      min="1"
                      max="25"
                      step="0.25"
                      value={capRate}
                      onChange={(e) => setCapRate(Number(e.target.value))}
                      className="w-full accent-primary h-1.5 bg-slate-100 dark:bg-slate-950 rounded-lg cursor-pointer"
                    />
                  </div>
                )}

                {/* Participation Rate Slider */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      Participation Rate (%)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input 
                        type="number" 
                        step="1"
                        min="0"
                        max="300"
                        value={participationRate}
                        onChange={(e) => setParticipationRate(Number(e.target.value))}
                        className="w-16 px-2 py-1 text-right text-xs bg-slate-50 border border-slate-200 dark:border-slate-850 dark:bg-slate-950 rounded-lg font-bold text-slate-950 dark:text-white"
                      />
                      <span className="text-xs font-bold text-slate-400 dark:text-slate-550">%</span>
                    </div>
                  </div>
                  <input 
                    type="range"
                    min="10"
                    max="200"
                    step="5"
                    value={participationRate}
                    onChange={(e) => setParticipationRate(Number(e.target.value))}
                    className="w-full accent-primary h-1.5 bg-slate-100 dark:bg-slate-950 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Floor Rate Slider */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      Floor Rate (%)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input 
                        type="number" 
                        step="0.1"
                        min="0"
                        max="10"
                        value={floorRate}
                        onChange={(e) => setFloorRate(Number(e.target.value))}
                        className="w-16 px-2 py-1 text-right text-xs bg-slate-50 border border-slate-200 dark:border-slate-850 dark:bg-slate-950 rounded-lg font-bold text-slate-950 dark:text-white"
                      />
                      <span className="text-xs font-bold text-slate-400 dark:text-slate-550">%</span>
                    </div>
                  </div>
                  <input 
                    type="range"
                    min="0"
                    max="5"
                    step="0.1"
                    value={floorRate}
                    onChange={(e) => setFloorRate(Number(e.target.value))}
                    className="w-full accent-primary h-1.5 bg-slate-100 dark:bg-slate-950 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Rolling Years Slider */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      Rolling Backtest Term (Years)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs text-slate-950 dark:text-white">{rollingYears}</span>
                      <span className="text-xs font-bold text-slate-400">Years</span>
                    </div>
                  </div>
                  <input 
                    type="range"
                    min="1"
                    max={maxYearsForIndex}
                    step="1"
                    value={rollingYears}
                    onChange={(e) => setRollingYears(Number(e.target.value))}
                    className="w-full accent-primary h-1.5 bg-slate-100 dark:bg-slate-950 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-semibold">
                    <span>1 Year</span>
                    <span>{maxYearsForIndex} Years (Max)</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Quick Metrics (Summary Snapshot Panel) */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="lg:col-span-12 xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 md:p-8 rounded-[2.5rem] shadow-xl space-y-6"
            >
              {results && results.count > 0 ? (
                <div className="space-y-6">
                  {/* Results Header */}
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <span className="text-xs font-bold text-[#83AE62] uppercase tracking-wider block mb-1">
                        RESULTS
                      </span>
                      <h2 className="text-2xl md:text-3xl font-black text-slate-950 dark:text-white tracking-tight">
                        Historical Crediting Snapshot
                      </h2>
                    </div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2 sm:mt-0 font-mono">
                      {results?.count?.toLocaleString()} complete {rollingYears}-year periods
                    </div>
                  </div>

                  {/* SVG Circles Gauges Row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-10 xl:gap-12 items-start justify-items-center pt-3 pb-8 border-b border-slate-100 dark:border-slate-800/80">
                    
                    {/* Circle 1: 80% */}
                    <div className="flex flex-col items-center text-center w-full">
                      <div className="relative w-44 h-44 sm:w-48 sm:h-48 md:w-[190px] md:h-[190px] lg:w-[220px] lg:h-[220px] xl:w-[240px] xl:h-[240px] flex items-center justify-center transition-all">
                        <svg viewBox="0 0 120 120" className="w-full h-full">
                          <circle
                            cx="60"
                            cy="60"
                            r="46"
                            fill="none"
                            stroke="#E2E8F0"
                            className="dark:stroke-slate-800/50"
                            strokeWidth="5"
                            strokeDasharray="231.2 57.8"
                            strokeLinecap="round"
                            transform="rotate(-54 60 60)"
                          />
                          <circle
                            cx="60"
                            cy="60"
                            r="46"
                            fill="none"
                            stroke="#83AE62"
                            strokeWidth="6.5"
                            strokeDasharray="231.2 57.8"
                            strokeLinecap="round"
                            transform="rotate(-54 60 60)"
                          />
                          <g className="filter drop-shadow-sm">
                            <circle cx="14" cy="60" r="13" fill="#83AE62" />
                            <text 
                              x="14" 
                              y="63.5" 
                              textAnchor="middle" 
                              fill="#FFFFFF" 
                              fontSize="9px" 
                              fontWeight="900"
                              fontFamily="system-ui, sans-serif"
                            >
                              80%
                            </text>
                          </g>
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
                          <span className="text-2xl sm:text-3xl md:text-3xl lg:text-[2.2rem] xl:text-[2.5rem] font-sans font-black text-slate-950 dark:text-white tracking-tighter leading-none">
                            {(results.threshold80 * 100).toFixed(2)}%
                          </span>
                        </div>
                      </div>
                      <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-4 leading-normal text-center max-w-[210px]">
                        80% of the {rollingYears}-year periods would have received at least this annual return.
                      </span>
                    </div>

                    {/* Circle 2: 90% */}
                    <div className="flex flex-col items-center text-center w-full">
                      <div className="relative w-44 h-44 sm:w-48 sm:h-48 md:w-[190px] md:h-[190px] lg:w-[220px] lg:h-[220px] xl:w-[240px] xl:h-[240px] flex items-center justify-center transition-all">
                        <svg viewBox="0 0 120 120" className="w-full h-full">
                          <circle
                            cx="60"
                            cy="60"
                            r="46"
                            fill="none"
                            stroke="#E2E8F0"
                            className="dark:stroke-slate-800/50"
                            strokeWidth="5"
                            strokeDasharray="260.1 28.9"
                            strokeLinecap="round"
                            transform="rotate(-72 60 60)"
                          />
                          <circle
                            cx="60"
                            cy="60"
                            r="46"
                            fill="none"
                            stroke="#83AE62"
                            strokeWidth="6.5"
                            strokeDasharray="260.1 28.9"
                            strokeLinecap="round"
                            transform="rotate(-72 60 60)"
                          />
                          <g className="filter drop-shadow-sm">
                            <circle cx="14" cy="60" r="13" fill="#83AE62" />
                            <text 
                              x="14" 
                              y="63.5" 
                              textAnchor="middle" 
                              fill="#FFFFFF" 
                              fontSize="9px" 
                              fontWeight="900"
                              fontFamily="system-ui, sans-serif"
                            >
                              90%
                            </text>
                          </g>
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
                          <span className="text-2xl sm:text-3xl md:text-3xl lg:text-[2.2rem] xl:text-[2.5rem] font-sans font-black text-slate-950 dark:text-white tracking-tighter leading-none">
                            {(results.threshold90 * 100).toFixed(2)}%
                          </span>
                        </div>
                      </div>
                      <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-4 leading-normal text-center max-w-[210px]">
                        90% of the {rollingYears}-year periods would have received at least this annual return.
                      </span>
                    </div>

                    {/* Circle 3: 100% */}
                    <div className="flex flex-col items-center text-center w-full">
                      <div className="relative w-44 h-44 sm:w-48 sm:h-48 md:w-[190px] md:h-[190px] lg:w-[220px] lg:h-[220px] xl:w-[240px] xl:h-[240px] flex items-center justify-center transition-all">
                        <svg viewBox="0 0 120 120" className="w-full h-full">
                          <circle
                            cx="60"
                            cy="60"
                            r="46"
                            fill="none"
                            stroke="#E2E8F0"
                            className="dark:stroke-slate-800/50"
                            strokeWidth="5"
                          />
                          <circle
                            cx="60"
                            cy="60"
                            r="46"
                            fill="none"
                            stroke="#83AE62"
                            strokeWidth="6.5"
                          />
                          <g className="filter drop-shadow-sm">
                            <circle cx="14" cy="60" r="13" fill="#83AE62" />
                            <text 
                              x="14" 
                              y="63.5" 
                              textAnchor="middle" 
                              fill="#FFFFFF" 
                              fontSize="9px" 
                              fontWeight="900"
                              fontFamily="system-ui, sans-serif"
                            >
                              100%
                            </text>
                          </g>
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
                          <span className="text-2xl sm:text-3xl md:text-3xl lg:text-[2.2rem] xl:text-[2.5rem] font-sans font-black text-slate-950 dark:text-white tracking-tighter leading-none">
                            {(results.threshold100 * 100).toFixed(2)}%
                          </span>
                        </div>
                      </div>
                      <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-4 leading-normal text-center max-w-[210px]">
                        100% of the {rollingYears}-year periods would have received at least this annual return.
                      </span>
                    </div>

                  </div>

                  {/* Two Large Return Highlight Panels */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
                    {/* Max Return Box */}
                    <div className="bg-[#83AE62] border border-[#719B51] text-white p-6 md:p-8 rounded-3xl flex flex-col items-center text-center shadow-sm relative overflow-hidden group hover:scale-[1.01] transition-transform">
                      <div className="text-4xl md:text-5xl font-black mb-2 leading-none font-display">
                        {(results.maxReturn * 100).toFixed(2)}%
                      </div>
                      <div className="text-[11px] font-black uppercase tracking-widest text-[#EAF5E9] mb-2 font-mono">
                        MAXIMUM RETURN
                      </div>
                      <p className="text-xs text-[#F2FAED] leading-relaxed max-w-sm">
                        Highest annual average return across the selected rolling periods.
                      </p>
                    </div>

                    {/* Avg Return Box */}
                    <div className="bg-[#83AE62] border border-[#719B51] text-white p-6 md:p-8 rounded-3xl flex flex-col items-center text-center shadow-sm relative overflow-hidden group hover:scale-[1.01] transition-transform">
                      <div className="text-4xl md:text-5xl font-black mb-2 leading-none font-display">
                        {(results.averageReturn * 100).toFixed(2)}%
                      </div>
                      <div className="text-[11px] font-black uppercase tracking-widest text-[#EAF5E9] mb-2 font-mono">
                        AVERAGE RETURN
                      </div>
                      <p className="text-xs text-[#F2FAED] leading-relaxed max-w-sm">
                        Average annual credited return across the selected rolling periods.
                      </p>
                    </div>
                  </div>

                  {/* Bottom Three Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                    {/* Average Compound Return */}
                    <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex flex-col justify-between shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono block">
                        AVERAGE COMPOUND RETURN
                      </span>
                      <span className="text-xl md:text-2xl font-black text-slate-950 dark:text-white leading-none">
                        {(results.compoundReturn * 100).toFixed(2)}%
                      </span>
                    </div>

                    {/* Average Index CAGR */}
                    <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex flex-col justify-between shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono block">
                        AVERAGE INDEX CAGR
                      </span>
                      <span className="text-xl md:text-2xl font-black text-slate-950 dark:text-white leading-none">
                        {(results.indexCagr * 100).toFixed(2)}%
                      </span>
                    </div>

                    {/* Outperformed Index */}
                    <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex flex-col justify-between shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono block">
                        OUTPERFORMED INDEX
                      </span>
                      <span className="text-xl md:text-2xl font-black text-slate-950 dark:text-white leading-none">
                        {(results.outperformed * 100).toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-12 text-center">
                  <p className="text-slate-500 font-medium">Select parameters to see matching historical backtests.</p>
                </div>
              )}
            </motion.div>
          </div>

          {/* Interactive CAGR Chart Section */}
          <motion.div 
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 md:p-8 rounded-[2.5rem] shadow-xl relative overflow-hidden mb-12"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
              <div>
                <h3 className="text-xl font-bold text-slate-950 dark:text-white">
                  Compound CAGR History Comparison List
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Plotting the compounding annualized returns (%) of {rollingYears}-year rolling terms chronologically by period start dates.
                </p>
              </div>
              <div className="flex gap-4 text-xs font-semibold text-slate-500 bg-slate-50 dark:bg-slate-950 p-2 border border-slate-150 dark:border-slate-850 rounded-xl">
                <span className="flex items-center gap-2">
                  <span className="inline-block w-3 h-3 rounded-full bg-primary" />
                  Indexed Strategy (IUL)
                </span>
                <span className="flex items-center gap-2">
                  <span className="inline-block w-3 h-3 bg-slate-400 dark:bg-slate-600 rounded-full" />
                  Market Index
                </span>
              </div>
            </div>

            {results && results.chartDataPoints && results.chartDataPoints.length > 0 ? (
              <div className="h-96 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={results.chartDataPoints}
                    margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" className="dark:hidden" />
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" className="hidden dark:block" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(val) => val.substring(0, 4)} 
                      stroke="#94A3B8"
                      fontSize={11}
                      fontWeight="bold"
                    />
                    <YAxis 
                      tickFormatter={(val) => `${val}%`}
                      stroke="#94A3B8"
                      fontSize={11}
                      fontWeight="bold"
                    />
                    <Tooltip 
                      formatter={(value: any, name: any) => [
                        `${value}%`, 
                        name === "indexedCagr" ? "Indexed Strategy CAGR" : "Market Index CAGR"
                      ]}
                      labelFormatter={(label) => `Backtest Start Date: ${formatDate(String(label))}`}
                      contentStyle={{
                        backgroundColor: "#1E293B",
                        borderRadius: "1rem",
                        border: "none",
                        color: "#fff",
                        fontSize: "12px",
                        boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)"
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="indexedCagr" 
                      stroke="#83AE62" 
                      strokeWidth={3} 
                      dot={false}
                      activeDot={{ r: 6 }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="indexCagr" 
                      stroke="#94A3B8" 
                      strokeWidth={2} 
                      strokeDasharray="4 4"
                      dot={false}
                      className="text-slate-400 dark:text-slate-600"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-500">
                Insufficient database entries complete for calculation. Extend the search parameters or chosen terminal years.
              </div>
            )}
          </motion.div>

          {/* Educational Insights Cards */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-8"
          >
            <div className="p-6 md:p-8 rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
              <h3 className="text-lg font-bold text-slate-950 dark:text-white flex items-center gap-2 mb-4">
                <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
                  <ShieldCheck size={18} />
                </span>
                The 0% Floor Mechanics
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                Observe the line chart closely. During periods of massive market crashes—specifically the 2000-2002 "Dot Com Crash" and the 2008 "Subprime Crisis"—the S&P 500 line (dashed grey) plunges dramatically. During those same periods, the IUL Strategy CAGR line (green) flattens out, shielded by the floor.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                By never taking a loss, your next year's market growth compounds directly on top of a fully intact cash principal. You never waste precious bull years just trying to "get back to even" on a depreciated balance.
              </p>
            </div>

            <div className="p-6 md:p-8 rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
              <h3 className="text-lg font-bold text-slate-950 dark:text-white flex items-center gap-2 mb-4">
                <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
                  <TrendingUp size={18} />
                </span>
                Understanding the Cap Limit Tradeoff
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                To fund the contractual 0% floor guarantee, policy providers buy institutional hedge options using the index options buffer, which places a "Cap" limit (e.g. 12.25%) on credited interest during extremely strong market years.
              </p>
              <p className="text-sm text-slate-650 dark:text-slate-400 leading-relaxed">
                While you miss out on wild single years of +30% underlying index gains, this comparative test model proves that over average {rollingYears}-year wealth horizons, shielding yourself from downside bear years (0% instead of -40%) yields a higher compounded terminal cash return inside a minimum-COI minimum-death-benefit policy.
              </p>
            </div>
          </motion.div>
          </>
          )}
        </div>
      </div>
    );
  };

  const ContactPage = () => {
    const [formData, setFormData] = useState({
      name: '',
      email: '',
      feedback: ''
    });
    const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setStatus('submitting');

      try {
        const bodyPayload: any = {
          firstName: formData.name,
          email: formData.email,
          message: formData.feedback,
          eventName: 'Contact',
          url: window.location.href,
          clientUserAgent: navigator.userAgent,
          fbc: getFbc(),
          fbp: getCookie('_fbp'),
        };

        // Push to GTM dataLayer
        if (typeof window !== "undefined") {
          (window as any).dataLayer = (window as any).dataLayer || [];
          (window as any).dataLayer.push({
            event: 'Contact',
            firstName: formData.name,
            email: formData.email
          });
        }

        const response = await fetch('/api/lead', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(bodyPayload),
        });

        if (response.ok) {
          setStatus('success');
          setFormData({ name: '', email: '', feedback: '' });
        } else {
          setStatus('error');
        }
      } catch (error) {
        console.error('Submission error:', error);
        setStatus('error');
      }
    };


    return (
      <div className="py-12 bg-white dark:bg-slate-950">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-16">
            <h1 className="text-4xl md:text-5xl font-bold mb-8 text-slate-900 dark:text-white">Our <span className="text-primary">Philosophy</span></h1>
            <div className="space-y-6 text-lg text-slate-600 dark:text-slate-400 text-left max-w-2xl mx-auto">
              <p>
                I didn't create this site to generate leads or find new clients. This platform is dedicated purely to informing and educating people about how Index Universal Life (IUL) actually works when designed correctly.
              </p>
              <p>
                I believe that many opinions in the financial world are clouded by self-interest. When a professional's livelihood depends on whether or not you buy the specific product they are recommending, there is an inherent conflict of interest. 
              </p>
              <p>
                My goal is to remove the "sales" from the equation and provide a transparent, data-driven look at real performance. This site is my way of providing the truth about these policies without the pressure of a traditional sales pitch.
              </p>
              <p className="font-medium text-slate-900 dark:text-white border-t border-slate-100 dark:border-slate-800 pt-6">
                If you have feedback about the site or the information provided, I'd love to hear from you.
              </p>
            </div>
          </div>

          {status === 'success' ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-primary/10 border border-primary/20 p-12 rounded-[3rem] text-center"
            >
              <div className="w-20 h-20 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-6">
                <ShieldCheck size={40} />
              </div>
              <h2 className="text-3xl font-bold mb-4 text-slate-900 dark:text-white">Feedback Received!</h2>
              <p className="text-lg text-slate-600 dark:text-slate-400 mb-8">
                Thank you for your feedback! I appreciate you taking the time to share your thoughts on the site.
              </p>
              <button 
                onClick={() => setStatus('idle')}
                className="stitch-button bg-primary text-white"
              >
                Send More Feedback
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6 bg-slate-50 dark:bg-slate-900/50 p-8 md:p-12 rounded-[3.5rem] border border-slate-100 dark:border-slate-800">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider ml-1">Your Name</label>
                <input 
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="How should I address you?"
                  className="w-full px-6 py-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider ml-1">Email Address</label>
                <input 
                  required
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  placeholder="Where can I reach you if needed?"
                  className="w-full px-6 py-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider ml-1">Your Feedback</label>
                <textarea 
                  required
                  rows={6}
                  value={formData.feedback}
                  onChange={(e) => setFormData({...formData, feedback: e.target.value})}
                  placeholder="Share your thoughts, questions, or suggestions about the site..."
                  className="w-full px-6 py-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none"
                ></textarea>
              </div>

              {status === 'error' && (
                <p className="text-red-500 font-bold text-center">There was an error sending your feedback. Please try again.</p>
              )}

              <button 
                disabled={status === 'submitting'}
                type="submit"
                className="w-full py-5 rounded-[2rem] bg-primary text-white font-bold text-lg shadow-xl shadow-primary/20 hover:bg-primary-hover transition-all disabled:opacity-50 flex items-center justify-center gap-3"
              >
                {status === 'submitting' ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send Feedback'
                )}
              </button>
            </form>
          )}

          {/* End of form */}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 flex items-center justify-center">
                <Shield className="absolute inset-0 text-primary" size={40} strokeWidth={1.5} />
                <TrendingUp className="relative text-primary mb-1" size={18} strokeWidth={2.5} />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                IUL<span className="text-primary">Success</span><span className="text-black dark:text-white">Stories</span>
              </span>
            </div>
            
            <nav className="hidden md:flex items-center gap-8">
              {navItems.map((item) => (
                <button 
                  key={item.label}
                  onClick={() => {
                    setActiveNav(item.label);
                    setSelectedStoryId(null);
                    setSelectedEducationId(null);
                  }}
                  className={`text-sm font-semibold transition-all cursor-pointer ${
                    activeNav === item.label 
                      ? 'text-primary' 
                      : 'text-slate-500 dark:text-slate-400 hover:text-primary dark:hover:text-primary'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <button 
              className="md:hidden p-2 text-slate-900 dark:text-white"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
        
        {/* Mobile Menu */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-6"
            >
              <div className="flex flex-col gap-4">
                {navItems.map((item) => (
                  <button 
                    key={item.label}
                    className={`text-lg font-semibold text-left cursor-pointer ${
                      activeNav === item.label ? 'text-primary' : 'text-slate-600 dark:text-slate-400'
                    }`}
                    onClick={() => {
                      setActiveNav(item.label);
                      setSelectedStoryId(null);
                      setSelectedEducationId(null);
                      setIsMenuOpen(false);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-grow">
        {selectedStoryId ? (
          <ErrorBoundary
            fallbackTitle="Unable to load Case Study"
            fallbackMessage="An error occurred while loading this story. You can return to all stories or try again."
            onReset={() => setSelectedStoryId(null)}
          >
            <CaseStudyPage story={storiesWithSync.find(s => s.id === selectedStoryId)!} />
          </ErrorBoundary>
        ) : activeNav === "Home" ? (
          <>
            {/* Hero Section */}
            <section className="relative pt-20 pb-32 overflow-hidden bg-[#363636]">
              {/* Decorative Elements */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/5 rounded-full blur-[120px]" />
              </div>

              <div className="max-w-7xl mx-auto px-6">
                <div className="flex flex-col lg:flex-row items-center gap-16">
                  <div className="flex-1 text-center lg:text-left">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/20 text-primary text-sm font-bold mb-6"
                    >
                      <Zap size={14} />
                      <span>New Success Stories Added</span>
                    </motion.div>
                    <motion.h1 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 }}
                      className="text-5xl md:text-7xl font-bold mb-8 leading-[1.1] text-white"
                    >
                      Real Results from <br />
                      <span className="text-primary">Actual IUL Policies</span>
                    </motion.h1>
                    <motion.p 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="text-xl text-slate-300 mb-10 max-w-2xl mx-auto lg:mx-0 leading-relaxed"
                    >
                      Indexed Universal Life (IUL) isn't just theory. See how real people are using these policies to build wealth, protect their families, and secure their future.
                    </motion.p>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className="flex flex-wrap justify-center lg:justify-start gap-4"
                    >
                      <button 
                        onClick={() => setActiveNav("Stories")}
                        className="stitch-button bg-primary text-white flex items-center gap-2 group shadow-xl shadow-primary/20 cursor-pointer"
                      >
                        Explore Stories
                        <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                      </button>
                      <button 
                        onClick={() => setActiveNav("How it Works")}
                        className="stitch-button bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors"
                      >
                        How it Works
                      </button>
                    </motion.div>
                    
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.5 }}
                      className="mt-12 flex items-center justify-center lg:justify-start gap-8 opacity-60 text-slate-400"
                    >
                      <div className="flex items-center gap-2">
                        <ShieldCheck size={20} />
                        <span className="text-sm font-medium">Verified Data</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <TrendingUp size={20} />
                        <span className="text-sm font-medium">Real Performance</span>
                      </div>
                    </motion.div>
                  </div>

                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                    className="flex-1 w-full max-w-2xl"
                  >
                    <div className="relative">
                      <div className="absolute -inset-4 bg-gradient-to-tr from-primary to-accent opacity-10 blur-2xl rounded-[3rem]" />
                      <div className="relative rounded-3xl overflow-hidden aspect-video bg-slate-900 shadow-2xl border-8 border-white/10">
                        <iframe 
                          className="w-full h-full scale-[1.02]"
                          src="https://www.youtube.com/embed/7qev12ABwwU?rel=0&modestbranding=1" 
                          title="IUL Success Stories Intro"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                          allowFullScreen
                        ></iframe>
                        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/20 to-transparent" />
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </section>

            <PerformanceShowcase />
          </>
        ) : activeNav === "How it Works" ? (
          <HowItWorksPage />
        ) : activeNav === "Education" ? (
          <ErrorBoundary
            fallbackTitle="Unable to load Education Content"
            fallbackMessage="An error occurred while loading this article. You can try again or return to the main list."
            onReset={() => setSelectedEducationId(null)}
          >
            <EducationPage />
          </ErrorBoundary>
        ) : activeNav === "Stories" ? (
          <>
            {/* Stories Hero Section */}
            <section className="pt-24 pb-20 bg-[#363636] text-white overflow-hidden relative">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px]" />
              </div>
              
              <div className="max-w-7xl mx-auto px-6">
                <div className="flex flex-col lg:flex-row items-center gap-16">
                  <div className="flex-1 text-center lg:text-left">
                    <motion.h1 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-5xl md:text-6xl font-bold mb-8 leading-tight"
                    >
                      IUL <span className="text-primary">Performance Showcase</span>
                    </motion.h1>
                    <motion.p 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 }}
                      className="text-xl text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed mb-10"
                    >
                      The following are real examples of in-force IUL policies that have been tracked year by year, then compared to the original illustration, to show how they have performed over time.
                    </motion.p>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="flex flex-wrap justify-center lg:justify-start gap-4"
                    >
                      <button 
                        onClick={() => setActiveNav("How it Works")}
                        className="stitch-button bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors"
                      >
                        How it Works
                      </button>
                    </motion.div>
                  </div>

                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2, duration: 0.8 }}
                    className="flex-1 flex justify-center lg:justify-end"
                  >
                    <div className="relative w-full max-w-md">
                      {/* Main Performance Card */}
                      <div className="relative z-10 bg-white/10 backdrop-blur-2xl border border-white/20 rounded-[2.5rem] p-8 shadow-2xl overflow-hidden">
                        <div className="flex justify-between items-center mb-8">
                          <div>
                            <div className="text-[10px] uppercase tracking-widest font-bold text-primary mb-1">Indexing Strategy</div>
                            <div className="text-2xl font-bold text-white">Account Value</div>
                          </div>
                          <div className="px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-bold">
                            +7.8%
                          </div>
                        </div>

                        {/* Stylized Chart */}
                        <div className="h-32 w-full relative mb-6">
                          <svg viewBox="0 0 200 80" className="w-full h-full text-primary">
                            <defs>
                              <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
                                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                              </linearGradient>
                            </defs>
                            <path 
                              d="M0 60 Q 20 55, 40 65 T 80 40 T 120 45 T 160 20 T 200 10" 
                              fill="none" 
                              stroke="currentColor" 
                              strokeWidth="3" 
                              strokeLinecap="round"
                            />
                            <path 
                              d="M0 60 Q 20 55, 40 65 T 80 40 T 120 45 T 160 20 T 200 10 L 200 80 L 0 80 Z" 
                              fill="url(#chartGradient)" 
                            />
                            <circle cx="160" cy="20" r="4" fill="currentColor" />
                            <circle cx="160" cy="20" r="8" fill="currentColor" fillOpacity="0.2" />
                          </svg>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                            <div className="text-[10px] text-slate-400 uppercase font-bold mb-1">Floor</div>
                            <div className="text-lg font-bold text-white">0%</div>
                          </div>
                          <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                            <div className="text-[10px] text-slate-400 uppercase font-bold mb-1">Cap</div>
                            <div className="text-lg font-bold text-white">12.5%</div>
                          </div>
                        </div>
                      </div>

                      {/* Floating Decorative Elements */}
                      <motion.div 
                        animate={{ y: [0, -15, 0] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute -top-6 -right-6 z-20 bg-primary p-4 rounded-2xl shadow-xl"
                      >
                        <TrendingUp className="text-white" size={24} />
                      </motion.div>
                      
                      <motion.div 
                        animate={{ y: [0, 15, 0] }}
                        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                        className="absolute -bottom-4 -left-4 z-20 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-xl"
                      >
                        <ShieldCheck className="text-primary" size={24} />
                      </motion.div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </section>

            <PerformanceShowcase />
          </>
        ) : activeNav === "Contact" ? (
          <ContactPage />
        ) : activeNav === "Calculator" ? (
          <ErrorBoundary
            fallbackTitle="Unable to load Calculator"
            fallbackMessage="An error occurred in the interactive calculator view. You can retry or return to the home page."
          >
            <CalculatorPage />
          </ErrorBoundary>
        ) : (
          <div className="py-32 text-center">
            <h2 className="text-3xl font-bold mb-4">{activeNav} Page</h2>
            <p className="text-slate-500">This section is coming soon.</p>
            <button 
              onClick={() => setActiveNav("Home")}
              className="mt-8 text-primary font-bold hover:underline"
            >
              Back to Home
            </button>
          </div>
        )}

        {activeNav === "Education" || selectedEducationId ? <StoryHighlight /> : <ArticleHighlight />}
      </main>

      {/* Footer */}
      <footer className="bg-[#363636] pt-20 pb-10 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-20">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-3 mb-6">
                <div className="relative w-8 h-8 flex items-center justify-center">
                  <Shield className="absolute inset-0 text-primary" size={32} strokeWidth={1.5} />
                  <TrendingUp className="relative text-primary mb-0.5" size={14} strokeWidth={2.5} />
                </div>
                <span className="text-xl font-bold tracking-tight text-white">
                  IUL<span className="text-primary">Success</span>Stories
                </span>
              </div>
              <p className="text-white max-w-md leading-relaxed">
                Providing transparency and real-world data for Indexed Universal Life insurance policies. Our mission is to educate and empower individuals with actual performance results.
              </p>
            </div>
            
            <div>
              <h4 className="font-bold mb-6 uppercase text-xs tracking-widest text-white">Quick Links</h4>
              <ul className="space-y-4">
                <li><a href="#" className="text-white hover:text-primary transition-colors">Success Stories</a></li>
                <li><a href="#" className="text-white hover:text-primary transition-colors">IUL Education</a></li>
                <li><a href="#" className="text-white hover:text-primary transition-colors">FAQ</a></li>
                <li><a href="#" className="text-white hover:text-primary transition-colors">Contact Us</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold mb-6 uppercase text-xs tracking-widest text-white">Connect</h4>
              <div className="flex gap-4">
                <a href="#" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-primary hover:text-white transition-all shadow-sm">
                  <Facebook size={20} />
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-primary hover:text-white transition-all shadow-sm">
                  <Mail size={20} />
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-primary hover:text-white transition-all shadow-sm">
                  <Info size={20} />
                </a>
              </div>
            </div>
          </div>
          
          <div className="pt-10 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-sm text-white">
              © 2026 IUL Success Stories. All rights reserved.
            </p>
            <div className="flex gap-8">
              <a href="#" className="text-xs text-white hover:text-primary">Privacy Policy</a>
              <a href="#" className="text-xs text-white hover:text-primary">Terms of Service</a>
              <a href="#" className="text-xs text-white hover:text-primary">Disclosures</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
