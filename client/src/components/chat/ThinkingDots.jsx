import { cn } from "@/lib/utils";

/**
 * Pulsing dot row — used while waiting before tokens arrive.
 */
export function ThinkingDots({ className, label }) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 text-gray-500 animate-in fade-in duration-300",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <span className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-2 w-2 rounded-full bg-gray-400 [animation:chat-bounce-dots_1.2s_ease-in-out_infinite]"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </span>
      {label ? (
        <span className="text-sm font-medium tracking-wide">{label}</span>
      ) : null}
    </div>
  );
}
