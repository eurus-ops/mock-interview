import { useState } from "react";
import { askGemini } from "./lib/gemini";


function App() {
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleTest() {
    setLoading(true);
    setReply("");

    try {
      const text = await askGemini(
        "You are a job interviewer. Ask me one short behavioral interview question."
      )
      setReply(text);
    } catch (error) {
      setReply(error.message);
    }
    setLoading(false);
  }
  
  return (
    <div style={{ padding: 40, fontFamily: "sans-serif" }}>
      <h1>Mock Interview</h1>
      <button onClick={handleTest} disabled={loading}>
        {loading ? "Asking Gemini..." : "Test Gemini"}
      </button>
      <p>{reply}</p>
    </div>
  );
}

export default App;
