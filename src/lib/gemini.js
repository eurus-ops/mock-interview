import { GoogleGenAI } from "@google/genai";


const genAI = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
const MODEL = "gemini-3.5-flash-lite";

export async function askGeminiJson(prompt, schema) {
  const response = await genAI.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: schema,
    },
  });

  return JSON.parse(response.text);
}
