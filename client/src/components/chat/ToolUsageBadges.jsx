import { cn } from "@/lib/utils";
import { Globe, Terminal, Database, Wrench } from "lucide-react";

const ICONS = {
  web_search: Globe,
  code_execution: Terminal,
  database: Database,
  default: Wrench,
};

/**
 * @param {{ tools: Array<{ id: string; tool: string; label: string; state: string }> }} props
 */
export function ToolUsageBadges({ tools, className }) {
  if (!tools?.length) return null;

  return (
    <div
      className={cn(
        "flex flex-wrap gap-2 animate-in fade-in slide-in-from-bottom-1 duration-300",
        className
      )}
    >
      {tools.map((t) => {
        const Icon = ICONS[t.tool] ?? ICONS.default;
        const running = t.state === "running" || t.state === "active";
        const done = t.state === "done";

        return (
          <span
            key={t.id}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all duration-300",
              running &&
                "border-gray-400 bg-gray-100 text-gray-800",
              done &&
                "border-gray-200 bg-gray-50 text-gray-500",
              !running &&
                !done &&
                "border-gray-200 bg-white text-gray-600"
            )}
          >
            <Icon
              className={cn(
                "h-3 w-3",
                running && "motion-safe:animate-pulse"
              )}
            />
            {t.label || t.tool}
            {running && (
              <span className="ml-0.5 h-1 w-1 rounded-full bg-gray-600 motion-safe:animate-ping" />
            )}
            {done && (
              <span className="text-[10px] text-emerald-600">✓</span>
            )}
          </span>
        );
      })}
    </div>
  );
}
