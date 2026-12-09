let mediaRecorder = null;
let micStream = null;
let audioPieces = [];

const CHECK_EVERY_MS = 100;
const LOUD_LEVEL = 0.0009;          // Set this from YOUR mic (see SHOW_VOLUME). This is setup for my own mic cuz my setup is dogshit im far away from my mic.
const LOUD_CHECKS_NEEDED = 3;     // 3 loud checks in a row = 0.3 s, ignores clicks and bumps
const LONG_PAUSE_MS = 3000;

// Set to true to print the mic volume in the Console every 100 ms.
// Watch the numbers while silent, then while talking, and set LOUD_LEVEL
// between the two. Set back to false when done.
const SHOW_VOLUME = false;

let audioContext = null;
let analyser = null;
let volumeTimer = null;
let recordedMs = 0;
let loudChecksInARow = 0;
let firstSoundMs = null;
let quietMs = 0;
let longPauses = 0;
let longestPauseMs = 0;

// Current mic volume: the RMS (root mean square) of the latest sound samples.
function getVolume() {
    const samples = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(samples);

    let sumOfSquares = 0;

    for (let i = 0; i < samples.length; i++) {
        sumOfSquares = sumOfSquares + samples[i] * samples[i];
    }

    return Math.sqrt(sumOfSquares / samples.length);
}

function checkVolume() {
    // Only count time while actually recording (not paused for a repeat).
    if (mediaRecorder === null || mediaRecorder.state !== "recording") {
        return;
    }

    recordedMs = recordedMs + CHECK_EVERY_MS;

    const volume = getVolume();
    const isLoud = volume >= LOUD_LEVEL;

    if (SHOW_VOLUME) {
        console.log("volume", volume.toFixed(4), isLoud ? "LOUD" : "");
    }

    // Before they start talking: look for the first real sound.
    if (firstSoundMs === null) {
        if (isLoud) {
            loudChecksInARow = loudChecksInARow + 1;

            if (loudChecksInARow >= LOUD_CHECKS_NEEDED) {
                firstSoundMs = recordedMs - LOUD_CHECKS_NEEDED * CHECK_EVERY_MS;
            }
        } else {
            loudChecksInARow = 0;
        }
        return;
    }

    // After they started: measure quiet stretches.
    if (isLoud) {
        // Talking again, so the quiet stretch (if any) was a pause.
        if (quietMs >= LONG_PAUSE_MS) {
            longPauses = longPauses + 1;
        }
        if (quietMs > longestPauseMs) {
            longestPauseMs = quietMs;
        }
        quietMs = 0;
    } else {
        quietMs = quietMs + CHECK_EVERY_MS;
    }
}

function startVolumeWatch(stream) {
    audioContext = new AudioContext();
    audioContext.resume();

    const source = audioContext.createMediaStreamSource(stream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);

    recordedMs = 0;
    loudChecksInARow = 0;
    firstSoundMs = null;
    quietMs = 0;
    longPauses = 0;
    longestPauseMs = 0;
    volumeTimer = setInterval(checkVolume, CHECK_EVERY_MS);
}

function stopVolumeWatch() {
    if (volumeTimer !== null) {
        clearInterval(volumeTimer);
        volumeTimer = null;
    }

    if (audioContext !== null) {
        audioContext.close();
        audioContext = null;
        analyser = null;
    }
}

function roundToOneDecimal(milliseconds) {
    return Math.round(milliseconds / 100) / 10;
}

// { thinkingSeconds, longPauses, longestPause } measured from the mic.
// thinkingSeconds is null if no speech was heard.
function getMicStats() {
    return {
        thinkingSeconds: firstSoundMs === null ? null : roundToOneDecimal(firstSoundMs),
        longPauses: longPauses,
        longestPause: roundToOneDecimal(longestPauseMs),
    };
}

// ---------- Recording ----------

function turnOffMic() {
    if (micStream === null) {
        return;
    }

    const tracks = micStream.getTracks();

    tracks.forEach(track => {
        track.stop()
    });

    micStream = null;
}

export async function startRecording() {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioPieces = [];
    mediaRecorder = new MediaRecorder(micStream);

    mediaRecorder.ondataavailable = (event) => {
        audioPieces.push(event.data);
    }

    mediaRecorder.start();
    startVolumeWatch(micStream);
}

export function pauseRecording() {
    if (mediaRecorder !== null && mediaRecorder.state === "recording") {
        mediaRecorder.pause();
    }
}

export function resumeRecording() {
    if (mediaRecorder !== null && mediaRecorder.state === "paused") {
        mediaRecorder.resume();
    }
}

// onDone receives (audioBlob, micStats).
export function stopRecording(onDone) {
    if (mediaRecorder === null) {
        return;
    }

    mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioPieces, { type: mediaRecorder.mimeType });
        const micStats = getMicStats();
        stopVolumeWatch();
        turnOffMic()
        onDone(audioBlob, micStats);
    }

    mediaRecorder.stop();
}

export function cancelRecording() {
    if (mediaRecorder !== null && mediaRecorder.state !== "inactive") {
        mediaRecorder.onstop = null;
        mediaRecorder.stop();
    }

    stopVolumeWatch();
    turnOffMic();
}