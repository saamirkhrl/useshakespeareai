import { useEffect } from "react";
import { applyThemeToDocument, getStoredTheme } from "@/lib/themeStorage";

/**
 * Applies saved theme on load and listens for same-tab updates.
 */
export default function ThemeSync() {
  useEffect(() => {
    applyThemeToDocument(getStoredTheme());

    const mq =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => {
      if (getStoredTheme() === "system") applyThemeToDocument("system");
    };
    mq?.addEventListener?.("change", onScheme);

    const onStorage = (e) => {
      if (e.key === "shakespeare-theme" && e.newValue) {
        applyThemeToDocument(
          e.newValue === "dark" || e.newValue === "light" || e.newValue === "system"
            ? e.newValue
            : "system",
        );
      }
    };
    window.addEventListener("storage", onStorage);

    const onCustom = () => applyThemeToDocument(getStoredTheme());
    window.addEventListener("shakespeare-theme-change", onCustom);

    return () => {
      mq?.removeEventListener?.("change", onScheme);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("shakespeare-theme-change", onCustom);
    };
  }, []);

  return null;
}
