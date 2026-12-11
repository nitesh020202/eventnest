import { useState } from 'react';

// Small dependency-free bar chart for registrations per day.
export default function BarChart({ data, height = 160 }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <div>
      <div className="relative flex items-end gap-[3px]" style={{ height }}>
        {data.map((d, i) => (
          <div
            key={d.date}
            className="group relative flex h-full flex-1 items-end"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <div
              className={`w-full rounded-t ${d.count ? 'bg-indigo-500 group-hover:bg-indigo-600' : 'bg-slate-100'}`}
              style={{ height: d.count ? `${(d.count / max) * 100}%` : 3 }}
            />
          </div>
        ))}
        {hover !== null && (
          <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full rounded bg-slate-900 px-2 py-1 text-xs whitespace-nowrap text-white">
            {new Date(data[hover].date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: {data[hover].count}
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-between text-xs text-slate-400">
        <span>{new Date(data[0].date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
        <span>{total} in the last {data.length} days</span>
        <span>Today</span>
      </div>
    </div>
  );
}
