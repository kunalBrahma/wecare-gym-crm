"use client"

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

// A single series: the title names it, so no legend. Neutral ink, since it is not income or expenses.
const config = { visits: { label: "Check-ins", color: "var(--foreground)" } } satisfies ChartConfig

export function AttendanceTrendChart({ data }: { data: { date: string; label: string; visits: number }[] }) {
  return (
    <figure>
      <ChartContainer config={config} className="aspect-auto h-56 w-full">
        <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
          <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
          <ChartTooltip cursor content={<ChartTooltipContent indicator="line" />} />
          <Area
            dataKey="visits"
            type="monotone"
            stroke="var(--color-visits)"
            strokeWidth={2}
            fill="var(--color-visits)"
            fillOpacity={0.08}
            activeDot={{ r: 4 }}
          />
        </AreaChart>
      </ChartContainer>
      <table className="sr-only">
        <caption>Member check-ins per day</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <th scope="row">{d.label}</th>
              <td>{d.visits}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
