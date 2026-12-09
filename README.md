# Mock Interview

I made this app to practice job interviews. You put in the job description and your résumé, then an AI interviewer asks you questions out loud. You answer by talking, and at the end it scores your whole interview.

There is no answer box and no editing. Whatever you say is your answer, mistakes included. That way you can see what you really need to work on.

It runs locally on your own computer.

---

## What it does

- **AI interviewer**: asks 4 to 8 main questions and up to 2 follow-ups for each one. The follow-ups are based on what you actually said. It mixes behavioral and technical questions based on the job and your résumé.
- **Voice**: the questions are read out loud (browser text-to-speech). Your answers are recorded and turned into text (Groq Whisper).
- **Repeat question**: the recording pauses while the question is read again, and that time doesn't count against you.
- **Stopwatch**: starts when the question is done being read.
- **Scoring at the end**:
  - **STAR** check for behavioral questions (Situation, Task, Action, Result)
  - **WHEW** check for technical questions (What, How, Example, When)
  - A strict 0–10 score for each answer, minus points if the answer is too short or too long
  - What you did well, what to improve, English feedback (it shows what you said and the corrected version), and a better version of your answer using only your own experience
- **Delivery stats** (feedback only, these don't change your score):
  - Thinking time before you start talking
  - Long pauses (3 seconds or more) and the longest one
  - Filler words (um, uh, erm, hmm, ah, "you know", "I mean")
  - Pace in words per minute (around 120–160 is normal)
- **Interview history**: every scored interview gets saved. The sidebar shows one entry per job. Click a job to see all your interviews for it, open any of the results, or click **Continue practicing** to get new questions. It avoids the last 40 questions it asked for that job.
- **End interview**: you can quit early. Only the questions you answered get scored.
- **Errors**: shows simple error messages, and if Gemini is busy it tries a backup model.

---

## Tech stack

| Part | What I used |
|---|---|
| Frontend | React + Vite (JavaScript) |
| Interviewer and scoring | Google Gemini (`@google/genai`), `gemini-3.5-flash-lite` with `gemini-3.5-flash` as backup |
| Speech-to-text | Groq Whisper (`whisper-large-v3-turbo`) through a Vite dev server proxy |
| Text-to-speech | Browser `speechSynthesis` |
| Recording | Browser `MediaRecorder` + Web Audio API (for thinking time and pauses) |
| Résumé upload | `pdfjs-dist` for PDF, `mammoth` for DOCX |
| Saving history | Browser `localStorage` |

---

## What you need

- **Node.js** (v20 or newer) and **npm**
- **Google Chrome or Microsoft Edge** (the mic and the voice work best on these)
- A **microphone**
- Two free API keys:
  - **Gemini:** go to [Google AI Studio](https://aistudio.google.com/) and click Get API key
  - **Groq:** go to [console.groq.com](https://console.groq.com/), then API Keys, then Create API Key

---

## Setup

1. **Clone the repo and install**
   ```bash
   git clone <this-repo-url>
   cd mock-interview
   npm install
   ```

2. **Add your API keys.** Make a file called `.env.local` in the main folder (same folder as `package.json`):
   ```
   VITE_GEMINI_API_KEY=your_gemini_key_here
   GROQ_API_KEY=your_groq_key_here
   ```
   - No quotes and no spaces.
   - `GROQ_API_KEY` doesn't have `VITE_` in front, and that's on purpose. Vite only sends variables that start with `VITE_` to the browser. So the Groq key stays in the dev server and never shows up in the page.
   - `.env.local` is already in `.gitignore`. **Don't commit it and don't screenshot it.**

3. **Run it**
   ```bash
   npm run dev
   ```
   Open **http://localhost:5173** and allow the microphone when the browser asks.

> If you change `.env.local` or `vite.config.js`, stop the server (Ctrl+C) and run `npm run dev` again. Vite only reads them when it starts.

---

## How to use it

1. Type the **role**, paste the **job description**, and drag in your **résumé** (PDF or DOCX) or paste it.
   **Take out your phone number, email and address from the résumé first**, because it gets sent to Gemini.
2. Click **Start interview**. The interviewer reads the question.
3. When it's done reading, the **stopwatch and the recording start**. Answer out loud.
4. Click **Done answering**. Your answer gets turned into text and the next question comes.
5. At the end (or when you click **End interview**) you see your results:
   - **Whole interview:** overall score, summary, what went well, what to work on, English, delivery totals, and the list of answers.
   - **Each answer:** what you said, the score breakdown, timing, delivery stats, the STAR/WHEW check, feedback, and a better answer.
6. Use the **sidebar** to open past interviews, or click **Continue practicing** for new questions for the same job.

### How long your answers should be (talking time, repeats not counted)

| Type of answer | Target | Penalty |
|---|---|---|
| Behavioral main question | 60–180 seconds | −1 if a bit off, −2 if way off |
| Technical main question | 30–150 seconds | same |
| Follow-up | 15–120 seconds | same |

---

## Setting up your mic (for thinking time and pauses)

Thinking time and long pauses are measured from how loud your mic is. If the volume is above `LOUD_LEVEL` (in `src/lib/recorder.js`), the app counts it as you talking. Every mic and setup is different, so if those numbers look wrong (thinking time way too long, missing, or pauses not showing up), do this:

1. In `src/lib/recorder.js`, change this to `true`:
   ```js
   const SHOW_VOLUME = true;
   ```
2. Open DevTools (F12), go to the **Console** tab, and start an interview.
3. After the question is read, stay **quiet for 3 seconds**, then **talk normally for 5 seconds**.
4. Look at the `volume` numbers in the Console:
   - when quiet, something like `0.0000`–`0.0003`
   - when talking, something like `0.0010`–`0.0070`
5. Set `LOUD_LEVEL` **higher than your quiet numbers but lower than most of your talking numbers**:
   ```js
   const LOUD_LEVEL = 0.0008; // this is what works for my quiet mic
   ```
   Random clicks won't mess it up, because it needs 3 loud readings in a row (0.3 seconds).
6. Change `SHOW_VOLUME` back to `false`.

**Do this again every time you change your setup**, like moving your mic, changing the gain knob, changing the input volume in Windows, or using a different mic.

Putting the mic closer or turning up the input volume also helps Whisper understand you better.

---

## Your interview history

### Where it's saved
It's saved in your **browser**, in `localStorage`, under the key `mockInterview.sessions`. It is **not** a file in the project folder.

### How to see it
DevTools (F12) → **Application** → **Local Storage** → `http://localhost:5173` → `mockInterview.sessions`

### How to download it as JSON
1. Open DevTools → **Console** and run this:
   ```js
   copy(localStorage.getItem("mockInterview.sessions"))
   ```
   (`copy()` is a built-in DevTools function. It copies the text to your clipboard.)
2. Paste it in a new file and save it as `interviews.json`.

Each saved interview has your résumé text in it, so check it before you share the file with anyone.

### How to delete it
- **One interview:** click **Delete** on the job's page in the app.
- **Everything:** DevTools → Application → Local Storage → right-click `mockInterview.sessions` → Delete. Or run this in the Console:
  ```js
  localStorage.removeItem("mockInterview.sessions")
  ```
  Then refresh the page.

### How you can lose it without meaning to
- Clearing your browsing data (cookies and site data)
- Opening the app in a different browser (each browser has its own storage)
- Vite running on a different port (`localhost:5174` has its own storage, so it will be empty)

Download it if you want a backup.

---

## Privacy

- **Gemini** gets your role, job description, résumé text and answers. The free tier may use your data to improve Google's products, so **remove your contact info from your résumé** before you start.
- **Groq** gets the audio of your answers. Groq doesn't train on API data.
- **API keys** are only in `.env.local` on your computer. The Groq key never reaches the browser, because the Vite proxy adds it. The Gemini key does reach the browser, which is okay for personal use on your own computer. Don't host this online as it is.
- **History** is only saved in your browser.

---

## Project structure

```
src/
├── App.jsx                     Controls which screen shows (setup → interview → results / job page),
│                               holds the app state, saves interviews, starts and ends interviews
├── components/
│   ├── ResumeDropZone.jsx      Drag and drop for the résumé
│   └── PastInterviews.jsx      Sidebar, one entry per job
├── screens/
│   ├── SetupScreen.jsx         Role, job description, résumé
│   ├── InterviewScreen.jsx     Question, voice, stopwatch, recording, Done / Repeat / End buttons
│   ├── ResultsScreen.jsx       Results for the whole interview and each answer
│   └── JobScreen.jsx           All interviews for one job + Continue practicing
└── lib/
    ├── gemini.js               Calls Gemini, backup model, simple error messages
    ├── interviewer.js          First question, what to do next (follow-up / new question / end), question limits
    ├── scorer.js               Scoring prompt + time penalty
    ├── speech.js               Text-to-speech
    ├── recorder.js             Mic recording + thinking time and pause detection
    ├── transcribe.js           Sends audio to Groq Whisper (verbose_json), returns text + delivery stats
    ├── voiceStats.js           Counts filler words and pace from the transcript
    ├── storage.js              Saves, loads, deletes from localStorage, groups by job
    └── resumeReader.js         Turns PDF / DOCX into text
vite.config.js                  React plugin + /groq proxy (adds the Groq key)
```

---

## If something goes wrong

| Problem | What to do |
|---|---|
| "Couldn't use the microphone" | Click the lock icon in the address bar, allow the mic, and refresh. Close other apps that are using the mic. |
| "Groq rejected the API key" / 401 | Check `GROQ_API_KEY` in `.env.local` (no `VITE_`), then restart `npm run dev`. |
| Groq 404 | The `/groq` proxy isn't working. Make sure `vite.config.js` is in the main folder and restart. |
| "Gemini rejected the request" | Check `VITE_GEMINI_API_KEY` in `.env.local`, then restart. |
| "Gemini is overloaded" / free limit | Wait a minute and try again. If scoring failed, click **Try scoring again**. Your answers are not lost. |
| The interviewer's voice doesn't play | Use Chrome or Edge, and click somewhere on the page first. |
| Thinking time / pauses look wrong | Set up your mic again (see above). |
| The results page is blank | Open DevTools → Console and read the red error. |
| History is gone | See "How you can lose it without meaning to" above. |

To check if the Groq proxy and key work, open `http://localhost:5173/groq/openai/v1/models`. You should see a JSON list of models.

---

## Limitations

- It only runs locally. The Groq proxy only works while `npm run dev` is running.
- Delivery stats are not 100% exact. Filler words and pace come from Whisper's transcript, and Whisper sometimes cleans up how you talk.
- Thinking time and pauses depend on your mic setup.
- History is saved per browser and per port.
