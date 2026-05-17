import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Inline web-search indicator — no card/box, matches chat message rail.
 */
export function WebSearchInlineAnimation({ className }) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 border-l-2 border-gray-300 pl-4 py-0.5",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center">
        <span
          className="absolute inset-0 rounded-full bg-gradient-to-br from-sky-200/80 via-indigo-200/60 to-violet-200/80 opacity-70 motion-safe:animate-[web-search-orbit_2.2s_ease-in-out_infinite]"
          aria-hidden
        />
        <span
          className="absolute inset-[3px] rounded-full bg-gray-50 motion-safe:animate-[web-search-pulse_1.8s_ease-in-out_infinite]"
          aria-hidden
        />
        <Search
          className="relative h-4 w-4 text-gray-700 motion-safe:animate-[web-search-icon_1.6s_ease-in-out_infinite]"
          strokeWidth={2}
          aria-hidden
        />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium tracking-tight">
          <span className="inline bg-gradient-to-r from-gray-500 via-gray-900 to-gray-500 bg-[length:200%_100%] bg-clip-text text-transparent motion-safe:animate-[web-search-text_2.5s_linear_infinite]">
            Searching the web
          </span>
          <span className="ml-1 inline-flex gap-1 align-middle">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="inline-block h-1 w-1 rounded-full bg-gray-400 motion-safe:animate-[chat-bounce-dots_1.2s_ease-in-out_infinite]"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
        </p>
        <p className="mt-0.5 text-xs text-gray-400">
          Finding fresh sources…
        </p>
      </div>
    </div>
  );
}
