import { useEffect, useState } from "react";
import { speak, stopSpeaking } from "../lib/speech";


function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const leftoverSeconds = totalSeconds % 60;
  const paddedSeconds = String(leftoverSeconds).padStart(2, "0");

  return `${minutes}:${paddedSeconds}`;
}

function InterviewScreen({ role, currentQuestion, questionNumber, onSubmitAnswer, thinking, error}) {
  const [answer, setAnswer] = useState("");
  const [startedAt, setStartedAt] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const questionText = currentQuestion.question;
  const label = currentQuestion.isFollowUp 
    ? `Question ${questionNumber} · Follow-up` 
    : `Question ${questionNumber}`;
  
  function startStopwatch() {
    setStartedAt((previous) => {
        if (previous !== null) {
          return previous;
        }
        return Date.now();
      }
    );
  }

  useEffect(
    () => {
      speak(questionText, startStopwatch);
      return () => {
        stopSpeaking();
      };
    }, 
    [questionText]
  );

  useEffect(
    () => {
      if (startedAt === null || thinking) {
        return;
      }

      const intervalId = setInterval(
        () => {
          const elapsedMs = Date.now() - startedAt;
          setSeconds(Math.floor(elapsedMs / 1000));
        },
        1000
      );

      return () => {
        clearInterval(intervalId);
      };
    }, [startedAt, thinking] 
  );

  function handleRepeat() {
    speak(questionText);
  }

  function handleSubmit() {
    stopSpeaking();
    
    let secondsTaken = 0;
    
    if (startedAt !== null) {
      secondsTaken = Math.floor((Date.now() - startedAt) / 1000);
    }

    onSubmitAnswer(answer.trim(), secondsTaken);
  }

  function handleTyping(event) {
    setAnswer(event.target.value);
    startStopwatch();
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 700, margin: "0 auto", padding: 40, textAlign: "left" }}>
      <p>Interview for: {role}</p>
      <p>{label}</p>
      <h2>{questionText}</h2>

      <button onClick={handleRepeat} disabled={thinking}>
        Repeat Question
      </button>

      <p style={{ fontSize: 24, fontWeight: "bold" }}>
        Time: {formatTime(seconds)}
      </p>

      <label htmlFor="answer">Your answer</label>
      <textarea
        id="answer"
        rows={8}
        value={answer}
        onChange={handleTyping}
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
