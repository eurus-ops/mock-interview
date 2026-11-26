import { useState } from "react";
import { readResumeFile } from "../lib/resumeReader";


function ResumeDropZone({ onTextExtracted, fileName }) {
    const [isDragging, setIsDragging] = useState(false);
    const [reading, setReading] = useState(false);
    const [error, setError] = useState("");

    async function handleFile(file) {
        if (!file) {
            setError("No file.");
            return;
        }

        setError("");
        setReading(true);

        try {
            const text = await readResumeFile(file);
            onTextExtracted(text, file.name);
        } catch (err) {
            setError(err.message);
        }

        setReading(false);
    }

    function handleDragOver(event) {
        event.preventDefault();
        setIsDragging(true);
    }

    function handleDragLeave() {
        setIsDragging(false);
    }

    function handleDrop(event) {
        event.preventDefault();
        setIsDragging(false);
        handleFile(event.dataTransfer.files[0]);
    }

    return (
        <div>
            <label
                htmlFor="resumeCvFile"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                style={{
                    display: "block",
                    padding: 24,
                    border: "2px dashed",
                    borderColor: isDragging ? "#4ea1ff" : "#666",
                    borderRadius: 8,
                    textAlign: "center",
                    cursor: "pointer",
                }}
            >
                {reading
                    ? "Reading file..."
                    : "Drag your résumé/CV here (.pdf or .docx), or click to choose a file"}
            </label>

            <input
                id="resumeFile"
                type="file"
                accept=".pdf,.docx"
                style={{ display: "none" }}
                onChange={
                    (event) => {
                        handleFile(event.target.files[0]); 
                        event.target.value = "";
                    }
                }
            />

            {fileName && !reading && !error && (
                <p>Loaded {fileName}. Check the text below and remove your contact info.</p>
            )}
            {error && <p style={{ color: "red" }}>{error}</p>}
        </div>
    );
}

export default ResumeDropZone;
