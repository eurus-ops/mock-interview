import { useState } from "react";
import SetupScreen from "./screens/SetupScreen";
import InterviewScreen from "./screens/InterviewScreen";
import { getFirstQuestion } from "./lib/interviewer";


function App() {
  const [stage, setStage] = useState("setup");
  const [role, setRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeCv, setResumeCv] = useState(""); 
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleStart(newRole, newJobDescription, newResumeCv) {
    setRole(newRole);
    setJobDescription(newJobDescription);
    setResumeCv(newResumeCv);
    setError("");
    setLoading(true);

    try {
      const firstQuestion = await getFirstQuestion(newRole, newJobDescription, newResumeCv);
      setQuestion(firstQuestion);
      setStage("Interview");
    } catch (error) {
      setError("Couldn't start the interview: " + error.message);
    }

    setLoading(false);
  }

  if (stage === "setup") {
    return <SetupScreen onStart={handleStart} loading={loading} error={error}/>;
  }

  return <InterviewScreen role={role} question={question}/>;
}

export default App;
