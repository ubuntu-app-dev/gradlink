"use client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export function IndustryBarChart({ data }: { data: { industry: string; count: number }[] }) {
  if (data.length === 0) {
    return <p className="text-center text-muted-foreground py-8">No industry data available</p>;
  }
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis type="number" />
          <YAxis
            type="category"
            dataKey="industry"
            width={120}
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip formatter={(value: string | number | readonly (string | number)[] | undefined) => [`${value ? Number(Array.isArray(value) ? value[0] : value) : 0} records`, "Records"]} />
          <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} maxBarSize={30} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}