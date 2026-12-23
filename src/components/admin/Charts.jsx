import React, { useState } from 'react';

const FILL = { ink: 'bg-ink', get: 'bg-get', give: 'bg-give' };

/**
 * Ranked bars, each with its number beside it. Coral for what people want to
 * learn and green for what they teach, as on every slip; ink for the rest.
 * @param {{ data: { label: string, value: number }[], side?: 'ink'|'get'|'give', share?: boolean }} props
 */
export const BarList = ({ data, side = 'ink', share = false, label }) => {
  const most = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (!total) return <p className="text-base text-muted">Nothing to show yet.</p>;
  return (
    <ul className="space-y-3.5" aria-label={label}>
      {data.map((d) => (
        <li key={d.label}>
          <div className="flex items-baseline justify-between gap-4 leading-snug">
            <span className="min-w-0 text-base">{d.label}</span>
            <span className="whitespace-nowrap text-base font-bold tabular-nums">
              {d.value}
              {share && <span className="ml-2 inline-block w-10 text-right font-normal text-muted">{Math.round((d.value / total) * 100)}%</span>}
            </span>
          </div>
          <div className={`mt-1.5 h-2 rounded-r-[4px] ${FILL[side]}`} style={{ width: d.value ? `${(d.value / most) * 100}%` : 2 }} aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
};

const PLOT = 168;

/**
 * One column for each day. Point at a day for its number; screen readers get a table.
 * @param {{ data: { label: string, short: string, value: number }[], caption: string, unit: [string, string] }} props
 */
export const DayColumns = ({ data, caption, unit }) => {
  const [at, setAt] = useState(null);
  const top = Math.max(2, ...data.map((d) => d.value));
  const lines = [...new Set([0, Math.ceil(top / 2), top])];
  return (
    <div>
      <div className="flex gap-3" aria-hidden="true">
        <div className="relative w-5 shrink-0 text-right text-sm tabular-nums leading-none text-muted" style={{ height: PLOT }}>
          {lines.map((n) => <span key={n} className="absolute right-0 translate-y-1/2" style={{ bottom: (n / top) * PLOT }}>{n}</span>)}
        </div>
        <div className="min-w-0 flex-1 pr-2 sm:pr-0">
          <div className="relative flex items-end" style={{ height: PLOT }} onPointerLeave={() => setAt(null)}>
            {lines.map((n) => <span key={n} className={`absolute inset-x-0 border-t ${n ? 'border-line' : 'border-edge'}`} style={{ bottom: (n / top) * PLOT }} />)}
            {data.map((d, i) => (
              <div key={d.label} className="relative flex h-full flex-1 items-end justify-center px-[2px]" onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
                <div className={`w-full max-w-9 rounded-t-[4px] bg-ink transition-opacity ${at === null || at === i ? '' : 'opacity-40'}`} style={{ height: `${(d.value / top) * 100}%` }} />
                {at === i && (
                  <p className={`pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-ink px-3 py-2 text-[15px] leading-tight text-page shadow-lift ${i < 3 ? 'left-0' : i > data.length - 4 ? 'right-0' : 'left-1/2 -translate-x-1/2'}`} style={{ bottom: `calc(${(d.value / top) * 100}% + 8px)` }}>
                    <span className="font-bold">{d.value} {d.value === 1 ? unit[0] : unit[1]}</span>
                    <span className="block">{d.label}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="mt-2 flex text-sm leading-none text-muted">
            {data.map((d, i) => (
              <span key={d.label} className="flex flex-1 justify-center whitespace-nowrap">
                <span className="w-0"><span className="inline-block -translate-x-1/2">{(data.length - 1 - i) % 4 === 0 && d.short}</span></span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">{unit[1]}</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.label}><th scope="row">{d.label}</th><td>{d.value}</td></tr>)}</tbody>
      </table>
    </div>
  );
};
