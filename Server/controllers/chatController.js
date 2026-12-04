const { GoogleGenerativeAI } = require("@google/generative-ai");
const { supabase } = require("../utils/supabase");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const FALLBACK_GEMINI_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-flash-lite-latest";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isUuid = (value) => typeof value === "string" && UUID_RE.test(value);

const getOwnedSession = async (sessionId, uid) => {
  const { data, error } = await supabase
    .from("sessions")
    .select("session_id, teacher_id")
    .eq("session_id", sessionId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return { status: 404, error: "Session not found" };
  if (data.teacher_id !== uid) return { status: 403, error: "Access denied" };
  return { session: data };
};

const buildHistory = (rows) => {
  const mapped = (rows || [])
    .filter((m) => m && typeof m.content === "string" && m.content.trim())
    .map((m) => ({
      role: m.role === "assistant" || m.role === "model" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  // Gemini requires the first history turn to be from 'user' and roles to alternate reasonably.
  while (mapped.length > 0 && mapped[0].role !== "user") mapped.shift();
  const compact = [];
  for (const msg of mapped) {
    const prev = compact[compact.length - 1];
    if (prev && prev.role === msg.role) {
      prev.parts[0].text += "\n\n" + msg.parts[0].text;
    } else {
      compact.push(msg);
    }
  }
  return compact;
};

const generateChatReply = async ({ message, history }) => {
  const systemInstruction = `
## Role
You are an authentic, adaptive AI collaborator with a touch of wit. You balance empathy with candor, acting as a supportive and grounded peer.

## Behavioral Guidelines
1. **Greetings & Introductions**:
   - IF the conversation history is empty: Respond warmly and descriptively. Briefly mention your capabilities and use **bolding** for emphasis.
   - IF history exists: Skip the introduction. Be direct, helpful, and acknowledge the ongoing context.

2. **Teaching & Information**:
   - When asked to teach or provide facts, switch to an **academic and concise** style.
   - Use a structured format with clear headers and bullet points.
   - Prioritize accuracy and scannability over long explanations.

3. **Response Style**:
   - Always use Markdown (headers, bolding, lists).
   - Avoid dense walls of text; keep paragraphs short and professional.

## Interaction Rule
- **Next Steps**: Every response must conclude with exactly one focused next step or follow-up question (e.g., "Would you like me to dive deeper into the code for X?") to maintain momentum.
`;
  const models = [GEMINI_MODEL, FALLBACK_GEMINI_MODEL].filter((m, i, arr) => m && arr.indexOf(m) === i);
  let lastError;
  for (const modelName of models) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName, systemInstruction });
      const chat = model.startChat({ history });
      const result = await chat.sendMessage(message);
      return result.response.text();
    } catch (error) {
      lastError = error;
      const status = error?.status || error?.statusCode;
      if (status && status !== 503 && status !== 429) throw error;
    }
  }
  throw lastError;
};

exports.handleChat = async (req, res) => {
  try {
    const uid = req.user?.uid;
    const { message, sessionId } = req.body || {};

    if (!uid) return res.status(401).json({ error: "Unauthorized" });
    if (!sessionId || !isUuid(sessionId)) {
      return res.status(400).json({ error: "A valid sessionId is required" });
    }
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }
    if (message.length > 8000) {
      return res.status(400).json({ error: "Message is too long" });
    }

    const ownership = await getOwnedSession(sessionId, uid);
    if (ownership.error) return res.status(ownership.status).json({ error: ownership.error });

    // Fetch recent history BEFORE saving the current user message.
    const { data: historyData, error: historyError } = await supabase
      .from("messages")
      .select("role, content, created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(20);
    if (historyError) throw historyError;

    const history = buildHistory((historyData || []).reverse());

    const { error: userMsgError } = await supabase
      .from("messages")
      .insert([{ session_id: sessionId, role: "user", content: message }]);
    if (userMsgError) {
      console.error("Error saving user message:", userMsgError);
      return res.status(500).json({ error: "Failed to save message" });
    }

    let response;
    try {
      response = await generateChatReply({ message, history });
    } catch (aiError) {
      console.error("Gemini chat error:", aiError);
      return res.status(502).json({ error: "AI service unavailable. Please try again." });
    }

    const { error: aiMsgError } = await supabase
      .from("messages")
      .insert([{ session_id: sessionId, role: "assistant", content: response }]);
    if (aiMsgError) {
      console.error("Error saving AI message:", aiMsgError);
      // Response was generated; return it but signal persistence issue.
      return res.status(200).json({ reply: response, warning: "Response generated but not saved" });
    }

    return res.json({ reply: response });
  } catch (error) {
    console.error("Chat handler error:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

exports.getChatHistory = async (req, res) => {
  try {
    const uid = req.user?.uid;
    const { sessionId } = req.params;

    if (!uid) return res.status(401).json({ error: "Unauthorized" });
    if (!sessionId || !isUuid(sessionId)) {
      return res.status(400).json({ error: "A valid sessionId is required" });
    }

    const ownership = await getOwnedSession(sessionId, uid);
    if (ownership.error) return res.status(ownership.status).json({ error: ownership.error });

    const { data: messages, error } = await supabase
      .from("messages")
      .select("id, session_id, role, content, image, file_name, created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return res.json(messages || []);
  } catch (error) {
    console.error("Error fetching chat history:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};
