// Delivery numbers for one spoken answer, worked out from Whisper's segments.
// A segment is one chunk of speech with a start and end time (in seconds from
// the start of the recording), like { start: 2.4, end: 6.1, text: "So at Oracle..." }.
// The gap between one segment's end and the next one's start is silence.
//
// These are approximate: Whisper decides where segments split, and a short pause
// inside a segment isn't visible.

const LONG_PAUSE_SECONDS = 3;

// Whisper sometimes "hears" words in silence. Segments it thinks are probably
// not speech are skipped.
const NO_SPEECH_LIMIT = 0.6;

const FILLER_WORDS = ["um", "umm", "uh", "uhh", "uhm", "erm", "er", "hmm", "ah"];
const FILLER_PHRASES = ["you know", "i mean"];

function roundToOneDecimal(number) {
    return Math.round(number * 10) / 10;
}

function countWords(text) {
    const words = text.trim().split(/\s+/);

    if (words.length === 1 && words[0] === "") {
        return 0;
    }

    return words.length;
}

function countFillers(text) {
    const lower = text.toLowerCase();

    // Split on anything that isn't a letter or apostrophe, so "um," and "Um." both count.
    const words = lower.split(/[^a-z']+/);
    let count = 0;

    for (let i = 0; i < words.length; i++) {
        if (FILLER_WORDS.includes(words[i])) {
            count = count + 1;
        }
    }

    for (let i = 0; i < FILLER_PHRASES.length; i++) {
        const pieces = lower.split(FILLER_PHRASES[i]);
        count = count + (pieces.length - 1);
    }

    return count;
}

// Returns { thinkingSeconds, longPauses, longestPause, fillerCount, wordsPerMinute }.
// thinkingSeconds and wordsPerMinute are null when there isn't enough speech to tell.
export function getVoiceStats(segments, text) {
    const fillerCount = countFillers(text);

    const spoken = segments.filter((segment) => {
        const noSpeech = segment.no_speech_prob ?? 0;
        return noSpeech < NO_SPEECH_LIMIT && segment.text.trim() !== "";
    });

    if (spoken.length === 0) {
        return { thinkingSeconds: null, longPauses: 0, longestPause: 0, fillerCount, wordsPerMinute: null };
    }

    // Silence before the first word = thinking time.
    const thinkingSeconds = roundToOneDecimal(spoken[0].start);

    // Silence between segments = pauses.
    let longPauses = 0;
    let longestPause = 0;

    for (let i = 1; i < spoken.length; i++) {
        const gap = spoken[i].start - spoken[i - 1].end;

        if (gap >= LONG_PAUSE_SECONDS) {
            longPauses = longPauses + 1;
        }
        if (gap > longestPause) {
            longestPause = gap;
        }
    }

    // Pace = words per minute of actual speaking (first word to last word).
    const speakingSeconds = spoken[spoken.length - 1].end - spoken[0].start;
    let wordsPerMinute = null;

    if (speakingSeconds >= 5) {
        wordsPerMinute = Math.round(countWords(text) / (speakingSeconds / 60));
    }

    return {
        thinkingSeconds,
        longPauses,
        longestPause: roundToOneDecimal(longestPause),
        fillerCount,
        wordsPerMinute,
    };
}
