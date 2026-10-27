import { Card, CardContent } from "@/components/ui/card"

export function StatTiles({ items }: { items: { label: string; value: string; hint?: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="py-0">
          <CardContent className="space-y-1 p-4">
            <p className="text-sm text-muted-foreground">{item.label}</p>
            <p className="truncate text-xl font-semibold" data-numeric>
              {item.value}
            </p>
            {item.hint && <p className="truncate text-xs text-muted-foreground">{item.hint}</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
