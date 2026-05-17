import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Collapsed-by-default reasoning / process panel ("View process").
 */
export function ProcessDisclosure({ text, className }) {
  const [open, setOpen] = useState(false);

  if (!text?.trim()) return null;

  return (
    <div
      className={cn(
        "rounded-lg border border-gray-200 bg-gray-50 overflow-hidden transition-all duration-300",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
        aria-expanded={open}
      >
        <span>View process</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 transition-transform duration-300",
            open && "rotate-180"
          )}
        />
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-out",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <pre className="whitespace-pre-wrap border-t border-gray-200 px-3 py-2 text-[11px] leading-relaxed text-gray-600 font-mono bg-white">
            {text}
          </pre>
        </div>
      </div>
    </div>
  );
}
