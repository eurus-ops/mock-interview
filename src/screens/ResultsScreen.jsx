import { useState } from "react";


const pageStyle = { 
    display: "flex", 
    flexDirection: "column", 
    gap: 8, maxWidth: 800, 
    margin: "0 auto", 
    padding: 40, 
    textAlign: "left" 
};
const cardStyle = {
    border: "1px solid #444", 
    borderRadius: 8, 
    padding: 16 
};
const transcriptStyle = {
    borderLeft: "3px solid #888",
    paddingLeft: 12,
    fontStyle: "italic", 
    whiteSpace: "pre-wrap" 
};

function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const leftoverSeconds = totalSeconds % 60;
    const paddedSeconds = String(leftoverSeconds).padStart(2, "0");

    return `${minutes}:${paddedSeconds}`;
}

// One readable line from an answer's voice numbers. Older saved interviews
// have no voice numbers, so this returns "" for them.
function describeVoice(voice) {
    if (!voice) {
        return "";
    }

    const parts = [];

    if (voice.thinkingSeconds !== null) {
        parts.push(`started after ${voice.thinkingSeconds}s`);
    }

    parts.push(`${voice.longPauses} long pause${voice.longPauses === 1 ? "" : "s"} (longest ${voice.longestPause}s)`);
    parts.push(`${voice.fillerCount} filler word${voice.fillerCount === 1 ? "" : "s"}`);
    
    if (voice.wordsPerMinute !== null) {
        parts.push(`${voice.wordsPerMinute} words/min`);
    }

    return parts.join(" · ");
}

function ResultsScreen({ role, history, results, scoring, scoreError, onRetryScore, onNewInterview, onChangeJob, onBackToJob, loading, error }) {
    const [view, setView] = useState("overall");
    const [selected, setSelected] = useState(0);

    function openAnswer(index) {
        setSelected(index);
        setView("answers");
    }

    function goPrevious() {
        setSelected((previous) => Math.max(0, previous - 1));
    }

    function goNext() {
        setSelected((previous) => Math.min(history.length - 1, previous + 1));
    }

    // Same buttons appear in every version of this screen, so they're made once here.
    const actionButtons = (
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            {onBackToJob && (
                <button onClick={onBackToJob} disabled={loading || scoring}>
                ← All interviews for this job
                </button>
            )}
            <button onClick={onNewInterview} disabled={loading || scoring}>
                {loading ? "Preparing interview..." : "Continue practicing (new questions)"}
            </button>
            <button onClick={onChangeJob} disabled={loading}>
                Change job / résumé
            </button>
        </div>
    );

    const startError = error && <p style={{ color: "red" }}>{error}</p>;

    // Ended before answering anything.
    if (history.length === 0) {
        return (
            <div style={pageStyle}>
                <h2>Interview ended</h2>
                <p>You ended before answering any questions, so there's nothing to score.</p>
                {actionButtons}
                {startError}
            </div>
        );
    }

    if (scoring) {
        return (
            <div style={pageStyle}>
                <h2>Interview finished</h2>
                <p>Scoring your {history.length} answers... this can take up to a minute.</p>
            </div>
        );
    }

    if (scoreError) {
        return (
            <div style={pageStyle}>
                <h2>Interview finished</h2>
                <p style={{ color: "red" }}>{scoreError}</p>
                <button onClick={onRetryScore}>Try scoring again</button>
                {actionButtons}
                {startError}
            </div>
        );
    }

    if (results === null) {
        return null;
    }

    // Numbers for the whole-interview view.
    let totalTalking = 0;
    let totalRepeats = 0;

    for (let i = 0; i < history.length; i++) {
        totalTalking = totalTalking + history[i].timing.talkingSeconds;
        totalRepeats = totalRepeats + history[i].timing.repeatCount;
    }

    const averageTalking = Math.round(totalTalking / history.length);

    // Delivery numbers across all answers that have them.
    let totalFillers = 0;
    let totalLongPauses = 0;
    let paceSum = 0;
    let paceCount = 0;

    for (let i = 0; i < history.length; i++) {
        const voice = history[i].voice;

        if (!voice) {
            continue;
        }

        totalFillers = totalFillers + voice.fillerCount;
        totalLongPauses = totalLongPauses + voice.longPauses;

        if (voice.wordsPerMinute !== null) {
            paceSum = paceSum + voice.wordsPerMinute;
            paceCount = paceCount + 1;
        }
    }

    const averagePace = paceCount > 0 ? Math.round(paceSum / paceCount) : null;
    const hasVoice = history.some((turn) => turn.voice);

    const tabs = (
        <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setView("overall")} disabled={view === "overall"}>
                Whole interview
            </button>
            <button onClick={() => setView("answers")} disabled={view === "answers"}>
                Each answer
            </button>
        </div>
    );

    // ---------- WHOLE INTERVIEW VIEW ----------
    if (view === "overall") {
        return (
            <div style={pageStyle}>
                <p>Interview for: {role}</p>
                <h2>Results</h2>
                {tabs}

                <div style={cardStyle}>
                <p style={{ fontSize: 32, fontWeight: "bold", margin: 0 }}>
                    {results.overallScore} / 10
                </p>
                <p>
                    {history.length} answers · average talking time {formatTime(averageTalking)} · {totalRepeats} repeat{totalRepeats === 1 ? "" : "s"} asked
                </p>
                <p>{results.overall.summary}</p>
                </div>

                <h3>What went well</h3>
                <ul>
                {results.overall.topStrengths.map((item, index) => (
                    <li key={index}>{item}</li>
                ))}
                </ul>

                <h3>What to work on</h3>
                <ul>
                {results.overall.topImprovements.map((item, index) => (
                    <li key={index}>{item}</li>
                ))}
                </ul>

                <h3>English</h3>
                <p>{results.overall.languageSummary}</p>

                {hasVoice && (
                    <>
                        <h3>Delivery</h3>
                        <p>
                            {totalFillers} filler words · {totalLongPauses} long pauses
                            {averagePace !== null && ` · average pace ${averagePace} words/min`}
                        </p>
                        {results.overall.deliverySummary && <p>{results.overall.deliverySummary}</p>}
                    </>
                )}

                <h3>Answers</h3>
                {history.map((turn, index) => (
                <button key={index} onClick={() => openAnswer(index)} style={{ textAlign: "left" }}>
                    {index + 1}. {turn.isFollowUp ? "Follow-up" : "Main"} · {turn.kind} · {results.reviews[index].finalScore}/10
                    <br />
                    <span style={{ opacity: 0.7 }}>{turn.question}</span>
                </button>
                ))}

                {actionButtons}
                {startError}
            </div>
        );
    }

    // ---------- EACH ANSWER VIEW ----------
    const turn = history[selected];
    const review = results.reviews[selected];

    return (
        <div style={pageStyle}>
            <p>Interview for: {role}</p>
            <h2>Results</h2>
            {tabs}

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button onClick={goPrevious} disabled={selected === 0}>← Previous</button>
                <span>Answer {selected + 1} of {history.length}</span>
                <button onClick={goNext} disabled={selected === history.length - 1}>Next →</button>
            </div>

            <div style={cardStyle}>
                <p style={{ opacity: 0.7, margin: 0 }}>
                {turn.isFollowUp ? "Follow-up" : "Main question"} · {turn.kind} · {review.framework}
                </p>
                <h3>{turn.question}</h3>

                <p><strong>What you said:</strong></p>
                <p style={transcriptStyle}>{turn.answer}</p>

                <p style={{ fontSize: 24, fontWeight: "bold", marginBottom: 0 }}>
                {review.finalScore} / 10
                </p>
                <p style={{ marginTop: 0 }}>
                Content {review.contentScore}/10 − time penalty {review.timePenalty}
                </p>
                <p>
                Talking time {formatTime(turn.timing.talkingSeconds)} (total {formatTime(turn.timing.secondsTaken)}, {turn.timing.repeatCount} repeat{turn.timing.repeatCount === 1 ? "" : "s"}). {review.timeNote}
                </p>
                {turn.voice && <p>Delivery: {describeVoice(turn.voice)}</p>}
            </div>

            <h3>{review.framework} check</h3>
            <ul style={{ listStyle: "none", paddingLeft: 0 }}>
                {review.frameworkParts.map((item, index) => (
                <li key={index}>
                    {item.covered ? "✅" : "❌"} <strong>{item.part}</strong>: {item.note}
                </li>
                ))}
            </ul>

            <h3>What went well</h3>
            <p>{review.strengths}</p>

            <h3>What to improve</h3>
            <p>{review.improvements}</p>

            <h3>English</h3>
            <p>{review.languageNotes}</p>

            {review.deliveryNotes && (
                <>
                    <h3>Delivery</h3>
                    <p>{review.deliveryNotes}</p>
                </>
            )}

            <h3>A stronger answer</h3>
            <p style={transcriptStyle}>{review.betterAnswer}</p>

            {actionButtons}
            {startError}
        </div>
    );
}

export default ResultsScreen;
