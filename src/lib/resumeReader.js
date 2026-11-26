import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth/mammoth.browser";


pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

async function readPdf(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
    const pages = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        const pageText = content.items.map((item) => item.str).join(" ");
        pages.push(pageText);
    }

    return pages.join("\n\n");
}

async function readDocx(file) {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value
}

export async function readResumeFile(file) {
    const name = file.name.toLowerCase();
    let text;

    if (name.endsWith(".pdf")) {
        text = await readPdf(file);
    } else if (name.endsWith(".docx")) {
        text = await readDocx(file);
    } else {
        throw new Error(
            "Only .pdf and .docx files are supported. (Old .doc: open it in Word and Save As .docx.)"
        );
    }

    text = text.trim();

    if (text == "") {
        throw new Error(
            "No text found in that file. If it's a scanned PDF, paste your résumé as text instead."
        );
    }

    return text;
}
