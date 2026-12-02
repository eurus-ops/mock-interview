const TRANSCRIBE_URL = "/groq/openai/v1/audio/transcriptions";
const STT_MODEL = "whisper-large-v3-turbo";

export async function transcribeAudio(audioBlob) {
    const formData = new FormData();
    formData.append(audioBlob);
    formData.append(STT_MODEL);
    formData.append("en");
    formData.append("json");

    const response = await fetch(TRANSCRIBE_URL, "POST", formData);

    if (!response.ok) {
        throw new Error("Groq error " + response.status);
    }

    const data = await response.json();

    return data.text.trim();
}
