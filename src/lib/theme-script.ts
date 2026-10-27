// Plain (non-client) module so the server-rendered layout gets the real string.
export const THEME_STORAGE_KEY = "theme"
export const DARK_QUERY = "(prefers-color-scheme: dark)"

/**
 * Runs in <head> before first paint (see app/layout.tsx), so the page never
 * flashes the wrong theme. Must stay in sync with `applyTheme` in lib/theme.ts.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");var d=t==="dark"||(t!=="light"&&matchMedia("${DARK_QUERY}").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light"}catch(e){}})()`
