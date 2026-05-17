/**
 * Build a Markdown export of a conversation.
 */
export function messagesToMarkdown(title, messages) {
  const lines = [`# ${title || "Chat"}`, "", `_Exported ${new Date().toISOString()}_`, ""];
  for (const m of messages || []) {
    const who = m.role === "ai" ? "Assistant" : "You";
    lines.push(`## ${who}`, "", (m.content || "").trim(), "");
  }
  return lines.join("\n");
}
