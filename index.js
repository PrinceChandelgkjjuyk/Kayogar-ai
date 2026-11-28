import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 8787;
const API_KEY = process.env.POLLINATIONS_API_KEY;
const ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.mimetype)) {
      return cb(new Error("Only PNG, JPG and WEBP images are supported."));
    }
    cb(null, true);
  }
});

app.use(cors({ origin: ORIGIN }));
app.use(express.json({ limit: "1mb" }));
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 8, standardHeaders: true, legacyHeaders: false }));

function requireKey(_req, res, next) {
  if (!API_KEY || API_KEY === "sk_replace_me") {
    return res.status(503).json({
      error: "Server API key is not configured. Add POLLINATIONS_API_KEY to server/.env."
    });
  }
  next();
}
function safeError(text) {
  try {
    const parsed = JSON.parse(text);
    return parsed?.error?.message || parsed?.message || text.slice(0, 500);
  } catch { return text.slice(0, 500); }
}
async function getImageResult(response) {
  const type = response.headers.get("content-type") || "";
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Image provider (${response.status}): ${safeError(body)}`);
  }
  if (type.includes("application/json")) {
    const data = await response.json();
    const item = data?.data?.[0];
    if (item?.b64_json) return { image: `data:image/png;base64,${item.b64_json}` };
    if (item?.url) return { image: item.url };
    throw new Error("Provider returned no image. Try another model or prompt.");
  }
  const blob = await response.blob();
  const bytes = Buffer.from(await blob.arrayBuffer());
  const mime = blob.type || "image/jpeg";
  return { image: `data:${mime};base64,${bytes.toString("base64")}` };
}

app.get("/api/health", (_req, res) => res.json({
  ok: true, provider: "Pollinations", configured: Boolean(API_KEY && API_KEY !== "sk_replace_me")
}));

app.post("/api/generate", requireKey, async (req, res) => {
  try {
    const { prompt, model = "black-forest-labs/flux.1-schnell", size = "1024x1024" } = req.body || {};
    if (typeof prompt !== "string" || !prompt.trim()) return res.status(400).json({ error: "Please enter a prompt." });
    if (prompt.length > 4000) return res.status(400).json({ error: "Prompt is too long (max 4000 characters)." });
    const [width, height] = size.split("x").map(Number);
    if (![512, 768, 1024].includes(width) || ![512, 768, 1024].includes(height)) {
      return res.status(400).json({ error: "Unsupported image size." });
    }
    const response = await fetch("https://gen.pollinations.ai/v1/images/generations", {
      method: "POST",
      headers: { "Authorization": `Bearer ${API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model, prompt: prompt.trim(), size, n: 1, response_format: "b64_json"
      })
    });
    res.json(await getImageResult(response));
  } catch (err) {
    res.status(502).json({ error: err.message || "Image generation failed." });
  }
});

app.post("/api/edit", requireKey, upload.single("image"), async (req, res) => {
  try {
    const prompt = req.body?.prompt;
    const model = req.body?.model || "black-forest-labs/flux.1-kontext-pro";
    if (!req.file) return res.status(400).json({ error: "Please upload an image." });
    if (!prompt?.trim()) return res.status(400).json({ error: "Please describe the edit." });
    if (prompt.length > 4000) return res.status(400).json({ error: "Edit prompt is too long." });

    const form = new FormData();
    form.append("model", model);
    form.append("prompt", prompt.trim());
    form.append("image", new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname || "upload.png");
    form.append("response_format", "b64_json");

    const response = await fetch("https://gen.pollinations.ai/v1/images/edits", {
      method: "POST",
      headers: { "Authorization": `Bearer ${API_KEY}` },
      body: form
    });
    res.json(await getImageResult(response));
  } catch (err) {
    res.status(502).json({ error: err.message || "Image editing failed." });
  }
});

// Serve the built web app when deployed as one service.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, "../client/dist");
app.use(express.static(dist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(dist, "index.html"), err => { if (err) next(); });
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || "Request failed." });
});
app.listen(PORT, () => console.log(`Kayogar API running at http://localhost:${PORT}`));
