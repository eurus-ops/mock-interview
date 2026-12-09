import { getVoiceStats } from "./voiceStats";


const TRANSCRIBE_URL = "/groq/openai/v1/audio/transcriptions";
const STT_MODEL = "whisper-large-v3-turbo";
const STYLE_PROMPT = "Umm, so, I think... I think the main thing was, uh, "
                + "like, making sure the, um, project actually worked, you know?";

// Turn a Groq HTTP status code into a message a person can act on.
function groqErrorMessage(status) {
    if (status === 401) {
        return "Groq rejected the API key. Check GROQ_API_KEY in .env.local, then restart npm run dev.";
    }
    if (status === 429) {
        return "Groq's free limit was hit. Wait a minute and try again.";
    }
    if (status === 413) {
        return "The recording was too large to send.";
    }
    if (status === 404) {
        return "Groq wasn't found. Check the /groq proxy in vite.config.js.";
    }
    if (status >= 500) {
        return "Groq is having problems right now. Try again in a moment.";
    }
    return "Groq error " + status + ".";
}

export async function transcribeAudio(audioBlob) {
    const formData = new FormData();
    formData.append("file", audioBlob, "answer.webm");
    formData.append("model", STT_MODEL);
    formData.append("language", "en");
    formData.append("response_format", "verbose_json");
    formData.append("prompt", STYLE_PROMPT);

    const response = await fetch(TRANSCRIBE_URL, { method: "POST", body: formData });

    if (!response.ok) {
        throw new Error(groqErrorMessage(response.status));
    }

    const data = await response.json();
    const text = data.text.trim();

    // verbose_json also returns "segments" (chunks of speech with start/end times),
    // which the delivery numbers are worked out from.
    const segments = data.segments || [];

    return { text, voice: getVoiceStats(segments, text) };
}
