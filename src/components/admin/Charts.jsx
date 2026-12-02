/**
 * Admin analytics charts.
 * - Colors come from validated tokens in index.css (.viz-root): sequential blue
 *   for single-series magnitude, categorical slots 1–2 for offered/wanted, and
 *   the fixed status palette (always paired with an icon + label).
 * - Every chart has a hover tooltip and a screen-reader table.
 */
import React, { useState } from 'react';

const Tooltip = ({ tip }) =>
  tip ? (
    <div
      className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-lift dark:border-white/10 dark:bg-slate-900"
      style={{ left: tip.x, top: tip.y - 8 }}
      role="status"
    >
      <span className="font-bold text-slate-900 dark:text-white">{tip.value}</span>
      <span className="ml-1.5 text-slate-500 dark:text-slate-400">{tip.label}</span>
    </div>
  ) : null;

const SrTable = ({ caption, rows, valueLabel = 'Count' }) => (
  <table className="sr-only">
    <caption>{caption}</caption>
    <thead><tr><th>Item</th><th>{valueLabel}</th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.label}><td>{r.label}</td><td>{r.value}</td></tr>)}</tbody>
  </table>
);

/**
 * 100% stacked bar for a status breakdown, with a labelled legend.
 * @param {{ segments: { key: string, label: string, value: number, color: string, icon: any }[] }} props
 */
export const StatusBreakdown = ({ segments, caption }) => {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const [tip, setTip] = useState(null);
  return (
    <div className="viz-root">
      <div className="relative">
        <div className="flex h-4 w-full gap-[2px] overflow-hidden rounded-[4px]" aria-hidden="true">
          {total === 0 && <div className="h-full w-full bg-slate-200 dark:bg-white/10" />}
          {segments.filter((s) => s.value > 0).map((s) => (
            <div
              key={s.key}
              className="h-full transition-opacity hover:opacity-80"
              style={{ width: `${(s.value / total) * 100}%`, background: s.color }}
              onMouseMove={(e) => {
                const r = e.currentTarget.parentElement.getBoundingClientRect();
                setTip({ x: e.clientX - r.left, y: 0, value: `${s.value} (${Math.round((s.value / total) * 100)}%)`, label: s.label });
              }}
              onMouseLeave={() => setTip(null)}
            />
          ))}
        </div>
        <Tooltip tip={tip} />
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2.5">
        {segments.map((s) => {
          const Icon = s.icon;
          return (
            <li key={s.key} className="flex items-center gap-2 text-xs">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg" style={{ background: `color-mix(in srgb, ${s.color} 18%, transparent)`, color: s.color }}>
                <Icon size={13} />
              </span>
              <span className="font-semibold text-slate-600 dark:text-slate-300">{s.label}</span>
              <span className="ml-auto font-black tabular-nums text-slate-900 dark:text-white">{s.value}</span>
              <span className="w-9 text-right tabular-nums text-slate-400">{total ? Math.round((s.value / total) * 100) : 0}%</span>
            </li>
          );
        })}
      </ul>
      <SrTable caption={caption} rows={segments} />
    </div>
  );
};

/**
 * Ranked horizontal bars for one series.
 * @param {{ data: { label: string, value: number }[], color?: string }} props
 */
export const BarList = ({ data, color = 'var(--viz-series-1)', caption, empty = 'No data yet' }) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  const [tip, setTip] = useState(null);
  if (!data.length) return <p className="py-6 text-center text-xs text-slate-400">{empty}</p>;
  return (
    <div className="viz-root relative">
      <ul className="space-y-2.5" aria-hidden="true">
        {data.map((d) => (
          <li
            key={d.label}
            className="group relative"
            onMouseMove={(e) => {
              const r = e.currentTarget.closest('.viz-root').getBoundingClientRect();
              setTip({ x: e.clientX - r.left, y: e.clientY - r.top, value: d.value, label: d.label });
            }}
            onMouseLeave={() => setTip(null)}
          >
            <div className="mb-1 flex items-center justify-between gap-3 text-xs">
              <span className="truncate font-semibold text-slate-700 dark:text-slate-200">{d.label}</span>
              <span className="font-bold tabular-nums text-slate-500 dark:text-slate-400">{d.value}</span>
            </div>
            <div className="h-2.5 w-full">
              <div className="h-full rounded-r-[4px] transition-opacity group-hover:opacity-80" style={{ width: `${Math.max(2, (d.value / max) * 100)}%`, background: color }} />
            </div>
          </li>
        ))}
      </ul>
      <Tooltip tip={tip} />
      <SrTable caption={caption} rows={data} />
    </div>
  );
};

/**
 * Daily counts as columns anchored to a baseline, with per-column hover.
 * @param {{ data: { label: string, value: number, short: string }[] }} props
 */
export const ColumnChart = ({ data, caption, height = 140, valueLabel = 'requests' }) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  const ticks = [...new Set([0, Math.ceil(max / 2), max])];
  const [tip, setTip] = useState(null);
  return (
    <div className="viz-root relative">
      <div className="flex gap-2">
        <div className="flex flex-col justify-between pb-5 text-right text-[10px] tabular-nums text-slate-400" style={{ height }} aria-hidden="true">
          {[...ticks].reverse().map((t) => <span key={t}>{t}</span>)}
        </div>
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height: height - 20 }} aria-hidden="true">
            {ticks.map((t) => <div key={t} className="border-t border-[color:var(--viz-grid)]" />)}
          </div>
          <div className="relative flex items-end gap-[2px]" style={{ height: height - 20 }} aria-hidden="true">
            {data.map((d) => (
              <div
                key={d.label}
                className="group flex h-full flex-1 items-end"
                onMouseMove={(e) => {
                  const r = e.currentTarget.closest('.viz-root').getBoundingClientRect();
                  const c = e.currentTarget.getBoundingClientRect();
                  setTip({ x: c.left - r.left + c.width / 2, y: c.bottom - r.top - Math.max(4, (d.value / max) * (height - 20)), value: `${d.value} ${valueLabel}`, label: d.label });
                }}
                onMouseLeave={() => setTip(null)}
              >
                <div
                  className="w-full rounded-t-[4px] transition-opacity group-hover:opacity-80"
                  style={{ height: d.value ? `${(d.value / max) * 100}%` : '2px', background: d.value ? 'var(--viz-series-1)' : 'var(--viz-grid)' }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex gap-[2px] text-[10px] text-slate-400" aria-hidden="true">
            {data.map((d, i) => <span key={d.label} className="flex-1 text-center">{i % 3 === 0 || i === data.length - 1 ? d.short : ''}</span>)}
          </div>
        </div>
      </div>
      <Tooltip tip={tip} />
      <SrTable caption={caption} rows={data} valueLabel={valueLabel} />
    </div>
  );
};
