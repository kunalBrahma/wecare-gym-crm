"use client"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  ACTIONS,
  type Action,
  MODULE_ACTIONS,
  MODULE_LABELS,
  MODULES,
  type Module,
  PERMISSION_PRESETS,
  type PermissionKey,
} from "@/lib/permissions"

const ACTION_LABELS: Record<Action, string> = {
  read: "View",
  create: "Create",
  update: "Edit",
  delete: "Delete",
}

function key(module: Module, action: Action): PermissionKey {
  return `${module}:${action}`
}

/**
 * Module x action checkbox grid. Granting create, edit or delete also grants
 * view; removing view removes the rest of that module.
 */
export function PermissionMatrix({
  value,
  onChange,
  disabled,
}: {
  value: PermissionKey[]
  onChange: (next: PermissionKey[]) => void
  disabled?: boolean
}) {
  const selected = new Set(value)

  function toggle(module: Module, action: Action, checked: boolean) {
    const next = new Set(selected)
    if (checked) {
      next.add(key(module, action))
      if (action !== "read") next.add(key(module, "read"))
    } else if (action === "read") {
      for (const a of MODULE_ACTIONS[module]) next.delete(key(module, a))
    } else {
      next.delete(key(module, action))
    }
    onChange([...next])
  }

  function toggleModule(module: Module, checked: boolean) {
    const next = new Set(selected)
    for (const a of MODULE_ACTIONS[module]) {
      if (checked) next.add(key(module, a))
      else next.delete(key(module, a))
    }
    onChange([...next])
  }

  function moduleState(module: Module): boolean | "indeterminate" {
    const granted = MODULE_ACTIONS[module].filter((a) => selected.has(key(module, a))).length
    if (granted === 0) return false
    return granted === MODULE_ACTIONS[module].length ? true : "indeterminate"
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Presets:</span>
        {PERMISSION_PRESETS.map((preset) => (
          <Button
            key={preset.id}
            type="button"
            variant="outline"
            size="sm"
            className="h-10 md:h-7"
            disabled={disabled}
            onClick={() => onChange(preset.permissions)}
          >
            {preset.label}
          </Button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-10 md:h-7"
          disabled={disabled || value.length === 0}
          onClick={() => onChange([])}
        >
          Clear
        </Button>
      </div>

      {/* Mobile: one card per module */}
      <div className="flex flex-col gap-3 md:hidden">
        {MODULES.map((module) => (
          <div key={module} className="rounded-lg border p-3">
            <label className="flex min-h-10 items-center gap-3 font-medium">
              <Checkbox
                checked={moduleState(module)}
                onCheckedChange={(c) => toggleModule(module, c === true)}
                disabled={disabled}
                aria-label={`All ${MODULE_LABELS[module]} permissions`}
              />
              {MODULE_LABELS[module]}
            </label>
            <div className="mt-1 grid grid-cols-2 gap-x-4">
              {MODULE_ACTIONS[module].map((action) => (
                <label key={action} className="flex min-h-10 items-center gap-3 text-sm">
                  <Checkbox
                    checked={selected.has(key(module, action))}
                    onCheckedChange={(c) => toggle(module, action, c === true)}
                    disabled={disabled}
                  />
                  {ACTION_LABELS[action]}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: matrix */}
      <div className="hidden overflow-hidden rounded-lg border md:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="h-10 px-3 font-medium">Module</th>
              {ACTIONS.map((action) => (
                <th key={action} className="h-10 w-24 px-3 text-center font-medium">
                  {ACTION_LABELS[action]}
                </th>
              ))}
              <th className="h-10 w-20 px-3 text-center font-medium">All</th>
            </tr>
          </thead>
          <tbody>
            {MODULES.map((module) => (
              <tr key={module} className="border-t">
                <td className="h-11 px-3">{MODULE_LABELS[module]}</td>
                {ACTIONS.map((action) => (
                  <td key={action} className="px-3 text-center">
                    {MODULE_ACTIONS[module].includes(action) ? (
                      <Checkbox
                        checked={selected.has(key(module, action))}
                        onCheckedChange={(c) => toggle(module, action, c === true)}
                        disabled={disabled}
                        aria-label={`${MODULE_LABELS[module]}: ${ACTION_LABELS[action]}`}
                      />
                    ) : (
                      <span className="text-muted-foreground" aria-hidden>
                        –
                      </span>
                    )}
                  </td>
                ))}
                <td className="px-3 text-center">
                  <Checkbox
                    checked={moduleState(module)}
                    onCheckedChange={(c) => toggleModule(module, c === true)}
                    disabled={disabled}
                    aria-label={`All ${MODULE_LABELS[module]} permissions`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
