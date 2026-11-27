import { askGeminiJson } from "./gemini";


const MIN_MAIN_QUESTIONS = 4;
const MAX_MAIN_QUESTION = 8;
const MAX_FOLLOW_UPS = 2;
const FIRST_QUESTION_SCHEMA = {
    type: "object",
    properties: {
        question: { type: "string" },
        kind: { type: "string", enum: ["behavioral", "technical"] },
    },
    required: ["question", "kind"],
};

function buildContext(role, jobDescription, resumeCv) {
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

export async function getFirstQuestion(role, jobDescription, resumeCv) {
    const prompt = `You are a professional job interviewer running a mock interview.

    ${buildContext(role, jobDescription, resumeCv)}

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
