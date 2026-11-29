let currentUtterance = null;

function unhookCurrent() {
  if (currentUtterance !== null) {
    currentUtterance.onend = null;
  }
}

export function speak(text, onEnd) {
    if (!("speechSynthesis" in window)) {
        return;
    }

    unhookCurrent();

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1; 

    if (onEnd) {
        utterance.onend = onEnd;
    }

    currentUtterance = utterance;

    window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (!("speechSynthesis" in window)) {
    return;
  }

  unhookCurrent();

  window.speechSynthesis.cancel();
}
