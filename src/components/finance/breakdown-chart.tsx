"use client"

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts"

import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { formatINR } from "@/lib/format"

const config = { amount: { label: "Spent", color: "var(--chart-2)" } } satisfies ChartConfig

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 })

/** Spend per category (paise), largest first, as labelled horizontal bars. */
export function BreakdownChart({ data }: { data: { name: string; amount: number }[] }) {
  const height = Math.max(160, data.length * 40)
  return (
    <figure>
      <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 56 }} barCategoryGap={8}>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            width={112}
            tickFormatter={(name: string) => (name.length > 14 ? `${name.slice(0, 13)}…` : name)}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                hideIndicator
                labelFormatter={(_, payload) => payload?.[0]?.payload?.name ?? ""}
                formatter={(value) => <span className="font-medium tabular-nums">{formatINR(Number(value))}</span>}
              />
            }
          />
          <Bar dataKey="amount" fill="var(--color-amount)" radius={[0, 4, 4, 0]} maxBarSize={24}>
            <LabelList
              dataKey="amount"
              position="right"
              className="fill-foreground text-xs tabular-nums"
              formatter={(v: unknown) => `₹${compact.format(Number(v) / 100)}`}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
      <table className="sr-only">
        <caption>Spending by category</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.name}>
              <th scope="row">{d.name}</th>
              <td>{formatINR(d.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
