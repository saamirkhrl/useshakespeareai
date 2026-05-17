/**
 * NDJSON chat stream protocol (application/x-ndjson).
 * Each line is one JSON object emitted by POST /chat/stream.
 */

/** @typedef {'idle' | 'thinking' | 'searching' | 'calling_api' | 'responding' | 'done'} ChatPhase */

/**
 * @param {Response} response
 * @param {{
 *   onPhase?: (phase: ChatPhase) => void;
 *   onTool?: (evt: { id: string; tool: string; label: string; state: string }) => void;
 *   onReasoning?: (text: string) => void;
 *   onToken?: (text: string) => void;
 *   onDone?: () => void;
 *   onError?: (message: string) => void;
 * }} handlers
 * @returns {Promise<string>} accumulated assistant text
 */
export async function consumeNdjsonChatStream(response, handlers) {
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || `Request failed (${response.status})`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("No response body");
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let accumulated = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (value) {
        buffer += decoder.decode(value, { stream: true });
      }
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const raw = line.trim();
        if (!raw) continue;
        let obj;
        try {
          // Some proxies/stream formats send `data: { ... }` like SSE.
          const jsonPayload = raw.startsWith("data:") ? raw.slice(5).trim() : raw;
          if (jsonPayload === "[DONE]") continue;
          obj = JSON.parse(jsonPayload);
        } catch {
          continue;
        }
        switch (obj.type) {
          case "phase":
            handlers.onPhase?.(obj.phase);
            break;
          case "tool":
            handlers.onTool?.(obj);
            break;
          case "reasoning":
            handlers.onReasoning?.(obj.text ?? "");
            break;
          case "token": {
            const t = obj.text ?? "";
            accumulated += t;
            handlers.onToken?.(t);
            break;
          }
          case "done":
            handlers.onDone?.();
            break;
          case "error":
            handlers.onError?.(obj.message ?? "Unknown stream error");
            break;
          default:
            break;
        }
      }

      if (done) break;
    }
  } finally {
    reader.releaseLock?.();
  }

  return accumulated;
}

export function getChatApiBase() {
  const base = import.meta.env.VITE_CHAT_API_BASE?.replace(/\/$/, "");
  if (!base) {
    throw new Error(
      "VITE_CHAT_API_BASE is not set. Copy client/.env.example to client/.env and configure it.",
    );
  }
  return base;
}
