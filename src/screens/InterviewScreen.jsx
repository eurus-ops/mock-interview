import { useState } from "react";


function InterviewScreen({ role, currentQuestion, questionNumber, onSubmitAnswer, thinking, error}) {
  const [answer, setAnswer] = useState("");
  const label = currentQuestion.isFollowUp 
    ? `Question ${questionNumber} · Follow-up` 
    : `Question ${questionNumber}`;

  function handleSubmit() {
    onSubmitAnswer(answer.trim());
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 700, margin: "0 auto", padding: 40, textAlign: "left" }}>
      <p>Interview for: {role}</p>
      <p>{label}</p>
      <h2>{currentQuestion.question}</h2>

      <label htmlFor="answer">Your answer</label>
      <textarea
        id="answer"
        rows={8}
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        disabled={thinking}
      />

      <button onClick={handleSubmit} disabled={answer.trim() === "" || thinking}>
        {thinking ? "Thinking..." : "Submit answer"}
      </button>

      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}

export default InterviewScreen;
