// Saves finished interviews in the browser's localStorage, so they survive a refresh.
// localStorage only stores text, so the list is turned into JSON text to save it
// and parsed back into objects to load it.
//
// Each saved interview ("session") is stored on its own. They are grouped into
// jobs when shown: interviews with the same role + job description = one job.

const STORAGE_KEY = "mockInterview.sessions";

// Returns the saved interviews, newest first. Returns [] if nothing is saved yet
// or the saved text is broken.
export function loadSessions() {
    try {
        const text = localStorage.getItem(STORAGE_KEY);

        if (text === null) {
            return [];
        }

        const sessions = JSON.parse(text);

        if (!Array.isArray(sessions)) {
            return [];
        }

        return sessions;
    } catch (problem) {
        console.warn("Couldn't load saved interviews.", problem);
        return [];
    }
}

// Writes the whole list. Returns true if it worked, false if the browser refused
// (for example, storage is full).
function writeSessions(sessions) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
        return true;
    } catch (problem) {
        console.warn("Couldn't save interviews.", problem);
        return false;
    }
}

// Adds one interview to the front of the list.
// Returns { sessions, saved }: the new list, and whether it was actually stored.
export function saveSession(session) {
    const sessions = [session, ...loadSessions()];
    const saved = writeSessions(sessions);

    return { sessions, saved };
}

// Removes one interview by id. Returns the new list.
export function deleteSession(id) {
    const sessions = loadSessions().filter((session) => session.id !== id);
    writeSessions(sessions);

    return sessions;
}

// The text that identifies a job. Same role + same job description = same job.
// Lowercase and trimmed so "IBM Developer " and "ibm developer" still match.
export function getJobKey(role, jobDescription) {
    const cleanRole = role.trim().toLowerCase();
    const cleanDescription = jobDescription.trim().toLowerCase();

    return cleanRole + "|" + cleanDescription;
}

// Groups the sessions into jobs. Returns an array of
// { key, role, jobDescription, resumeCv, sessions } with the job used most
// recently first. resumeCv comes from that job's newest interview.
export function groupSessionsByJob(sessions) {
    const jobs = [];

    // sessions are newest first, so the first one seen for each job is its newest.
    for (let i = 0; i < sessions.length; i++) {
        const session = sessions[i];
        const key = getJobKey(session.role, session.jobDescription);
        let job = jobs.find((item) => item.key === key);

        if (!job) {
            job = {
                key: key,
                role: session.role,
                jobDescription: session.jobDescription,
                resumeCv: session.resumeCv,
                sessions: []
            };

            jobs.push(job);
        }

        job.sessions.push(session);
    }

    return jobs;
}
