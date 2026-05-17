import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { ChatStatusIndicator } from "./ChatStatusIndicator";
import { ToolUsageBadges } from "./ToolUsageBadges";
import { ProcessDisclosure } from "./ProcessDisclosure";
import { ThinkingDots } from "./ThinkingDots";

/**
 * Live assistant area during a stream: status → tools → optional process → markdown + caret.
 */
export function StreamingAssistantPanel({
  phase,
  tools,
  reasoning,
  content,
  streaming,
  renderMarkdown,
  showDots,
  dotsLabel,
  className,
}) {
  const [renderedContent, setRenderedContent] = useState(content || "");

  const hasText = Boolean(content?.length);
  const showStatus =
    phase &&
    phase !== "idle" &&
    phase !== "done";

  // ReactMarkdown is expensive; throttling updates keeps token rendering smooth.
  useEffect(() => {
    if (!streaming) {
      setRenderedContent(content || "");
      return;
    }

    const t = setTimeout(() => setRenderedContent(content || ""), 35);
    return () => clearTimeout(t);
  }, [content, streaming]);

  return (
    <div
      className={cn(
        "space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all duration-300",
        "animate-in fade-in slide-in-from-bottom-2",
        className
      )}
    >
      <div className="text-gray-500 font-medium text-xs tracking-wider uppercase">
        Shakespeare
      </div>

      {showStatus ? <ChatStatusIndicator phase={phase} /> : null}

      <ToolUsageBadges tools={tools} />

      {reasoning ? <ProcessDisclosure text={reasoning} /> : null}

      {showDots && !hasText ? (
        <ThinkingDots label={dotsLabel} />
      ) : null}

      {(hasText || (phase === "responding" && streaming)) && (
        <div
          className={cn(
            "text-base leading-relaxed text-gray-800",
            "border-l-2 border-gray-300 pl-4",
            "prose prose-sm max-w-none"
          )}
        >
          {hasText ? renderMarkdown(renderedContent) : null}
          {streaming && phase === "responding" ? (
            <span
              className="ml-0.5 inline-block h-4 w-0.5 animate-pulse rounded-sm bg-gray-400 align-middle"
              aria-hidden
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
