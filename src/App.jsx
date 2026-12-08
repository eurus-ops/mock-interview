import { useState } from "react";
import SetupScreen from "./screens/SetupScreen";
import InterviewScreen from "./screens/InterviewScreen";
import ResultsScreen from "./screens/ResultsScreen";
import JobScreen from "./screens/JobScreen";
import PastInterviews from "./components/PastInterviews";
import { getFirstQuestion, getNextStep, pickTargetMainQuestions } from "./lib/interviewer";
import { scoreInterview } from "./lib/scorer";
import { loadSessions, saveSession, deleteSession, getJobKey, groupSessionsByJob } from "./lib/storage";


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

  // Saved interviews. The function form runs loadSessions only once, on the first render.
  const [sessions, setSessions] = useState(() => loadSessions());
  const [selectedJobKey, setSelectedJobKey] = useState(null);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [saveError, setSaveError] = useState("");

  // Jobs are worked out from the sessions on every render (not stored separately),
  // so they're always in sync with what's saved.
  const jobs = groupSessionsByJob(sessions);
  const selectedJob = jobs.find((job) => job.key === selectedJobKey);

  // Every question asked in a job's saved interviews, newest interview first.
  function questionsForJob(key) {
    const job = jobs.find((item) => item.key === key);

    if (!job) {
      return [];
    }

    const questions = [];

    for (let i = 0; i < job.sessions.length; i++) {
      const sessionHistory = job.sessions[i].history;

      for (let j = 0; j < sessionHistory.length; j++) {
        questions.push(sessionHistory[j].question);
      }
    }

    return questions;
  }

  // Shared by every way of starting an interview.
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
      setSelectedSessionId(null);
      setTargetMain(pickTargetMainQuestions());
      setMainCount(1);
      setFollowUpCount(0);
      setStage("interview");
    } catch (err) {
      setError("Couldn't start the interview. " + err.message);
    }

    setLoading(false);
  }

  // From the setup screen. If this job was practiced before, avoid its old questions.
  function handleStart(newRole, newJobDescription, newResumeCv) {
    const avoid = questionsForJob(getJobKey(newRole, newJobDescription));
    setPastQuestions(avoid);
    startInterview(newRole, newJobDescription, newResumeCv, avoid);
  }

  // From the results screen: same job, new questions.
  // Avoids every question from this job's saved interviews plus this one.
  function handleNewInterview() {
    const fromSaved = questionsForJob(getJobKey(role, jobDescription));
    const fromThisOne = history.map((turn) => turn.question);
    // Newest first, because only the most recent ones are blocked.
    const all = [...fromThisOne, ...fromSaved, ...pastQuestions];
    const avoid = [...new Set(all)];   // Set removes duplicates

    setPastQuestions(avoid);
    startInterview(role, jobDescription, resumeCv, avoid);
  }

  // From a job's page: "Continue practicing".
  function handleContinueJob() {
    if (!selectedJob) {
      return;
    }

    const avoid = questionsForJob(selectedJob.key);
    setPastQuestions(avoid);
    startInterview(selectedJob.role, selectedJob.jobDescription, selectedJob.resumeCv, avoid);
  }

  function handleChangeJob() {
    setPastQuestions([]);
    setError("");
    setSelectedJobKey(null);
    setSelectedSessionId(null);
    setStage("setup");
  }

  // Save a scored interview to localStorage and select its job in the sidebar.
  function rememberInterview(finalHistory, scored) {
    const session = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      role,
      jobDescription,
      resumeCv,
      history: finalHistory,
      results: scored,
    };

    const outcome = saveSession(session);
    setSessions(outcome.sessions);
    setSelectedJobKey(getJobKey(role, jobDescription));
    setSelectedSessionId(session.id);

    if (outcome.saved) {
      setSaveError("");
    } else {
      setSaveError("Couldn't save this interview (browser storage may be full). It will disappear on refresh.");
    }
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
      rememberInterview(finalHistory, scored);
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

  // Sidebar: open a job's page.
  function handleOpenJob(key) {
    setSelectedJobKey(key);
    setSelectedSessionId(null);
    setError("");
    setStage("job");
  }

  // Job page: open one saved interview in the results screen.
  function handleOpenSession(id) {
    const session = sessions.find((item) => item.id === id);

    if (!session) {
      return;
    }

    setRole(session.role);
    setJobDescription(session.jobDescription);
    setResumeCv(session.resumeCv);
    setHistory(session.history);
    setResults(session.results);
    setPastQuestions([]);
    setScoreError("");
    setError("");
    setSelectedJobKey(getJobKey(session.role, session.jobDescription));
    setSelectedSessionId(id);
    setStage("finished");
  }

  function handleBackToJob() {
    setSelectedSessionId(null);
    setError("");
    setStage("job");
  }

  function handleDeleteSession(id) {
    const remaining = deleteSession(id);
    setSessions(remaining);

    // If the job has no interviews left, it disappears, so go to setup.
    const jobStillExists = groupSessionsByJob(remaining).some((job) => job.key === selectedJobKey);

    if (!jobStillExists) {
      setSelectedJobKey(null);
      setSelectedSessionId(null);
      setStage("setup");
    }
  }

  async function handleAnswer(answer, timing, voice) {
    const answeredTurn = { ...currentQuestion, answer: answer, timing, voice };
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

  // Pick which screen to show.
  let screen;

  if (stage === "job" && selectedJob) {
    screen = (
      <JobScreen
        job={selectedJob}
        onOpenSession={handleOpenSession}
        onDeleteSession={handleDeleteSession}
        onContinue={handleContinueJob}
        loading={loading}
        error={error}
      />
    );
  } else if (stage === "finished") {
    screen = (
      <ResultsScreen
        key={selectedSessionId || "current"}
        role={role}
        history={history}
        results={results}
        scoring={scoring}
        scoreError={scoreError}
        onRetryScore={handleRetryScore}
        onNewInterview={handleNewInterview}
        onChangeJob={handleChangeJob}
        onBackToJob={selectedJob ? handleBackToJob : null}
        loading={loading}
        error={error}
      />
    );
  } else if (stage === "interview") {
    screen = (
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
  } else {
    screen = (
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

  // The sidebar is hidden during an interview so nothing can interrupt it,
  // and locked while scoring or starting so a click can't mix up the results.
  const showSidebar = stage !== "interview";
  const sidebarLocked = scoring || loading;

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {showSidebar && (
        <PastInterviews
          jobs={jobs}
          selectedJobKey={selectedJobKey}
          onOpenJob={handleOpenJob}
          onNewInterview={handleChangeJob}
          disabled={sidebarLocked}
          saveError={saveError}
        />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>{screen}</div>
    </div>
  );
}

export default App;
