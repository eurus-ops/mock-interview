function InterviewScreen({ role, question }) {
  return (
    <div style={{ maxWidth: 700, margin: "0 auto", padding: 40, textAlign: "left" }}>
      <p>Interview for: {role}</p>
      <h2>{question}</h2>
    </div>
  );
}

export default InterviewScreen;
