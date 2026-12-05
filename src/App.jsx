import { useState } from "react";
import SetupScreen from "./screens/SetupScreen";
import InterviewScreen from "./screens/InterviewScreen";
import { getFirstQuestion, getNextStep, pickTargetMainQuestions } from "./lib/interviewer";
import { scoreInterview } from "./lib/scorer";
import ResultsScreen from "./screens/ResultsScreen";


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

  const [pastQuestions, setPastQuestions] = useState([]);
  const [results, setResults] = useState(null);
  const [scoring, setScoring] = useState(false);
  const [scoreError, setScoreError] = useState("");

  // Shared by "Start interview" (setup screen) and "New interview" (results screen).
  async function startInterview(newRole, newJobDescription, newResumeCv, avoidQuestions) {
    setRole(newRole);
    setJobDescription(newJobDescription);
    setResumeCv(newResumeCv);
    setError("");
    setLoading(true);

    try {
      const first = await getFirstQuestion(newRole, newJobDescription, newResumeCv, avoidQuestions);
      setCurrentQuestion({ question: first.question, kind: first.kind, isFollowUp: false });
      setHistory([]);
      setResults(null);
      setScoreError("");
      setInterviewError("");
      setTargetMain(pickTargetMainQuestions());
      setMainCount(1);
      setFollowUpCount(0);
      setStage("interview");
    } catch (err) {
      setError("Couldn't start the interview. " + err.message);
    }

    setLoading(false);
  }

  function handleStart(newRole, newJobDescription, newResumeCv) {
    setPastQuestions([]);
    startInterview(newRole, newJobDescription, newResumeCv, []);
  }

  // Same job, brand-new questions: remember everything asked so far and tell Gemini to avoid it.
  function handleNewInterview() {
    const askedThisTime = history.map((turn) => turn.question);
    const allAsked = [...pastQuestions, ...askedThisTime];
    setPastQuestions(allAsked);
    startInterview(role, jobDescription, resumeCv, allAsked);
  }

  function handleChangeJob() {
    setPastQuestions([]);
    setError("");
    setStage("setup");
  }

  // Called when the interview ends (normally or with the End button).
  // finalHistory is passed in instead of reading "history" so it's never a stale value.
  async function finishInterview(finalHistory) {
    setHistory(finalHistory);
    setStage("finished");
    setResults(null);
    setScoreError("");

    if (finalHistory.length === 0) {
      return;
    }

    setScoring(true);

    try {
      const scored = await scoreInterview({ role, jobDescription, resumeCv, history: finalHistory });
      setResults(scored);
    } catch (err) {
      setScoreError("Couldn't score the interview. " + err.message);
    }

    setScoring(false);
  }

  function handleEndInterview() {
    finishInterview(history);
  }

  function handleRetryScore() {
    finishInterview(history);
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
        pastQuestions,
      });

      setHistory(newHistory);

      if (next.action === "end") {
        finishInterview(newHistory);
      } else if (next.action === "follow_up") {
        setFollowUpCount(followUpCount + 1);
        setCurrentQuestion({ question: next.question, kind: next.kind, isFollowUp: true });
      } else {
        setMainCount(mainCount + 1);
        setFollowUpCount(0);
        setCurrentQuestion({ question: next.question, kind: next.kind, isFollowUp: false });
      }
    } catch (err) {
      setInterviewError("Couldn't get the next question. " + err.message);
    }

    setThinking(false);
  }

  if (stage === "setup") {
    return (
      <SetupScreen
        onStart={handleStart}
        loading={loading}
        error={error}
        initialRole={role}
        initialJobDescription={jobDescription}
        initialResumeCv={resumeCv}
      />
    );
  }

  if (stage === "finished") {
    return (
      <ResultsScreen
        role={role}
        history={history}
        results={results}
        scoring={scoring}
        scoreError={scoreError}
        onRetryScore={handleRetryScore}
        onNewInterview={handleNewInterview}
        onChangeJob={handleChangeJob}
        loading={loading}
        error={error}
      />
    );
  }

  return (
    <InterviewScreen
      key={history.length}
      role={role}
      currentQuestion={currentQuestion}
      questionNumber={mainCount}
      onSubmitAnswer={handleAnswer}
      onEndInterview={handleEndInterview}
      thinking={thinking}
      error={interviewError}
    />
  );
}

export default App;
