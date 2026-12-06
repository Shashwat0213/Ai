import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENROUTER_API_KEY;

app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

const allowedOrigins = (process.env.FRONTEND_ORIGIN || "")
  .split(",").map(x => x.trim()).filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Origin not allowed"));
  }
}));
app.use(express.json({ limit: "1mb" }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait a moment and try again." }
});

app.get("/", (_req, res) => res.json({
  status: "online",
  system: "NEXUS AI",
  message: "NEXUS AI backend is running."
}));

app.get("/api/health", (_req, res) => res.json({
  status: "ok",
  configured: Boolean(API_KEY)
}));

app.get("/api/models", apiLimiter, async (_req, res) => {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/models");
    if (!response.ok) throw new Error("Could not retrieve model list");
    const payload = await response.json();
    const models = (payload.data || [])
      .filter(m => m.id && m.pricing &&
        Number(m.pricing.prompt) === 0 &&
        Number(m.pricing.completion) === 0)
      .map(m => ({
        id: m.id,
        name: m.name || m.id,
        context_length: m.context_length || null
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    res.json({ models });
  } catch {
    res.status(502).json({ error: "Could not load models from OpenRouter right now." });
  }
});

app.post("/api/chat", apiLimiter, async (req, res) => {
  if (!API_KEY) {
    return res.status(503).json({ error: "Server API key is not configured yet." });
  }

  const { messages, model } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 40) {
    return res.status(400).json({ error: "Please send a valid conversation." });
  }
  if (typeof model !== "string" || !model.trim() || model.length > 200) {
    return res.status(400).json({ error: "Please select a valid model." });
  }

  const safeMessages = messages.map(m => ({
    role: ["user", "assistant"].includes(m?.role) ? m.role : "user",
    content: String(m?.content ?? "").slice(0, 12000)
  })).filter(m => m.content.trim());

  if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Your latest message is missing." });
  }

  try {
    const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "https://example.com",
        "X-Title": process.env.OPENROUTER_APP_NAME || "NEXUS AI"
      },
      body: JSON.stringify({
        model: model.trim(),
        messages: [
          { role: "system", content: "You are NEXUS AI, a helpful, clear, and friendly AI assistant. Respond in the user's language." },
          ...safeMessages
        ],
        temperature: 0.7
      })
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message = data?.error?.message || "The AI provider returned an error.";
      return res.status(upstream.status).json({ error: message.slice(0, 500) });
    }
    const answer = data?.choices?.[0]?.message?.content;
    if (!answer) return res.status(502).json({ error: "The model returned an empty response." });
    res.json({ reply: answer, model: data.model || model });
  } catch {
    res.status(502).json({ error: "Could not connect to OpenRouter. Please try again." });
  }
});

app.listen(PORT, () => console.log(`NEXUS AI server listening on ${PORT}`));
