"use client"

import { useSyncExternalStore } from "react"

import { DARK_QUERY, THEME_STORAGE_KEY as STORAGE_KEY } from "@/lib/theme-script"

export type Theme = "light" | "dark" | "system"

const listeners = new Set<() => void>()

function readTheme(): Theme {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === "light" || value === "dark" ? value : "system"
  } catch {
    return "system"
  }
}

function applyTheme(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && matchMedia(DARK_QUERY).matches)
  const root = document.documentElement
  // Switch without every element animating its colours.
  const pause = document.createElement("style")
  pause.textContent = "*,*::before,*::after{transition:none!important}"
  document.head.appendChild(pause)
  root.classList.toggle("dark", dark)
  root.style.colorScheme = dark ? "dark" : "light"
  requestAnimationFrame(() => requestAnimationFrame(() => pause.remove()))
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  const mql = matchMedia(DARK_QUERY)
  const onSystemChange = () => {
    if (readTheme() === "system") applyTheme("system")
    onChange()
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    applyTheme(readTheme())
    onChange()
  }
  mql.addEventListener("change", onSystemChange)
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(onChange)
    mql.removeEventListener("change", onSystemChange)
    window.removeEventListener("storage", onStorage)
  }
}

export function setTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Storage blocked (private mode): the theme still applies for this page.
  }
  applyTheme(theme)
  for (const listener of listeners) listener()
}

function readResolved(): "light" | "dark" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

/** Current theme preference. Hydration-safe: the server render assumes "system". */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system" as const)
  const resolvedTheme = useSyncExternalStore(subscribe, readResolved, () => undefined)
  return { theme, resolvedTheme, setTheme }
}
