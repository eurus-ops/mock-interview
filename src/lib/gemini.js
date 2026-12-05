import { GoogleGenAI } from "@google/genai";


const genAI = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
const MAIN_MODEL = "gemini-3.5-flash-lite";
const BACKUP_MODEL = "gemini-3.5-flash";

// Figure out the HTTP status code of a failed Gemini call.
// The SDK usually puts it in error.status; if not, look for clues in the message.
function getStatus(error) {
  if (typeof error.status === "number") {
    return error.status;
  }

  const message = String(error.message);

  if (message.includes("503") || message.includes("UNAVAILABLE") || message.includes("overloaded")) {
    return 503;
  }
  if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
    return 429;
  }
  if (message.includes("API key")) {
    return 400;
  }

  return 0;
}

// Busy or rate-limited -> worth trying the backup model.
function shouldTryBackup(status) {
  return status === 503 || status === 500 || status === 429;
}

// Turn a raw error into a message a person can act on.
function friendlyMessage(error) {
  if (error instanceof SyntaxError) {
    return "Gemini sent back a broken reply. Try again.";
  }
  if (error instanceof TypeError) {
    return "Couldn't reach Gemini. Check your internet connection.";
  }

  const status = getStatus(error);

  if (status === 503 || status === 500) {
    return "Gemini is overloaded right now. Wait a minute and try again.";
  }
  if (status === 429) {
    return "Gemini's free limit was hit. Wait a minute, or try again tomorrow if it's the daily limit.";
  }
  if (status === 400 || status === 401 || status === 403) {
    return "Gemini rejected the request. Check VITE_GEMINI_API_KEY in .env.local, then restart npm run dev.";
  }

  return "Gemini error: " + error.message;
}

async function callModel(model, prompt, schema) {
  const response = await genAI.models.generateContent({
    model: model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: schema,
    },
  });

  return JSON.parse(response.text);
}

export async function askGeminiJson(prompt, schema) {
  try {
    return await callModel(MAIN_MODEL, prompt, schema);
  } catch (firstError) {
    const status = getStatus(firstError);

    if (!shouldTryBackup(status)) {
      throw new Error(friendlyMessage(firstError), { cause: firstError });
    }

    try {
      return await callModel(BACKUP_MODEL, prompt, schema);
    } catch (secondError) {
      throw new Error(friendlyMessage(secondError), { cause: secondError });
    }
  }
}
