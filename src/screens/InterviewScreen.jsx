import { useEffect, useState } from "react";
import { speak, stopSpeaking } from "../lib/speech";
import { startRecording, stopRecording, pauseRecording, resumeRecording, cancelRecording } from "../lib/recorder";
import { transcribeAudio } from "../lib/transcribe";


function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const leftoverSeconds = totalSeconds % 60;
  const paddedSeconds = String(leftoverSeconds).padStart(2, "0");

  return `${minutes}:${paddedSeconds}`;
}

function secondsSince(startTime) {
    return Math.floor((Date.now() - startTime) / 1000)
}

function InterviewScreen({ role, currentQuestion, questionNumber, onSubmitAnswer, onEndInterview, thinking, error }) {
  const [startedAt, setStartedAt] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState(false);
  const [repeating, setRepeating] = useState(false);
  const [repeatSeconds, setRepeatSeconds] = useState(0);
  const [repeatCount, setRepeatCount] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [micError, setMicError] = useState("");
  const [savedAudio, setSavedAudio] = useState(null);
  const [finalAnswer, setFinalAnswer] = useState("");
  const [finalTiming, setFinalTiming] = useState(null);
  const [finalVoice, setFinalVoice] = useState(null);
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

  async function beginAnswering() {
    startStopwatch();

    try {
      await startRecording();
      setRecording(true);
    } catch {
      setMicError("Couldn't use the microphone. Click the lock icon in the address bar, allow the mic, then refresh.");
    }
  }

  async function sendAnswer(audioBlob, timing) {
    setMicError("");
    setTranscribing(true);

    try {
      const transcript = await transcribeAudio(audioBlob);
      let heardText = transcript.text;

      if (heardText === "") {
        heardText = "(no answer given)";
      }

      // Use the mic's thinking time and pauses instead of Whisper's guesses.
      // Fillers and pace still come from Whisper's transcript.
      const voice = {
        ...transcript.voice,
        thinkingSeconds: timing.thinkingSeconds,
        longPauses: timing.longPauses,
        longestPause: timing.longestPause,
      };

      setFinalAnswer(heardText);
      setFinalTiming(timing);
      setFinalVoice(voice);
      onSubmitAnswer(heardText, timing, voice);
    } catch (problem) {
      setSavedAudio(audioBlob);
      setFinalTiming(timing);
      setMicError("Couldn't turn your voice into text. " + problem.message);
    } finally {
      setTranscribing(false);
    }
  }

  useEffect(
    () => {
      speak(questionText, beginAnswering);
      return () => {
        stopSpeaking();
      };
    }, 
    [questionText]
  );

  useEffect(
    () => {
      if (startedAt === null || answered) {
        return;
      }

      const intervalId = setInterval(
        () => {
          setSeconds(secondsSince(startedAt));
        },
        1000
      );

      return () => {
        clearInterval(intervalId);
      };
    }, [startedAt, answered] 
  );

  // EFFECT turn off the mic when this screen goes away the effect body does nothing.
  useEffect(
    () => {
      return () => {
        cancelRecording();
      }
    }, []
  );

  function finishRepeat(repeatStartedAt) {
    const howLong = secondsSince(repeatStartedAt);
    setRepeatSeconds((previous) => {
      return previous + howLong;
    });
    setRepeating(false);
    resumeRecording();
  }

  function handleRepeat() {
    if (recording === false) {
      speak(questionText, beginAnswering);
      return;
    }

    const repeatStartedAt = Date.now();
    setRepeating(true);
    setRepeatCount((previous) => {
      return previous + 1;
    });
    pauseRecording();
    speak(questionText, () => finishRepeat(repeatStartedAt));
  }

  function handleDone() {
    stopSpeaking();
    const secondsTaken = secondsSince(startedAt);
    const talkingSeconds = secondsTaken - repeatSeconds;
    const timing = {
      secondsTaken, talkingSeconds, repeatCount
    }
    setAnswered(true);
    setRecording(false);
    // recorder.js measures thinking time and pauses from the mic volume;
    // they ride along in timing (so "Send again" keeps them too).
    stopRecording((audioBlob, micStats) => sendAnswer(audioBlob, { ...timing, ...micStats }));
  }

  function handleSendAgain() {
    if (finalAnswer !== "") {
      onSubmitAnswer(finalAnswer, finalTiming, finalVoice);
    } else if (savedAudio !== null) {
      sendAnswer(savedAudio, finalTiming);
    }
  }

  // Quit early. The current question is skipped; answered ones get scored.
  function handleEnd() {
    const sure = window.confirm("End the interview now? This question won't be scored.");

    if (!sure) {
      return;
    }

    stopSpeaking();
    cancelRecording();
    onEndInterview();
  }

  const failed = (micError !== "" && savedAudio !== null) || (error !== "" && finalAnswer !== "");
  const showSendAgain = failed && !thinking && !transcribing;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 700, margin: "0 auto", padding: 40, textAlign: "left" }}>
      <p>Interview for: {role}</p>
      <p>{label}</p>
      <h2>{questionText}</h2>

      <button onClick={handleRepeat} disabled={answered || repeating}>
        Repeat Question
      </button>

      <p style={{ fontSize: 24, fontWeight: "bold" }}>
        Time: {formatTime(seconds)}
      </p>

      {recording && !repeating && <p style={{ color: "red" }}>● Recording...</p>}
      {repeating && <p>Paused while the question is repeated...</p>}

      <button onClick={handleDone} disabled={!recording || repeating}>
        Done answering
      </button>

      {micError && <p style={{ color: "red" }}>{micError}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {showSendAgain && <button onClick={handleSendAgain}>Send again</button>}

      <button onClick={handleEnd} disabled={transcribing || thinking} style={{ marginTop: 24 }}>
        End interview
      </button>
    </div>
  );
}

export default InterviewScreen;