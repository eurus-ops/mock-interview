import { askGeminiJson } from "./gemini";
import { buildContext } from "./interviewer";


const TIME_RANGES = {
    behavioral: { min: 60, max: 180 },
    technical: { min: 30, max: 150 },
    followUp: { min: 15, max: 120 },
};

// Used if Gemini returns fewer reviews than answers.
const EMPTY_REVIEW = {
    contentScore: 0,
    frameworkParts: [],
    strengths: "",
    improvements: "Gemini didn't return feedback for this answer.",
    deliveryNotes: "",
    languageNotes: "",
    betterAnswer: "",
};

const SCORING_SCHEMA = {
    type: "object",
    properties: {
        answers: {
            type: "array",
            items: {
                type: "object",
                properties: {
                    contentScore: { type: "integer", minimum: 0, maximum: 10 },
                    frameworkParts: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                part: { type: "string" },
                                covered: { type: "boolean" },
                                note: { type: "string" },
                            },
                            required: ["part", "covered", "note"],
                        },
                    },
                    strengths: { type: "string" },
                    improvements: { type: "string" },
                    languageNotes: { type: "string" },
                    deliveryNotes: { type: "string" },
                    betterAnswer: { type: "string" },
                },
                required: ["contentScore", "frameworkParts", "strengths", "improvements", "languageNotes", "deliveryNotes", "betterAnswer"],
            },
        },
        overall: {
            type: "object",
            properties: {
                summary: { type: "string" },
                topStrengths: { type: "array", items: { type: "string" } },
                topImprovements: { type: "array", items: { type: "string" } },
                languageSummary: { type: "string" },
                deliverySummary: { type: "string" },
            },
            required: ["summary", "topStrengths", "topImprovements", "languageSummary", "deliverySummary"],
        },
    },
    required: ["answers", "overall"],
};

function getTimeRange(turn) {
     if (turn.isFollowUp) {
        return TIME_RANGES.followUp;
     }

     if (turn.kind === "technical") {
        return TIME_RANGES.technical;
     }

     return TIME_RANGES.behavioral;
}

function getFramework(turn) {
    if (turn.kind === "technical") {
        return "WHEW";
    }
    
    return "STAR";
}

// Returns { points, reason }. points = how much to take off (0, 1 or 2).
function getTimePenalty(turn) {
    const range = getTimeRange(turn);
    const seconds = turn.timing.talkingSeconds;
    const target = `Target is ${range.min}-${range.max}s.`;

    if (seconds < range.min / 2) {
        return { points: 2, reason: `Way too short (${seconds}s). ${target}` };
    }
    if (seconds < range.min) {
        return { points: 1, reason: `A bit short (${seconds}s). ${target}` };
    }
    if (seconds > range.max + 60) {
        return { points: 2, reason: `Way too long (${seconds}s). ${target}` };
    }
    if (seconds > range.max) {
        return { points: 1, reason: `A bit long (${seconds}s). ${target}` };
    }
    return { points: 0, reason: `Good length (${seconds}s). ${target}` };
}

// One line describing how the answer was delivered (from the voice numbers).
function formatDelivery(voice) {
    if (!voice) {
        return "Delivery: not measured.";
    }

    const thinking = voice.thinkingSeconds === null ? "unknown" : voice.thinkingSeconds + "s";
    const pace = voice.wordsPerMinute === null ? "unknown" : voice.wordsPerMinute + " words per minute";

    return `Delivery: started talking after ${thinking}; ${voice.longPauses} pauses of 3s or more `
        + `(longest ${voice.longestPause}s); ${voice.fillerCount} filler words; pace ${pace}.`;
}

function formatAnswersForScoring(history) {
    const blocks = [];

    for (let i = 0; i < history.length; i++) {
        const turn = history[i];
        const number = i + 1;
        const type = turn.isFollowUp ? "follow-up" : "main";

        const block = `ANSWER ${number} (${type}, ${turn.kind}, framework: ${getFramework(turn)})
            Question: ${turn.question}
            Candidate's spoken answer (transcript): ${turn.answer}
            ${formatDelivery(turn.voice)}`;

        blocks.push(block);
    }

    return blocks.join("\n\n");
}

export async function scoreInterview({ role, jobDescription, resumeCv, history }) {
    const prompt = `You are an experienced, honest interview coach reviewing a finished mock interview.
    
    ${buildContext(role, jobDescription, resumeCv)}
    
    THE INTERVIEW
    (answers are speech-to-text transcripts of what the candidate said out loud;
    filler words like "um" and "uh" are really what they said):
    
    ${formatAnswersForScoring(history)}
    
    Return exactly ${history.length} items in "answers", in the same order.
    For EACH answer:
    - contentScore: 0-10 for the CONTENT only: relevance, depth, clarity, what THEY
      personally did, and the result. Do NOT lower it for grammar or filler words,
      and ignore answer length (the app scores length separately).
      "(no answer given)", or "I don't know" with nothing else, = 0 or 1.
    - frameworkParts: check the answer against its framework, one item per part, in order.
      STAR = Situation, Task, Action, Result.
      WHEW = What (what the concept is), How (how it works / how they did it),
      Example (a concrete example), When (when they used it in real work).
      "When" is optional: if the candidate has no relevant work experience,
      set covered = true and say it's optional in the note.
      covered = true/false. note = one short sentence on what was there or missing.
    - strengths: 1-2 sentences, specific to this answer.
    - improvements: 1-3 specific, actionable fixes.
    - languageNotes: point out grammar mistakes, awkward wording and heavy filler words.
      Quote what they said and give the corrected version, like: "I am work on" -> "I worked on".
      If the English was fine, say so in one sentence.
    - deliveryNotes: 1-2 sentences on HOW they spoke, using the Delivery numbers:
      thinking time before starting (a few seconds is fine; 8s+ is long), long pauses,
      filler words, and pace (about 120-160 words per minute is comfortable; much
      slower sounds hesitant, much faster is hard to follow). Do not let delivery
      change contentScore.
    - betterAnswer: a stronger version of their answer using ONLY facts from their answer
      and resume (do not invent experience). Plain, natural, conversational English that a
      non-native speaker can say comfortably. 4-8 sentences.
    
    For "overall":
    - summary: 2-4 sentences on how the interview went.
    - topStrengths: 2-3 short items.
    - topImprovements: 2-3 short items, most important first.
    - languageSummary: 1-3 sentences on recurring grammar and filler-word patterns.
    - deliverySummary: 1-2 sentences on overall delivery (thinking time, pauses, fillers, pace).
    
    Be direct, like a real coach. Do not inflate scores.`;

    const data = await askGeminiJson(prompt, SCORING_SCHEMA);

    const reviews = [];
    let total = 0;

    for (let i = 0; i < history.length; i++) {
        const turn = history[i];
        const fromGemini = data.answers[i] || EMPTY_REVIEW;
        const penalty = getTimePenalty(turn);
        const finalScore = Math.max(0, fromGemini.contentScore - penalty.points);

        reviews.push({
            ...fromGemini,
            framework: getFramework(turn),
            timePenalty: penalty.points,
            timeNote: penalty.reason,
            finalScore: finalScore
        });

        total = total + finalScore;
    }

    const average = total / history.length;
    const overallScore = Math.round(average * 10) / 10;

    return { reviews, overallScore, overall: data.overall };
}
