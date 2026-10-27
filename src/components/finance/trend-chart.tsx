"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { formatINR } from "@/lib/format"

const config = {
  income: { label: "Income", color: "var(--chart-1)" },
  expenses: { label: "Expenses", color: "var(--chart-2)" },
} satisfies ChartConfig

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 })

export type TrendPoint = { month: string; label: string; income: number; expenses: number }

/** Income vs outgoings per month (amounts in paise). One axis, grouped bars. */
export function TrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <figure className="flex flex-col gap-2">
      <ChartContainer config={config} className="aspect-auto h-64 w-full sm:h-72">
        <BarChart data={data} barGap={2} margin={{ left: 4, right: 4, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={(v: number) => `₹${compact.format(v / 100)}`}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => payload?.[0]?.payload?.label ?? ""}
                formatter={(value, name) => (
                  <div className="flex w-full items-center justify-between gap-4">
                    <span className="text-muted-foreground">{config[name as keyof typeof config]?.label}</span>
                    <span className="font-medium tabular-nums">{formatINR(Number(value))}</span>
                  </div>
                )}
              />
            }
          />
          {/* Recharts sorts legend items by name by default; keep the bar order (income first). */}
          <ChartLegend content={<ChartLegendContent />} itemSorter={(item) => (item.dataKey === "income" ? 0 : 1)} />
          <Bar dataKey="income" fill="var(--color-income)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar dataKey="expenses" fill="var(--color-expenses)" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ChartContainer>
      <table className="sr-only">
        <caption>Income and expenses by month</caption>
        <thead>
          <tr>
            <th>Month</th>
            <th>Income</th>
            <th>Expenses</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{formatINR(d.income)}</td>
              <td>{formatINR(d.expenses)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
