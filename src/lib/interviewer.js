import { askGeminiJson } from "./gemini";


const MIN_MAIN_QUESTIONS = 4;
const MAX_MAIN_QUESTION = 8;
const MAX_FOLLOW_UPS = 2;
// Only the most recent questions are blocked; older ones can come back.
const MAX_AVOID_QUESTIONS = 40;
const FIRST_QUESTION_SCHEMA = {
    type: "object",
    properties: {
        question: { type: "string" },
        kind: { type: "string", enum: ["behavioral", "technical"] },
    },
    required: ["question", "kind"],
};

// Exported so scorer.js can reuse the same context block.
export function buildContext(role, jobDescription, resumeCv) {
    return `ROLE: ${role}

    JOB DESCRIPTION:
    ${jobDescription}

    CANDIDATE RESUME/CV:
    ${resumeCv}`
}

// make "history" list of objects
function formatHistory(history) {
    const blocks = [];

    for (let i = 0; i < history.length; i++) {
        const turn = history[i];
        const number = i + 1;
        const type = turn.isFollowUp ? "follow-up" : "main";

        const questionLine = `Q${number} (${type}, ${turn.kind}): ${turn.question}`;
        const answerLine = `A${number}: ${turn.answer}`;
        const block = questionLine + "\n" + answerLine;

        blocks.push(block);
    }

    return blocks.join("\n\n");
}

// Questions from earlier practice interviews, so Gemini doesn't repeat them.
// Questions from earlier practice interviews, so Gemini doesn't repeat them.
// pastQuestions should be newest first; only the newest MAX_AVOID_QUESTIONS are sent.
function formatPastQuestions(pastQuestions) {
    if (pastQuestions.length === 0) {
        return "";
    }

    const recent = pastQuestions.slice(0, MAX_AVOID_QUESTIONS);
    const lines = [];

    for (let i = 0; i < recent.length; i++) {
        lines.push("- " + recent[i]);
    }

    return `QUESTIONS ALREADY ASKED IN EARLIER PRACTICE INTERVIEWS
    (avoid repeating these; choose different topics when you can.
    If you've run out of good new topics for this job, you may reuse one, reworded):
    ${lines.join("\n")}`;
}

function getAllowedActions(mainCount, targetMain, followUpCount) {
    const allowed = [];
    if (followUpCount < MAX_FOLLOW_UPS) {
        allowed.push("follow_up");
    }
    if (mainCount < targetMain) {
        allowed.push("new_question");
    } else {
        allowed.push("end");
    }
    return allowed;
}

export function pickTargetMainQuestions() {
    const range = MAX_MAIN_QUESTION - MIN_MAIN_QUESTIONS + 1;
    return Math.floor(Math.random() * range) + MIN_MAIN_QUESTIONS;
}

export async function getFirstQuestion(role, jobDescription, resumeCv, pastQuestions = []) {
    const prompt = `You are a professional job interviewer running a mock interview.

    ${buildContext(role, jobDescription, resumeCv)}

    ${formatPastQuestions(pastQuestions)}

    Start the interview with your opening question, the way a real interviewer would.
    A short greeting is fine. Ask exactly ONE question.
    Set "kind" to "behavioral" or "technical" depending on the question.`;

    return await askGeminiJson(prompt, FIRST_QUESTION_SCHEMA);
}

export async function getNextStep({
    role,
    jobDescription,
    resumeCv,
    history,
    mainCount,
    targetMain,
    followUpCount,
    pastQuestions = [],
}) {
    const allowed = getAllowedActions(mainCount, targetMain, followUpCount);

    if (allowed.length === 1 && allowed[0] === "end") {
        return { action: "end", question: "", kind: "behavioral" };
    }

    const schema = {
        type: "object",
        properties: {
        action: { type: "string", enum: allowed },
        question: { type: "string" },
        kind: { type: "string", enum: ["behavioral", "technical"] },
        },
        required: ["action", "question", "kind"],
    };

    const prompt = `You are a professional job interviewer in the middle of a mock interview.

    ${buildContext(role, jobDescription, resumeCv)}

    ${formatPastQuestions(pastQuestions)}

    INTERVIEW SO FAR:
    ${formatHistory(history)}

    Decide what to do next. You may ONLY choose one of: ${allowed.join(", ")}.
    - follow_up: ask about the candidate's LAST answer. Dig into what was vague,
    missing (like the result, or what THEY personally did), or worth going deeper on.
    - new_question: ask a new main question on a different topic than any before.
    Mix behavioral and technical questions that fit this job and this resume.
    - end: the interview is over. Set "question" to an empty string.

    Rules:
    - Ask exactly ONE short, clear question, the way a real interviewer would say it.
    - Do NOT give feedback, scores, or praise. Feedback comes at the end.
    - No greetings.
    - Set "kind" to "behavioral" or "technical".`;

    return await askGeminiJson(prompt, schema);
}
