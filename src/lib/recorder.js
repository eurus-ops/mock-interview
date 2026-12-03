let mediaRecorder = null;
let micStream = null;
let audioPieces = [];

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

export function stopRecording(onDone) {
    if (mediaRecorder === null) {
        return;
    }

    mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioPieces, { type: mediaRecorder.mimeType });
        turnOffMic()
        onDone(audioBlob);
    }

    mediaRecorder.stop();
}

export function cancelRecording() {
    if (mediaRecorder !== null && mediaRecorder.state !== "inactive") {
        mediaRecorder.onstop = null;
        mediaRecorder.stop();
    }

    turnOffMic();
}
