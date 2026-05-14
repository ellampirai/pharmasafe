import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Gemini AI Setup
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

app.post("/api/ai/advice", async (req, res) => {
  try {
    const { history, schedule } = req.body;
    const prompt = `
      You are a specialized medical AI assistant for the PharmaSafe AI platform.
      Analyze the following medication data:
      Schedule: ${JSON.stringify(schedule)}
      Recent History: ${JSON.stringify(history)}
      
      Provide a brief (2-3 sentences) analysis of patient adherence. 
      Include one actionable health tip based on their medication profile.
      Keep it encouraging and clinical.
    `;

    const result = await model.generateContent(prompt);
    res.json({ advice: result.response.text() });
  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({ error: "Failed to generate health insights." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PharmaSafe AI server running on http://localhost:${PORT}`);
  });
}

startServer();
