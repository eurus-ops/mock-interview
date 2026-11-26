import { askGemini } from "./gemini";

function buildFirstQuestionPrompt(role, jobDescription, resume_cv) {
    return `You are a professional job interviewer running a mock interview.

    ROLE: ${role}

    JOB DESCRIPTION:
    ${jobDescription}

    CANDIDATE RESUME/CV:
    ${resume_cv}

    Start the interview. Ask your opening question, the way a real interviewer would.
    Reply with ONLY the question itself. No greeting, no labels, no explanation.`
}

export async function getFirstQuestion(role, jobDescription, resume_cv) {
    const prompt = buildFirstQuestionPrompt(role, jobDescription, resume_cv);
    const question = await askGemini(prompt);
    return question.trim();
}
