import { describeAction, ENTITY_LABELS } from "@/lib/activity"
import { formatDateTime } from "@/lib/format"

export type ActivityItem = {
  id: string
  action: string
  entity: string
  entityId: string | null
  createdAt: Date
  user: { name: string }
}

export function ActivityList({
  items,
  showUser = true,
  targetNames = {},
  framed = true,
}: {
  items: ActivityItem[]
  showUser?: boolean
  targetNames?: Record<string, string>
  /** Draw its own border; turn off when already inside a card. */
  framed?: boolean
}) {
  return (
    <ol className={framed ? "divide-y rounded-lg border" : "-my-3 divide-y"}>
      {items.map((item) => (
        <li
          key={item.id}
          className={`flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${framed ? "p-4" : "py-3"}`}
        >
          <div className="min-w-0">
            <p className="font-medium">{describeAction(item.action)}</p>
            <p className="truncate text-sm text-muted-foreground">
              {showUser && <span>{item.user.name} · </span>}
              {ENTITY_LABELS[item.entity] ?? item.entity}
              {item.entityId &&
                (targetNames[item.entityId] ? (
                  <span>: {targetNames[item.entityId]}</span>
                ) : (
                  <span className="font-mono text-xs"> {item.entityId.slice(-8)}</span>
                ))}
            </p>
          </div>
          <time
            dateTime={item.createdAt.toISOString()}
            className="shrink-0 text-sm text-muted-foreground"
            data-numeric
          >
            {formatDateTime(item.createdAt)}
          </time>
        </li>
      ))}
    </ol>
  )
}
