"use client";

import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const ROW = 40; // px per industry row; bars are capped at 24px so the rest is air

/** Industries where graduates work, as single-series horizontal bars (burgundy), value at the tip. */
export function IndustryBarChart({ data }: { data: { industry: string; count: number }[] }) {
  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No industry data yet. It appears as graduates report their employment.</p>;
  }
  const rows = data.map((d) => ({ ...d, label: d.industry.charAt(0).toUpperCase() + d.industry.slice(1) }));
  const total = rows.reduce((s, r) => s + r.count, 0);

  return (
    <>
      <div style={{ height: rows.length * ROW + 8 }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 48, bottom: 4, left: 0 }} barCategoryGap={8}>
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis
              type="category"
              dataKey="label"
              width={140}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 13, fill: "var(--body)" }}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)", radius: 8 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as (typeof rows)[number];
                return (
                  <div className="rounded-xl border bg-white px-3 py-2 text-sm shadow-[0_12px_30px_-16px_rgb(43_9_20/0.45)]">
                    <p className="font-medium">{row.label}</p>
                    <p className="text-muted-foreground tabular-nums">
                      {row.count} {row.count === 1 ? "graduate" : "graduates"} · {Math.round((row.count / total) * 100)}%
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="count" fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={false}>
              <LabelList dataKey="count" position="right" offset={8} style={{ fontSize: 13, fill: "var(--foreground)", fontWeight: 500 }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* The same numbers as a table, for screen readers. */}
      <table className="sr-only">
        <caption>Graduates by industry</caption>
        <thead>
          <tr><th>Industry</th><th>Graduates</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.industry}><td>{r.label}</td><td>{r.count}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
