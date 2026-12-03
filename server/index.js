import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { GoogleGenAI } from "@google/genai";

// ---------- Config ----------
// Models are tried in order. If one is overloaded (503) or unavailable (404), the next one is used.
const GEN_MODELS = [
    "gemini-3.8-flash",
    "gemini-3.7-flash",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
];
const EMBED_MODELS = ["gemini-embedding-001"];

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
await mongoose.connect(process.env.MONGO_URI);

// ---------- Database model ----------
const Entry = mongoose.model(
    "Entry",
    new mongoose.Schema(
        {
            text: String,
            analysis: { sentiment: String, emotions: [String], tone: String },
            embedding: [Number],
        },
        { timestamps: true }
    )
);

// ---------- Gemini helpers ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Retry temporary errors (503 overloaded, 429 rate limit) with exponential backoff: 1s, 2s, 4s...
const withRetry = async (fn, tries = 2) => {
    for (let i = 0; i < tries; i++) {
        try {
            return await fn();
        } catch (err) {
            const temporary = err.status === 503 || err.status === 429;
            if (!temporary || i === tries - 1) throw err;
            await sleep(1000 * 2 ** i);
        }
    }
};

// Try each model in turn until one works
const withFallback = async (models, call) => {
    let lastErr;
    for (const model of models) {
        try {
            return await withRetry(() => call(model));
        } catch (err) {
            lastErr = err;
            console.warn(`${model} failed (${err.status ?? err.message}), trying next...`);
        }
    }
    throw lastErr;
};

// text -> vector (list of numbers representing meaning)
const embed = (text) =>
    withFallback(EMBED_MODELS, async (model) => {
        const r = await ai.models.embedContent({ model, contents: text });
        return r.embeddings[0].values;
    });

// prompt -> text (optionally forced to return JSON)
const ask = (prompt, json = false) =>
    withFallback(GEN_MODELS, async (model) => {
        const r = await ai.models.generateContent({
            model,
            contents: prompt,
            config: json ? { responseMimeType: "application/json" } : {},
        });
        return r.text;
    });

// Safely parse JSON even if the model wraps it in ```json fences
const parseJSON = (raw) => JSON.parse(raw.replace(/```json|```/g, "").trim());

// Cosine similarity: 1 = same meaning, ~0 = unrelated
const cosine = (a, b) => {
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        na += a[i] ** 2;
        nb += b[i] ** 2;
    }
    return dot / Math.sqrt(na * nb);
};

// ---------- Express app ----------
const app = express();
app.use(cors(), express.json());

// CREATE: analyze + embed + save
app.post("/entries", async (req, res) => {
    try {
        const { text } = req.body;
        if (!text?.trim()) return res.status(400).json({ error: "Entry text is required" });

        // The two Gemini calls don't depend on each other, so run them in parallel
        const [analysisRaw, embedding] = await Promise.all([
            ask(
                `Analyze this journal entry. Return JSON only:
{"sentiment":"positive|neutral|negative","emotions":["..."],"tone":"..."}

Entry: ${text}`,
                true
            ),
            embed(text),
        ]);

        const entry = await Entry.create({ text, analysis: parseJSON(analysisRaw), embedding });
        res.json(entry);
    } catch (err) {
        console.error("POST /entries:", err.message);
        res.status(500).json({ error: "Could not save entry. Gemini may be busy, try again." });
    }
});

// READ: list entries (embeddings left out, they're large)
app.get("/entries", async (_req, res) => {
    try {
        res.json(await Entry.find().select("-embedding").sort({ createdAt: -1 }));
    } catch (err) {
        console.error("GET /entries:", err.message);
        res.status(500).json({ error: "Could not load entries" });
    }
});

// DELETE
app.delete("/entries/:id", async (req, res) => {
    try {
        await Entry.findByIdAndDelete(req.params.id);
        res.sendStatus(204);
    } catch (err) {
        console.error("DELETE /entries:", err.message);
        res.status(500).json({ error: "Could not delete entry" });
    }
});

// RAG CHAT
app.post("/chat", async (req, res) => {
    try {
        const { question } = req.body;
        if (!question?.trim()) return res.status(400).json({ error: "Question is required" });

        const entries = await Entry.find();
        if (entries.length === 0) {
            return res.json({ answer: "Your journal is empty. Add some entries first.", sources: [] });
        }

        const qVec = await embed(question); // 1. embed the question

        const top = entries // 2. score every entry by similarity
            .map((e) => ({ e, score: cosine(qVec, e.embedding) }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 3); // 3. keep the best 3

        const context = top
            .map(({ e }) => `[${e.createdAt.toDateString()}] ${e.text}`)
            .join("\n\n");

        const answer = await ask( // 4. generate an answer grounded in those entries
            `You are a personal journal assistant. Answer using ONLY these journal entries.
You may infer feelings from what the entries say, but don't invent events.
If the entries don't contain enough to answer, say so.

Entries:
${context}

Question: ${question}`
        );

        res.json({
            answer,
            sources: top.map(({ e, score }) => ({ id: e._id, text: e.text, score })),
        });
    } catch (err) {
        console.error("POST /chat:", err.message);
        res.status(500).json({ error: "Chat failed. Gemini may be busy, try again." });
    }
});

app.listen(5000, () => console.log("API on :5000"));