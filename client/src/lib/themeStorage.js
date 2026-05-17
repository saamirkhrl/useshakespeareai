const KEY = "shakespeare-theme";

/** @returns {"light" | "dark" | "system"} */
export function getStoredTheme() {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "dark" || v === "light" || v === "system") return v;
  } catch {
    /* ignore */
  }
  return "system";
}

/** @param {"light" | "dark" | "system"} mode */
export function setStoredTheme(mode) {
  localStorage.setItem(KEY, mode);
}

export function applyThemeToDocument(mode) {
  const root = document.documentElement;
  if (mode === "dark") {
    root.classList.add("dark");
    return;
  }
  if (mode === "light") {
    root.classList.remove("dark");
    return;
  }
  const prefersDark =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.classList.toggle("dark", prefersDark);
}
