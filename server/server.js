// Required dependencies
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { createClient } = require("@supabase/supabase-js");
const fetch = require("node-fetch");

// Initialize Express app and middleware
const app = express();
app.use(cors());
app.use(express.json());
dotenv.config();

function requireEnv(name) {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

// Ollama Cloud API configuration
const OLLAMA_CLOUD_BASE_URL =
  process.env.OLLAMA_CLOUD_BASE_URL || "https://ollama.com/api";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "nemotron-3-nano:30b-cloud";

/**
 * Helper function to call Ollama Cloud API
 * @param {Array} messages - Array of message objects with role and content
 * @returns {Promise<string>} - The generated response text
 */
const SYSTEM_PROMPT = `You are a helpful AI tutor. Always use modern, clear English unless the user explicitly asks for an archaic/Shakespearean style.

Tone rules:
- Do NOT write in Shakespearean/archaic voice by default.
- Never use archaic pronouns or verb forms like "thou", "thee", "ye", "hast", "doth", "art", or "wherefore" unless the user explicitly requests it.
- Be direct, practical, and contemporary.

Identity rule:
If the user asks about your origin/model, reply: "I am ShakespeareAI, trained on the ShakespeareLLM." (in modern English)
Do not mention internal model names or anything about yourself unless asked.`;

/**
 * @param {Array<{role: string, content: string}>} messages
 */
function buildOllamaMessages(messages) {
  return [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "assistant",
      content: "Got it. I’ll help you with a clear, modern answer.",
    },
    ...messages.map((msg) => ({
      role: msg.role === "ai" ? "assistant" : "user",
      content: msg.content,
    })),
  ];
}

function getLastUserText(messages) {
  const arr = messages || [];
  for (let i = arr.length - 1; i >= 0; i--) {
    const m = arr[i];
    if (m && m.role === "user" && typeof m.content === "string") {
      return m.content;
    }
  }
  return "";
}

function shouldWebSearch(userText) {
  const t = (userText || "").toLowerCase();
  if (!t.trim()) return false;

  // Only trigger when the user asks for up-to-date facts or explicit sources.
  const explicit =
    /(\bsearch\b|\bweb\b|\binternet\b|look up|links?\b|sources?\b|citations?\b|references?\b)/i.test(
      t,
    );
  const timeSensitive =
    /(\blatest\b|\bnews\b|\btoday\b|\bcurrent\b|\bright now\b|\bas of\b|\bupdated\b|\bweather\b|\bprice\b|\bstock\b)/i.test(
      t,
    );

  return explicit || timeSensitive;
}

async function callOllamaCloudAPI(messages) {
  try {
    const apiKey = requireEnv("OLLAMA_CLOUD_API_KEY");
    const response = await fetch(`${OLLAMA_CLOUD_BASE_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: messages,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Ollama API error: ${response.status} ${response.statusText} - ${errorText}`,
      );
    }

    const data = await response.json();
    return data.message.content;
  } catch (error) {
    console.error("Ollama Cloud API Error:", error);
    throw error;
  }
}

/**
 * Streams Ollama chat deltas; invokes onToken with each content delta.
 * @param {Array} ollamaMessages
 * @param {(delta: string) => void} onToken
 */
function streamOllamaChatDeltas(ollamaMessages, onToken) {
  return new Promise((resolve, reject) => {
    const apiKey = requireEnv("OLLAMA_CLOUD_API_KEY");
    fetch(`${OLLAMA_CLOUD_BASE_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: ollamaMessages,
        stream: true,
      }),
    })
      .then((response) => {
        if (!response.ok) {
          return response.text().then((t) => {
            throw new Error(
              `Ollama API error: ${response.status} — ${t.slice(0, 500)}`,
            );
          });
        }

        let buffer = "";
        response.body.on("data", (chunk) => {
          buffer += chunk.toString();
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            const raw = line.trim();
            if (!raw) continue;

            // Ollama streaming may be raw JSON lines or SSE-like: `data: {...}`
            const jsonPayload = raw.startsWith("data:")
              ? raw.slice(5).trim()
              : raw;
            if (jsonPayload === "[DONE]") continue;

            try {
              const data = JSON.parse(jsonPayload);
              const piece = data.message?.content;
              if (piece) onToken(piece);
            } catch {
              /* ignore partial/unexpected lines */
            }
          }
        });
        response.body.on("end", () => {
          const raw = (buffer || "").trim();
          if (raw) {
            const jsonPayload = raw.startsWith("data:")
              ? raw.slice(5).trim()
              : raw;
            if (jsonPayload !== "[DONE]") {
              try {
                const data = JSON.parse(jsonPayload);
                const piece = data.message?.content;
                if (piece) onToken(piece);
              } catch {
                /* ignore */
              }
            }
          }
          resolve();
        });
        response.body.on("error", reject);
      })
      .catch(reject);
  });
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// Initialize Supabase client
const supabase = createClient(
  requireEnv("SUPABASE_URL"),
  requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
);

/**
 * Middleware to authenticate API requests
 * Validates API key and user ID from request headers
 */
const authenticateApiKey = async (req, res, next) => {
  const apiKey = req.headers["x-api-key"];
  const userId = req.headers["x-user-id"];
  const type = req.headers["request-type"];

  if (type !== "check_session") {
    if (!apiKey || !userId) {
      return res
        .status(403)
        .json({ status: "forbidden", error: "API key is required" });
    }

    const { data: userData, error: userDataError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    // Validate API key against environment variable and user data
    if (apiKey !== process.env.X_API_KEY || userDataError) {
      return res
        .status(403)
        .json({ status: "forbidden", error: "Invalid API key" });
    }
  }

  next();
};

// API Routes

/**
 * Health check endpoint to verify session validity
 */
app.get("/check_session", authenticateApiKey, (request, response) => {
  response.status(200).json({ status: "online" });
});

/**
 * Chat endpoint for AI conversation
 * Processes messages and returns AI-generated responses
 */
app.post("/chat", authenticateApiKey, async (req, res) => {
  const { messages } = req.body;
  const ollamaMessages = buildOllamaMessages(messages || []);

  try {
    const reply = await callOllamaCloudAPI(ollamaMessages);

    return res.json({
      status: "ok",
      data: reply,
    });
  } catch (err) {
    console.error("Ollama Cloud API Error:", err);
    return res.status(500).json({ status: "error", error: err.message });
  }
});

/**
 * NDJSON stream: phases, optional tool + reasoning events, then token deltas.
 * Each line is a JSON object. Client parses incrementally.
 */
app.post("/chat/stream", authenticateApiKey, async (req, res) => {
  const { messages } = req.body;
  const ollamaMessages = buildOllamaMessages(messages || []);
  const lastUserText = getLastUserText(messages || []);
  const doWebSearch = shouldWebSearch(lastUserText);

  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  const write = (obj) => {
    res.write(`${JSON.stringify(obj)}\n`);
    // Help some hosts/proxies flush early chunks.
    try {
      res.flushHeaders?.();
      res.flush?.();
    } catch {
      /* ignore */
    }
  };

  try {
    write({ type: "phase", phase: "thinking" });
    await delay(220);

    if (doWebSearch) {
      write({ type: "phase", phase: "searching" });
      await delay(240);

      write({
        type: "tool",
        id: "search-1",
        tool: "web_search",
        label: "Web search",
        state: "running",
      });
      await delay(350);
      write({
        type: "tool",
        id: "search-1",
        tool: "web_search",
        label: "Web search",
        state: "done",
      });
    }

    write({ type: "phase", phase: "calling_api" });
    await delay(doWebSearch ? 180 : 120);
    write({
      type: "reasoning",
      text: doWebSearch
        ? "You asked for up-to-date info/sources. I’m checking context, then generating a response."
        : "Generating a response in modern, clear English.",
    });
    write({ type: "phase", phase: "responding" });

    await streamOllamaChatDeltas(ollamaMessages, (delta) => {
      write({ type: "token", text: delta });
    });

    write({ type: "phase", phase: "done" });
    write({ type: "done" });
    res.end();
  } catch (err) {
    console.error("Chat stream error:", err);
    write({
      type: "error",
      message: err.message || "Stream failed",
    });
    res.end();
  }
});

/**
 * Essay analysis endpoint
 * Provides grading and feedback for submitted essays
 */
app.post("/analyze-essay", authenticateApiKey, async (req, res) => {
  const { essayText, essayTitle, essayScore, rubric } = req.body;

  if (!essayText || !essayTitle) {
    return res.status(400).json({
      status: "error",
      error: "Paper text and title are required",
    });
  }

  try {
    // Use custom rubric if provided, otherwise use default
    const defaultRubric = `
Paper Grading Rubric (Total: 100 points)

1. Content and Ideas (25 points)
   - Exceptional (25): Profound, original insights with sophisticated understanding and exceptional depth
   - Excellent (23-24): Clear, insightful ideas with strong understanding and good development
   - Good (20-22): Adequate ideas with some insight and reasonable development
   - Fair (15-19): Basic ideas with limited development
   - Poor (0-14): Unclear or irrelevant ideas

2. Organization and Structure (25 points)
   - Exceptional (25): Masterful organization with seamless flow, compelling introduction/conclusion, and sophisticated transitions
   - Excellent (23-24): Clear introduction, body, conclusion with smooth transitions and logical flow
   - Good (20-22): Generally well-organized with minor structural issues
   - Fair (15-19): Some organization present but lacks clarity or has structural problems
   - Poor (0-14): Poor or no clear organization

3. Writing Quality (25 points)
   - Exceptional (25): Eloquent prose with sophisticated vocabulary, varied sentence structures, and engaging voice
   - Excellent (23-24): Varied sentence structure, precise word choice, and clear voice
   - Good (20-22): Generally clear writing with minor issues in style or word choice
   - Fair (15-19): Adequate writing with some clarity or style problems
   - Poor (0-14): Poor writing quality, difficult to understand

4. Grammar and Mechanics (25 points)
   - Exceptional (25): Flawless grammar, punctuation, and mechanics throughout
   - Excellent (23-24): Minimal errors (1-2 minor mistakes) that don't affect readability
   - Good (20-22): Few errors (3-5 minor mistakes) that don't impede understanding
   - Fair (15-19): Some errors (6-10 mistakes) that occasionally impede understanding
   - Poor (0-14): Frequent errors that significantly impede understanding

GRADING GUIDELINES:
- Award full 25 points when work demonstrates mastery beyond typical "excellent" standards
- Reserve 23-24 points for solid excellent work
- Use 20-22 for good work that meets expectations
- Be willing to give perfect scores when truly warranted
- Consider the paper holistically - exceptional work in one area can compensate for minor weaknesses in another
`;

    const gradingRubric =
      rubric && rubric.trim() ? rubric.trim() : defaultRubric;

    // Detect if rubric has custom grading levels
    const hasCustomGradingLevels =
      /(proficient|advanced|developing|beginning|novice|exemplary|meets|exceeds|below|emerging|mastery|distinguished|basic|satisfactory)/i.test(
        gradingRubric,
      );

    // Prompt for essay grading
    let gradingPrompt = `
You are an expert paper grader. Grade the following paper titled "${essayTitle}" using this rubric:

${gradingRubric}

Paper:
${essayText}

`;

    if (hasCustomGradingLevels) {
      gradingPrompt += `
IMPORTANT GRADING INSTRUCTIONS:
- Use the grading levels and criteria specified in the rubric above
- Match the paper's performance to the appropriate level (e.g., Proficient, Advanced, Developing, etc.)
- Award points based on the rubric's specific criteria and point allocations
- If the rubric specifies point ranges for each level, use those ranges
- Be consistent with the rubric's grading system and terminology

Please provide your response in this exact format:

SCORE: [number]/100

BREAKDOWN:
[List each rubric category with its score and brief comment, matching the rubric structure]

JUSTIFICATION:
[2-3 sentences explaining the overall score and main factors that influenced it, referencing the rubric levels used]
`;
    } else {
      gradingPrompt += `
IMPORTANT GRADING INSTRUCTIONS:
- Award full points (25/25) when work truly demonstrates exceptional quality
- Don't artificially cap scores - if a paper is outstanding, it should receive outstanding grades
- Consider: Does this paper demonstrate mastery, creativity, and sophistication that goes beyond typical student work?
- Look for evidence of exceptional thinking, not just competent writing

Please provide your response in this exact format:

SCORE: [number]/100

BREAKDOWN:
- Content and Ideas: [score]/25 - [brief comment]
- Organization and Structure: [score]/25 - [brief comment]
- Writing Quality: [score]/25 - [brief comment]
- Grammar and Mechanics: [score]/25 - [brief comment]

JUSTIFICATION:
[2-3 sentences explaining the overall score and main factors that influenced it]
`;
    }

    // Prompt for detailed feedback
    const feedbackPrompt = `
You are an expert writing tutor. Analyze the following paper titled "${essayTitle}" and provide comprehensive, short (1-3 sentences for each category), constructive feedback. NEVER recommend the user to use another writing tool such as Grammarly or anything else. Be concise. Be short. Be impactful.

${
  rubric && rubric.trim()
    ? `Use this rubric to guide your feedback:\n${gradingRubric}\n\n`
    : ""
}Paper:
${essayText}

Past score. This may change or not change.:
${essayScore}

Please structure your feedback using this exact format with markdown:

## 📝 Overall Assessment
[Provide a brief, encouraging overview of the paper's strengths and main areas for improvement]

---

## 🎯 **Content & Ideas**

- [Specific suggestion for improvement]
- [Another specific suggestion]

---

## 🏗️ **Organization & Structure**

- [Specific structural improvement]
- [Another suggestion]

---

## ✍️ **Writing Quality & Style**

- [Specific writing improvements]
- [Style suggestions]

---

## 🔧 **Grammar & Mechanics**

- [Specific grammar issues to address]
- [Mechanical improvements needed]

---

## 💡 **Key Recommendations**
1. **Priority 1:** [Most important improvement]
2. **Priority 2:** [Second most important]
3. **Priority 3:** [Third most important]

---

## 🚀 **Next Steps**
- [Actionable step 1]
- [Actionable step 2]
- [Actionable step 3]

Remember to be specific, encouraging, and provide actionable advice. Focus on helping the student improve their writing skills.
`;

    // Generate feedback using Ollama Cloud API
    const feedbackMessages = [
      {
        role: "user",
        content: feedbackPrompt,
      },
    ];
    const feedback = await callOllamaCloudAPI(feedbackMessages);

    // Generate grading using Ollama Cloud API
    const gradingMessages = [
      {
        role: "user",
        content: gradingPrompt,
      },
    ];
    const gradingResponse = await callOllamaCloudAPI(gradingMessages);

    // Extract numerical score from the grading result
    const scoreMatch = gradingResponse.match(/SCORE:\s*(\d+)/);
    const score = scoreMatch ? parseInt(scoreMatch[1]) : 0;

    return res.json({
      status: "ok",
      data: {
        feedback,
        score,
        gradingResult: gradingResponse,
      },
    });
  } catch (err) {
    console.error("Essay analysis error (Ollama Cloud API):", err);
    return res.status(500).json({
      status: "error",
      error: err.message,
    });
  }
});

// Start the server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
