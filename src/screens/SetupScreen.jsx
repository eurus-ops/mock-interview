import { useState } from "react";
import ResumeDropZone from "../components/ResumeDropZone";

function SetupScreen({ onStart, loading, error, initialRole, initialJobDescription, initialResumeCv }) {
    // Start filled in with the last job's info (handy after "Change job / résumé").
    const [role, setRole] = useState(initialRole);
    const [jobDescription, setJobDescription] = useState(initialJobDescription);
    const [resumeCv, setResumeCv] = useState(initialResumeCv);
    const [fileName, setFileName] = useState("");

    const allFilled = 
    role.trim() !== "" &&
    jobDescription.trim() !== "" &&
    resumeCv.trim() !== "";

    function handleClick() {
        onStart(role.trim(), jobDescription.trim(), resumeCv.trim());
    }

    function handleResumeLoaded(text, name) {
        setResumeCv(text);
        setFileName(name);
    }

    function handleResumeTyped(event) {
        const text = event.target.value;
        setResumeCv(text);
        if (text.trim() === "") {
            setFileName("");
        }
    }

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 700, margin: "0 auto", padding: 40, textAlign: "left" }}>
            <h1>Mock Interview</h1>

            <label htmlFor="role">Role</label>
            <input
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Associate Application Developer"
            />

            <label htmlFor="jobDescription">Job description</label>
            <textarea
                id="jobDescription"
                rows={10}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
            />

            <label htmlFor="resumeCv">Résumé/CV (<span style={{ color: "#ffb347", fontWeight: "bold" }}>remove phone, email and address</span> before starting)</label>
            <ResumeDropZone onTextExtracted={handleResumeLoaded} fileName={fileName} />
            <textarea
                id="resumeCv"
                rows={10}
                value={resumeCv}
                onChange={handleResumeTyped}
                placeholder="...or paste your résumé/CV text here"
            />

            <button onClick={handleClick} disabled={!allFilled || loading}>
                {loading ? "Preparing interview..." : "Start Interview"}
            </button>

            {error && <p style={{ color: "red" }}>{error}</p>}
        </div>
    );
}

export default SetupScreen;
