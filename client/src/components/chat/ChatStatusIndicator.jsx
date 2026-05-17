import { cn } from "@/lib/utils";
import {
  Loader2,
  Search,
  Cpu,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

const PHASE_COPY = {
  idle: "",
  thinking: "Thinking…",
  searching: "Searching…",
  calling_api: "Calling API…",
  responding: "Generating response…",
  done: "Done",
};

const PHASE_ICON = {
  idle: null,
  thinking: Loader2,
  searching: Search,
  calling_api: Cpu,
  responding: Sparkles,
  done: CheckCircle2,
};

/**
 * Compact status line above the assistant bubble during a turn.
 * @param {{ phase: import('@/lib/chatStream').ChatPhase; className?: string }} props
 */
export function ChatStatusIndicator({ phase, className }) {
  if (!phase || phase === "idle" || phase === "done") return null;

  const label = PHASE_COPY[phase] ?? phase;
  const Icon = PHASE_ICON[phase] ?? Loader2;
  const spin = phase === "thinking" || phase === "calling_api";

  return (
    <div
      className={cn(
        "flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500",
        "animate-in slide-in-from-top-1 fade-in duration-200",
        className
      )}
    >
      <Icon
        className={cn(
          "h-3.5 w-3.5 shrink-0 text-gray-600",
          spin && "motion-safe:animate-spin"
        )}
        aria-hidden
      />
      <span>{label}</span>
    </div>
  );
}
