import { Card, CardContent } from "@/components/ui/card"

export function MemberStats({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="py-0">
          <CardContent className="space-y-1 p-4">
            <p className="text-sm text-muted-foreground">{item.label}</p>
            <p className="truncate text-xl font-semibold" data-numeric>
              {item.value}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
