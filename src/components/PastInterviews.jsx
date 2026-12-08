const sidebarStyle = {
  width: 240,
  flexShrink: 0,
  borderRight: "1px solid #444",
  padding: 16,
  textAlign: "left",
  display: "flex",
  flexDirection: "column",
  gap: 8,
};

// One entry per job. Clicking a job opens its page (all its interviews).
function PastInterviews({ jobs, selectedJobKey, onOpenJob, onNewInterview, disabled, saveError }) {
    return (
        <aside style={sidebarStyle}>
            <button onClick={onNewInterview} disabled={disabled}>
                + New interview
            </button>

            <p style={{ opacity: 0.7, margin: "8px 0 0" }}>Your jobs</p>

            {jobs.length === 0 && (
                <p style={{ opacity: 0.6, fontSize: 14 }}>
                Finished interviews will show up here, grouped by job.
                </p>
            )}

            {jobs.map((job) => (
                <div
                key={job.key}
                onClick={() => !disabled && onOpenJob(job.key)}
                style={{
                    border: "1px solid #444",
                    borderRadius: 6,
                    padding: 8,
                    cursor: disabled ? "default" : "pointer",
                    opacity: disabled ? 0.5 : 1,
                    background: job.key === selectedJobKey ? "#333" : "transparent",
                }}
                >
                <div style={{ fontWeight: "bold", fontSize: 14 }}>{job.role}</div>
                <div style={{ fontSize: 13, opacity: 0.8 }}>
                    {job.sessions.length} interview{job.sessions.length === 1 ? "" : "s"} · latest {job.sessions[0].results.overallScore}/10
                </div>
                </div>
            ))}

            {saveError && <p style={{ color: "red", fontSize: 13 }}>{saveError}</p>}
        </aside>
    );
}

export default PastInterviews;
