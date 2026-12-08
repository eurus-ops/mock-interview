function formatDate(isoText) {
  const date = new Date(isoText);

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const pageStyle = { display: "flex", flexDirection: "column", gap: 8, maxWidth: 800, margin: "0 auto", padding: 40, textAlign: "left" };
const rowStyle = { display: "flex", alignItems: "center", gap: 8, border: "1px solid #444", borderRadius: 6, padding: 8 };

// One job's page: every interview done for it, and a button to keep practicing.
function JobScreen({ job, onOpenSession, onDeleteSession, onContinue, loading, error }) {
  // Best score across this job's interviews.
  let best = 0;

  for (let i = 0; i < job.sessions.length; i++) {
    const score = job.sessions[i].results.overallScore;

    if (score > best) {
      best = score;
    }
  }

  const latest = job.sessions[0].results.overallScore;

  function handleDelete(id) {
    const sure = window.confirm("Delete this interview? This can't be undone.");

    if (sure) {
      onDeleteSession(id);
    }
  }

  return (
    <div style={pageStyle}>
      <h2 style={{ marginBottom: 0 }}>{job.role}</h2>
      <p style={{ marginTop: 0 }}>
        {job.sessions.length} interview{job.sessions.length === 1 ? "" : "s"} · best {best}/10 · latest {latest}/10
      </p>

      <button onClick={onContinue} disabled={loading}>
        {loading ? "Preparing interview..." : "Continue practicing (new questions)"}
      </button>
      {error && <p style={{ color: "red" }}>{error}</p>}

      <h3>Past interviews</h3>

      {job.sessions.map((session) => (
        <div key={session.id} style={rowStyle}>
          <span style={{ flex: 1 }}>
            {formatDate(session.createdAt)} · {session.history.length} answers · <strong>{session.results.overallScore}/10</strong>
          </span>
          <button onClick={() => onOpenSession(session.id)} disabled={loading}>View</button>
          <button onClick={() => handleDelete(session.id)} disabled={loading}>Delete</button>
        </div>
      ))}
    </div>
  );
}

export default JobScreen;
