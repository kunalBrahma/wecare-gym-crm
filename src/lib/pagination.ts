export const PAGE_SIZE = 20

export type SearchParams = Record<string, string | string[] | undefined>

export function param(searchParams: SearchParams, key: string): string | undefined {
  const value = searchParams[key]
  const single = Array.isArray(value) ? value[0] : value
  return single?.trim() ? single.trim() : undefined
}

export function pageParams(searchParams: SearchParams, pageSize = PAGE_SIZE) {
  const raw = Number(param(searchParams, "page") ?? "1")
  const page = Number.isInteger(raw) && raw > 0 ? raw : 1
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize }
}

export function pageCount(total: number, pageSize = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize))
}
