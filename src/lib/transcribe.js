const TRANSCRIBE_URL = "/groq/openai/v1/audio/transcriptions";
const STT_MODEL = "whisper-large-v3-turbo";
const STYLE_PROMPT = "Umm, so, I think... I think the main thing was, uh, " 
                + "like, making sure the, um, project actually worked, you know?"

export async function transcribeAudio(audioBlob) {
    const formData = new FormData();
    formData.append("file", audioBlob, "answer.webm");
    formData.append("model", STT_MODEL);
    formData.append("language", "en");
    formData.append("response_format", "json");
    formData.append("prompt", STYLE_PROMPT);

    const response = await fetch(TRANSCRIBE_URL, { method: "POST", body: formData });

    if (!response.ok) {
        throw new Error("Groq error " + response.status);
    }

    const data = await response.json();

    return data.text.trim();
}
