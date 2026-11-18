"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { CheckIcon, SearchIcon } from "lucide-react"
import { toast } from "sonner"

import { type MarkCandidate, markMemberPresent, searchMembersToMark } from "@/actions/attendance"
import { PersonAvatar } from "@/components/shared/person-avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"

/** Front-desk attendance: search by name, phone or member code, then mark present. */
export function MemberMark({ date, isToday }: { date: string; isToday: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<MarkCandidate[] | null>(null)
  const [searching, startSearch] = useTransition()
  const [marking, setMarking] = useState<string | null>(null)

  useEffect(() => {
    const q = query.trim()
    if (!q) return
    const id = setTimeout(() => {
      startSearch(async () => {
        const result = await searchMembersToMark({ q, date })
        if (result.success) setResults(result.data)
        else toast.error(result.error)
      })
    }, 250)
    return () => clearTimeout(id)
  }, [query, date])

  async function mark(candidate: MarkCandidate) {
    setMarking(candidate.id)
    const result = await markMemberPresent({ memberId: candidate.id, date })
    setMarking(null)
    if (!result.success) return void toast.error(result.error)
    toast.success(`${result.data.name} marked present`)
    setQuery("")
    setResults(null)
    inputRef.current?.focus()
  }

  const shown = query.trim() ? results : null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mark a member present</CardTitle>
        <CardDescription>
          Search by name, mobile number or member code.{isToday ? " The time is saved for you." : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <InputGroup className="h-12 md:h-11">
          <InputGroupAddon>{searching ? <Spinner /> : <SearchIcon />}</InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              if (!event.target.value.trim()) setResults(null)
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return
              const first = shown?.find((c) => c.canMark)
              if (first && shown?.length === 1) void mark(first)
            }}
            placeholder="e.g. Rahul, 98765 or WG-0001"
            aria-label="Search members to mark present"
            className="text-base"
            autoComplete="off"
          />
        </InputGroup>

        {shown && shown.length === 0 && !searching && (
          <p className="py-4 text-center text-sm text-muted-foreground">No members match “{query.trim()}”.</p>
        )}

        {shown && shown.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {shown.map((c) => (
              <li key={c.id} className="flex items-center gap-3 p-3">
                <PersonAvatar name={c.name} photoUrl={c.photoUrl} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.name}</p>
                  <p className="truncate text-sm text-muted-foreground" data-numeric>
                    <span className="font-mono">{c.memberCode}</span> · {c.phone}
                  </p>
                  <p className={c.canMark ? "text-sm text-muted-foreground" : "text-sm text-destructive"}>
                    {c.canMark ? c.planName : c.reason}
                  </p>
                </div>
                <Button
                  onClick={() => void mark(c)}
                  disabled={!c.canMark || marking !== null}
                  aria-label={`Mark ${c.name} present`}
                >
                  {marking === c.id ? <Spinner /> : <CheckIcon />}
                  <span className="hidden sm:inline">Present</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
