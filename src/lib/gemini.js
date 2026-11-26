import { GoogleGenAI } from "@google/genai";


const genAI = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
const MODEL = "gemini-3.5-flash-lite";

export async function askGemini(prompt) {
  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
  });

  return response.text;
}
