import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
  forwardRef,
} from "react";
import { useParams, useNavigate } from "react-router";
import supabase from "../supabaseClient";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import { Link } from "react-router";
import Sidebar from "@/components/Sidebar";
import { WebSearchInlineAnimation } from "@/components/chat/WebSearchInlineAnimation";
import {
  consumeNdjsonChatStream,
  getChatApiBase,
} from "@/lib/chatStream";

function isUserNearBottom(container, threshold = 100) {
  if (!container) return false;
  return (
    container.scrollHeight - container.scrollTop - container.clientHeight <
    threshold
  );
}

const WAIT_COPY = {
  thinking: [
    "Thinking",
    "Pondering",
    "Wondering",
    "Considering",
    "Mapping it out",
    "Sketching a plan",
    "Reading between the lines",
    "Rewriting for clarity",
    "Tuning the response",
    "Curating the best answer",
    "Weighing options",
    "Putting it together",
    "Fine-tuning wording",
    "Balancing tone and detail",
    "Drafting an explanation",
    "Polishing the phrasing",
    "Fact-checking mentally",
    "Organizing the ideas",
    "Chasing down the right angle",
    "Finding the cleanest structure",
    "Designing a better response",
    "Making it make sense",
    "Smoothing out the flow",
    "Drafting the final text",
    "Scanning for gaps",
    "Summoning context",
    "Synthesizing thoughts",
    "Turning thoughts into words",
    "Building a solid answer",
    "Trying a better approach",
    "Checking consistency",
    "Revising the draft",
    "Forming the next sentence",
    "Stitching the pieces",
    "Honing the response",
    "Improving the delivery",
    "Making the answer crisp",
    "Wondering what matters most",
    "Thinking through it",
    "Just a moment…",
  ],
};

function shouldWebSearchExpected(userText) {
  const t = (userText || "").toLowerCase();
  if (!t.trim()) return false;

  const explicit = /(\bsearch\b|\bweb\b|\binternet\b|look up|links?\b|sources?\b|citations?\b|references?\b)/i.test(
    t
  );
  const timeSensitive = /(\blatest\b|\bnews\b|\btoday\b|\bcurrent\b|\bright now\b|\bas of\b|\bupdated\b|\bweather\b|\bprice\b|\bstock\b)/i.test(
    t
  );

  return explicit || timeSensitive;
}

const FUN_WAIT_WORDS = WAIT_COPY.thinking;

// Memoized Message component
const MessageComponent = React.memo(
  ({ message, userData, renderMarkdownMessage }) => (
    <div
      className={`space-y-2 transition-opacity duration-300 ${message.role === "user" ? "flex justify-end" : ""}`}
    >
      {message.role === "ai" ? (
        <div className="animate-in fade-in slide-in-from-bottom-1 duration-300">
          <div className="text-gray-500 font-medium text-xs tracking-wider uppercase mb-2">
            Shakespeare
          </div>
          <div className="text-base leading-relaxed border-l-2 border-gray-300 pl-4 text-gray-800 prose prose-sm max-w-none">
            {renderMarkdownMessage(message.content)}
          </div>
        </div>
      ) : (
        <div className="max-w-[min(100%,42rem)] animate-in fade-in slide-in-from-bottom-1 duration-300">
          <div className="text-gray-500 font-medium text-xs tracking-wider uppercase mb-2 text-right">
            {userData.first_name}
          </div>
          <div className="rounded-2xl rounded-tr-md bg-white border border-gray-200 shadow-sm px-4 py-3 text-base leading-relaxed text-gray-800">
            {message.content}
          </div>
        </div>
      )}
    </div>
  )
);

// Chat input
const ChatInput = React.memo(
  forwardRef(
    ({ text, setText, onSubmit, disabled, streamActive }, ref) => {
      const handleKeyPress = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          if (ref && ref.current) {
            ref.current.blur();
          }
          onSubmit(e);

          // Scroll to bottom after keyboard disappears on mobile
          setTimeout(() => {
            const container = document.querySelector(
              "[data-messages-container]"
            );
            if (container) {
              container.scrollTop = container.scrollHeight;
            }
          }, 300);
        }
      };

      return (
        <div className="p-4 sm:p-6 bg-white border-t border-gray-200">
          <div className="max-w-4xl mx-auto">
            <form
              onSubmit={(e) => {
                onSubmit(e);
                setTimeout(() => {
                  const container = document.querySelector(
                    "[data-messages-container]"
                  );
                  if (container) {
                    container.scrollTop = container.scrollHeight;
                  }
                }, 300);
              }}
              className="flex gap-3 sm:gap-4"
            >
              <input
                ref={ref}
                type="text"
                autoFocus={true}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                disabled={disabled}
                className="flex-1 px-4 py-3 sm:py-3.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base placeholder-gray-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed bg-white shadow-sm text-gray-900"
              />
              <button
                type="submit"
                disabled={disabled}
                className={`px-4 sm:px-6 py-3 sm:py-3.5 font-medium text-sm sm:text-base rounded-xl transition-all duration-200 shadow-sm flex-shrink-0 ${
                  disabled
                    ? "cursor-not-allowed bg-gray-300 text-gray-500"
                    : "cursor-pointer bg-gray-900 hover:bg-gray-800 text-white hover:shadow-md"
                }`}
              >
                {streamActive ? "Sending…" : "Send"}
              </button>
            </form>
            <div className="flex justify-center mt-3">
              <p className="text-xs text-gray-400 text-center">
                ShakespeareAI can make mistakes. Check important info.
              </p>
            </div>
          </div>
        </div>
      );
    }
  )
);

function Chat() {
  document.title = "Chat";
  const navigate = useNavigate();
  const { uid } = useParams();

  const chatInputRef = useRef(null);
  const messagesContainerRef = useRef(null);

  const [text, setText] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [msgLoading, setMsgLoading] = useState(false);
  const [conversationInformation, setConversationInformation] = useState(null);
  /** @type {import('@/lib/chatStream').ChatPhase} */
  const [streamPhase, setStreamPhase] = useState("idle");
  const [streamActive, setStreamActive] = useState(false);
  const [streamContent, setStreamContent] = useState("");
  const [streamTools, setStreamTools] = useState([]);
  const [streamAllowTools, setStreamAllowTools] = useState(false);
  const [renderedStreamContent, setRenderedStreamContent] = useState("");
  const [waitingWordIndex, setWaitingWordIndex] = useState(0);
  const streamStartedAtRef = useRef(0);
  const initialScrollDone = useRef(false);
  const shouldScrollToBottom = useRef(false);
  const [conversations, setConversations] = useState([]);

  useEffect(() => {
    document.body.classList.add("no-scroll");

    return () => {
      document.body.classList.remove("no-scroll");
    };
  }, []);

  useEffect(() => {
    if (!streamActive && !msgLoading && chatInputRef.current) {
      chatInputRef.current.focus();
    }
  }, [streamActive, msgLoading]);

  const markdownComponents = useMemo(
    () => ({
      code({ inline, className, children, ...props }) {
        const match = /language-(\w+)/.exec(className || "");
        return !inline && match ? (
          <div className="relative">
            <div className="absolute top-2 right-2 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
              {match[1]}
            </div>
            <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
              <code className={className} {...props}>
                {children}
              </code>
            </pre>
          </div>
        ) : (
          <code
            className="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono"
            {...props}
          >
            {children}
          </code>
        );
      },
      blockquote({ children }) {
        return (
          <blockquote className="border-l-4 border-blue-500 pl-4 py-2 bg-blue-50 italic text-gray-700 my-4">
            {children}
          </blockquote>
        );
      },
      table({ children }) {
        return (
          <div className="overflow-x-auto my-4">
            <table className="min-w-full border border-gray-300">
              {children}
            </table>
          </div>
        );
      },
      th({ children }) {
        return (
          <th className="border border-gray-300 bg-gray-100 px-4 py-2 text-left font-semibold">
            {children}
          </th>
        );
      },
      td({ children }) {
        return (
          <td className="border border-gray-300 px-4 py-2">{children}</td>
        );
      },
      ul({ children }) {
        return (
          <ul className="list-disc list-inside space-y-1 my-3">{children}</ul>
        );
      },
      ol({ children }) {
        return (
          <ol className="list-decimal list-inside space-y-1 my-3">
            {children}
          </ol>
        );
      },
      li({ children }) {
        return <li className="ml-4">{children}</li>;
      },
      h1({ children }) {
        return (
          <h1 className="text-2xl font-bold mt-6 mb-4 text-gray-900">
            {children}
          </h1>
        );
      },
      h2({ children }) {
        return (
          <h2 className="text-xl font-bold mt-5 mb-3 text-gray-900">
            {children}
          </h2>
        );
      },
      h3({ children }) {
        return (
          <h3 className="text-lg font-bold mt-4 mb-2 text-gray-900">
            {children}
          </h3>
        );
      },
      p({ children }) {
        return <p className="mb-3 leading-relaxed">{children}</p>;
      },
      a({ href, children }) {
        return (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 underline"
          >
            {children}
          </a>
        );
      },
      strong({ children }) {
        return (
          <strong className="font-semibold text-gray-900">{children}</strong>
        );
      },
      em({ children }) {
        return <em className="italic text-gray-700">{children}</em>;
      },
    }),
    []
  );

  const renderMarkdownMessage = useCallback(
    (content) => (
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeHighlight]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    ),
    [markdownComponents]
  );

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      initialScrollDone.current = false;
      shouldScrollToBottom.current = false;

      const { data: session } = await supabase.auth.getSession();
      const user_id = session?.session?.user?.id;

      const { data: conversationsData, error: conversationsError } =
        await supabase
          .from("conversations")
          .select("*")
          .eq("user_id", user_id)
          .order("created_at", { ascending: false });

      if (conversationsError) {
        setConversations([]);
      } else {
        setConversations(conversationsData || []);

        const currentConversation = conversationsData?.find(
          (conv) => conv.id === uid
        );
        setConversationInformation(currentConversation);
      }

      const { data: userDataResult } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user_id)
        .single();

      setUserData({
        user_id,
        first_name: userDataResult?.first_name,
        last_name: userDataResult?.last_name,
      });

      const { data: messagesData } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", uid)
        .order("timestamp");
      setMessages(messagesData || []);

      setLoading(false);
    }
    fetchData();
  }, [uid]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!loading && container && !initialScrollDone.current) {
      setTimeout(() => {
        container.scrollTop = container.scrollHeight;
        initialScrollDone.current = true;
      }, 200);
    }
  }, [loading, messages]);

  // Scroll to bottom when new messages are added
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container || loading) return;

    if (shouldScrollToBottom.current) {
      setTimeout(() => {
        container.scrollTop = container.scrollHeight;
        shouldScrollToBottom.current = false;
      }, 100);
    }
  }, [messages, loading]);

  // Scroll during stream / loading
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    if (streamActive || msgLoading) {
      if (isUserNearBottom(container)) {
        setTimeout(() => {
          container.scrollTop = container.scrollHeight;
        }, 50);
      }
    }
  }, [streamContent, streamPhase, streamTools, msgLoading, streamActive]);

  const persistAssistantMessage = useCallback(
    async (responseContent) => {
      const { data: botText, error: botTextError } = await supabase
        .from("messages")
        .insert({
          conversation_id: uid,
          user_id: userData.user_id,
          role: "ai",
          content: responseContent,
        })
        .select()
        .single();

      if (botTextError) {
        setMessages((prev) => [
          ...(prev || []),
          {
            id: Date.now(),
            conversation_id: uid,
            user_id: userData.user_id,
            role: "ai",
            content: responseContent,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...(prev || []),
          {
            id: botText.id,
            conversation_id: uid,
            user_id: userData.user_id,
            role: "ai",
            content: responseContent,
          },
        ]);
      }
    },
    [uid, userData]
  );

  const fetchAssistantNonStreaming = useCallback(
    async (payloadMessages) => {
      const res = await fetch(`${getChatApiBase()}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": import.meta.env.VITE_X_API_KEY,
          "X-User-ID": userData?.user_id ?? "",
        },
        body: JSON.stringify({ messages: payloadMessages }),
      });
      let responseContent = "Error when fetching. Please refresh and try again";
      if (res.ok) {
        try {
          const data = await res.json();
          if (data?.data) responseContent = data.data;
        } catch {
          /* ignore */
        }
      }
      return responseContent;
    },
    [userData]
  );

  const sendMessage = useCallback(
    async (e) => {
      e.preventDefault();
      const outgoingMessage = text.trim();
      if (!outgoingMessage) return;

      setMsgLoading(true);

      const fullConversation = messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));
      const payloadMessages = [
        ...fullConversation,
        { role: "user", content: outgoingMessage },
      ];

      let overallAbortTimer = null;
      let noTokenAbortTimer = null;

      try {
        const { data: userText, error: userTextError } = await supabase
          .from("messages")
          .insert({
            conversation_id: uid,
            user_id: userData.user_id,
            role: "user",
            content: outgoingMessage,
          })
          .select()
          .single();

        if (userTextError) {
          setMsgLoading(false);
          return;
        }

        shouldScrollToBottom.current = true;
        setMessages((prev) => [...(prev || []), userText]);

        setText("");

        setStreamActive(true);
        setStreamPhase("thinking");
        setStreamContent("");
        setStreamTools([]);
        setStreamAllowTools(shouldWebSearchExpected(outgoingMessage));
        setWaitingWordIndex(0);
        streamStartedAtRef.current = Date.now();
        setRenderedStreamContent("");
        let streamErr = null;

        const streamUrl = `${getChatApiBase()}/chat/stream`;
        const controller = new AbortController();
        overallAbortTimer = setTimeout(() => {
          controller.abort();
        }, 20000);

        let streamResponse = await fetch(streamUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-KEY": import.meta.env.VITE_X_API_KEY,
            "X-User-ID": userData.user_id,
          },
          signal: controller.signal,
          body: JSON.stringify({ messages: payloadMessages }),
        });

        let accumulated = "";
        let receivedToken = false;

        if (streamResponse.ok) {
          accumulated = await consumeNdjsonChatStream(streamResponse, {
            onPhase: (phase) => {
              setStreamPhase(phase);
              if (
                phase === "responding" &&
                !receivedToken &&
                !noTokenAbortTimer
              ) {
                noTokenAbortTimer = setTimeout(() => {
                  controller.abort();
                }, 6500);
              }
            },
            onTool: (evt) => {
              if (!shouldWebSearchExpected(outgoingMessage)) return;
              setStreamTools((prev) => {
                const idx = prev.findIndex((x) => x.id === evt.id);
                const row = {
                  id: evt.id,
                  tool: evt.tool,
                  label: evt.label,
                  state: evt.state,
                };
                if (idx === -1) return [...prev, row];
                const next = [...prev];
                next[idx] = row;
                return next;
              });
            },
            onToken: (t) => {
              if (!t) return;
              receivedToken = true;
              if (noTokenAbortTimer) {
                clearTimeout(noTokenAbortTimer);
                noTokenAbortTimer = null;
              }
              setStreamContent((prev) => prev + t);
            },
            onError: (m) => {
              streamErr = m;
            },
          });
        }

        if (!streamResponse.ok || streamErr) {
          setStreamPhase("responding");
          accumulated = await fetchAssistantNonStreaming(payloadMessages);
          setStreamContent(accumulated);
          setStreamPhase("done");
        }

        let finalText = (accumulated || "").trim();
        if (!finalText) {
          finalText = await fetchAssistantNonStreaming(payloadMessages);
        }

        // Keep the last streamed text visible while we persist to DB.
        // This avoids a visible "stop" if Supabase insert is slow.
        setStreamPhase("done");
        await persistAssistantMessage(finalText);
        setStreamActive(false);
        setStreamPhase("idle");
        setStreamContent("");
        setRenderedStreamContent("");
        setStreamTools([]);
      } catch {
        try {
          const fallback = await fetchAssistantNonStreaming([
            ...fullConversation,
            { role: "user", content: outgoingMessage },
          ]);
          setStreamActive(false);
          setStreamPhase("idle");
          setStreamContent("");
          setStreamTools([]);
          await persistAssistantMessage(fallback);
        } catch {
          setStreamActive(false);
          setStreamPhase("idle");
          setStreamContent("");
          setStreamTools([]);
          await persistAssistantMessage(
            "Error when fetching. Please refresh and try again"
          );
        }
      } finally {
        if (overallAbortTimer) clearTimeout(overallAbortTimer);
        if (noTokenAbortTimer) clearTimeout(noTokenAbortTimer);
        setMsgLoading(false);
      }
    },
    [
      text,
      messages,
      uid,
      userData,
      persistAssistantMessage,
      fetchAssistantNonStreaming,
    ]
  );

  const inputDisabled = useMemo(
    () => msgLoading || streamActive,
    [msgLoading, streamActive]
  );

  // Throttle markdown rendering while streaming for a smoother feel.
  useEffect(() => {
    if (!streamActive) {
      setRenderedStreamContent("");
      return;
    }
    const t = setTimeout(() => {
      setRenderedStreamContent(streamContent);
    }, 35);
    return () => clearTimeout(t);
  }, [streamActive, streamContent]);

  // Claude-like rotating waiting label while no tokens have arrived yet.
  useEffect(() => {
    if (!streamActive) return;
    if (streamContent.length > 0) return;

    const id = setInterval(() => {
      const elapsed = Date.now() - streamStartedAtRef.current;
      if (elapsed < 2000) return;
      setWaitingWordIndex(
        (i) => (i + 1) % (FUN_WAIT_WORDS.length || 1)
      );
    }, 1100);

    return () => clearInterval(id);
  }, [streamActive, streamContent.length]);

  const handleConversationDeleted = (deletedConversationId) => {
    setConversations((prevConversations) =>
      prevConversations.filter((conv) => conv.id !== deletedConversationId)
    );
  };

  const handleConversationCreated = (newConversation) => {
    setConversations((prevConversations) => [
      ...prevConversations,
      newConversation,
    ]);
  };

  const waitingLabel = FUN_WAIT_WORDS[waitingWordIndex] ?? FUN_WAIT_WORDS[0];

  const showWebSearchAnimation =
    streamActive &&
    streamAllowTools &&
    (streamPhase === "searching" ||
      streamTools.some(
        (t) =>
          t.tool === "web_search" &&
          (t.state === "running" || t.state === "active")
      ));

  return (
    <div className="h-screen overflow-hidden flex bg-gray-50 text-gray-900">
      {loading ? (
        <div className="flex items-center justify-center h-screen w-full">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-2 border-gray-900 border-t-transparent mb-4"></div>
            <p className="text-lg font-light text-gray-600">Loading...</p>
          </div>
        </div>
      ) : userData ? (
        <>
          <div className="hidden lg:block">
            <Sidebar
              conversations={conversations}
              currentConversationId={conversationInformation?.id}
              userData={userData}
              onConversationDeleted={handleConversationDeleted}
              onConversationCreated={handleConversationCreated}
            />
          </div>

          <div className="flex-1 flex flex-col min-w-0">
            <header className="relative z-10 px-4 py-4 sm:py-6 sm:px-6 lg:px-8">
              <div className="max-w-7xl mx-auto flex items-center justify-between">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <span className="text-lg sm:text-2xl font-semibold text-gray-900 truncate">
                    {conversationInformation?.title}
                  </span>
                </div>

                <Link to={"/dashboard"}>
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    className="cursor-pointer flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200 shadow-sm flex-shrink-0"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                    <span className="hidden sm:inline">Dashboard</span>
                  </button>
                </Link>
              </div>
            </header>

            <div
              ref={messagesContainerRef}
              data-messages-container
              className="flex-1 overflow-y-auto overscroll-contain bg-gray-50 pb-48"
            >
              <div className="p-4 sm:p-6 max-w-4xl mx-auto">
                {messages.length === 0 && !streamActive ? (
                  <div className="h-full flex items-center justify-center py-20">
                    <div className="text-center max-w-sm animate-in fade-in duration-500">
                      <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                        <svg
                          className="w-8 h-8 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                          />
                        </svg>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        Start the conversation
                      </h3>
                      <p className="text-gray-600">
                        Send a message to begin chatting with Shakespeare
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6 sm:space-y-8">
                    {messages.map((message) => (
                      <MessageComponent
                        key={message.id}
                        message={message}
                        userData={userData}
                        renderMarkdownMessage={renderMarkdownMessage}
                      />
                    ))}
                    {streamActive ? (
                      renderedStreamContent ? (
                        <MessageComponent
                          key="__stream_ai"
                          message={{
                            id: "__stream_ai",
                            role: "ai",
                            content: renderedStreamContent,
                          }}
                          userData={userData}
                          renderMarkdownMessage={renderMarkdownMessage}
                        />
                      ) : showWebSearchAnimation ? (
                        <WebSearchInlineAnimation />
                      ) : (
                        <div className="flex items-center space-x-3 border-l-2 border-gray-300 pl-4">
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-gray-400 animate-pulse rounded-full" />
                            <div
                              className="w-2 h-2 bg-gray-400 animate-pulse rounded-full"
                              style={{ animationDelay: "0.2s" }}
                            />
                            <div
                              className="w-2 h-2 bg-gray-400 animate-pulse rounded-full"
                              style={{ animationDelay: "0.4s" }}
                            />
                          </div>
                          <span className="text-gray-500 font-light text-sm">
                            {waitingLabel}…
                          </span>
                        </div>
                      )
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            <div className="fixed bottom-0 left-0 right-0 lg:left-64 z-30">
              <ChatInput
                ref={chatInputRef}
                text={text}
                setText={setText}
                onSubmit={sendMessage}
                disabled={inputDisabled}
                streamActive={streamActive}
              />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default Chat;
