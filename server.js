import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import "dotenv/config";

const app = express();
app.use(express.json({ limit: "8mb" }));
app.use(cors());
app.use(express.static("public")); // 托管静态文件（比如 index.html）

const BASE_URL = "https://www.chataiapi.com/v1";
const API_KEY = process.env.PROXY_KEY;   // 从 .env 读取
const MODEL = "gemini-2.5-pro";          // 使用 gemini-2.5-pro

app.post("/chat", async (req, res) => {
  const { text } = req.body;

  try {
    const payload = {
      model: MODEL,
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: text }
      ],
      // gemini 更推荐用 max_output_tokens，而不是 max_tokens
      max_output_tokens: 500
    };

    const r = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`
      },
      body: JSON.stringify(payload)
    });

    const data = await r.json();
    console.log("API返回：", JSON.stringify(data, null, 2));

    // 🔧 兼容多种返回格式
    let answer = "";

    if (data.choices && data.choices.length > 0) {
      const choice = data.choices[0];

      if (choice.message?.content) {
        answer = choice.message.content;
      } else if (choice.text) {
        answer = choice.text;
      } else if (choice.message?.parts && choice.message.parts.length > 0) {
        answer = choice.message.parts.map(p => p.text || "").join("\n");
      }
    } else if (data.candidates && data.candidates.length > 0) {
      // Gemini 原生格式
      const parts = data.candidates[0].content?.parts || [];
      answer = parts.map(p => p.text || "").join("\n");
    }

    if (!answer) {
      answer = "[Empty response]";
    }

    res.json({ ok: true, text: answer });

  } catch (e) {
    console.error("服务器错误：", e);
    res.status(500).json({ ok: false, error: "proxy_error" });
  }
});

app.listen(process.env.PORT || 8787, () => {
  console.log(`Server running on http://localhost:${process.env.PORT || 8787}`);
});
