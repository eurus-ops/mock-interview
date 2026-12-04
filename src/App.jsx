import { useState } from "react";
import SetupScreen from "./screens/SetupScreen";
import InterviewScreen from "./screens/InterviewScreen";
import { getFirstQuestion, getNextStep, pickTargetMainQuestions } from "./lib/interviewer";
import { scoreInterview } from "./lib/scorer";
import { ResultScreen } from "./screens/ResultsScreen";


function App() {
  const [stage, setStage] = useState("setup");
  const [role, setRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeCv, setResumeCv] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [history, setHistory] = useState([]);
  const [targetMain, setTargetMain] = useState(0);
  const [mainCount, setMainCount] = useState(0);
  const [followUpCount, setFollowUpCount] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [interviewError, setInterviewError] = useState("");

  async function handleStart(newRole, newJobDescription, newResumeCv) {
    setRole(newRole);
    setJobDescription(newJobDescription);
    setResumeCv(newResumeCv);
    setError("");
    setLoading(true);

    try {
      const first = await getFirstQuestion(newRole, newJobDescription, newResumeCv);
      setCurrentQuestion({ question: first.question, kind: first.kind, isFollowUp: false });
      setHistory([]);
      setTargetMain(pickTargetMainQuestions());
      setMainCount(1);
      setFollowUpCount(0);
      setStage("interview");
    } catch (err) {
      setError("Couldn't start the interview: " + err.message);
    }

    setLoading(false);
  }

  async function handleAnswer(answer, timing) {
    const answeredTurn = { ...currentQuestion, answer: answer, timing };
    const newHistory = [...history, answeredTurn];
    setInterviewError("");
    setThinking(true);

    try {
      const next = await getNextStep({
        role,
        jobDescription,
        resumeCv,
        history: newHistory,
        mainCount,
        targetMain,
        followUpCount,
      });

      setHistory(newHistory);

      if (next.action === "end") {
        setStage("finished");
      } else if (next.action === "follow_up") {
        setFollowUpCount(followUpCount + 1);
        setCurrentQuestion({ question: next.question, kind: next.kind, isFollowUp: true });
      } else {
        setMainCount(mainCount + 1);
        setFollowUpCount(0);
        setCurrentQuestion({ question: next.question, kind: next.kind, isFollowUp: false });
      }
    } catch (err) {
      setInterviewError("Couldn't get the next question: " + err.message);
    }

    setThinking(false);
  }

  if (stage === "setup") {
    return <SetupScreen onStart={handleStart} loading={loading} error={error} />;
  }

  if (stage === "finished") {
    return (
      <div style={{ maxWidth: 700, margin: "0 auto", padding: 40, textAlign: "left" }}>
        <h2>Interview finished</h2>
        <p>You answered {history.length} questions. Scoring comes in a later step.</p>
      </div>
    );
  }

  return (
    <InterviewScreen
      key={history.length}
      role={role}
      currentQuestion={currentQuestion}
      questionNumber={mainCount}
      onSubmitAnswer={handleAnswer}
      thinking={thinking}
      error={interviewError}
    />
  );
}

export default App;
