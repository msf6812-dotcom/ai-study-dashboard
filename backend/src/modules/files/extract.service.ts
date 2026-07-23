/**
 * ============================================================================
 *  extract.service.ts — pull readable text out of an uploaded file.
 * ============================================================================
 *
 *  Different file types store text in totally different ways:
 *    • .txt / .md / .csv → the text IS the file, just read it.
 *    • .docx             → a zipped bundle of XML; the "mammoth" library reads it.
 *    • .pdf              → a complex format; the "pdf-parse" library reads it.
 *    • images / .pptx    → we save the file but can't easily read text yet
 *                          (images would need OCR — a future upgrade).
 *
 *  We return the extracted text plus an optional "note" explaining anything
 *  the student should know (e.g. "this type isn't readable yet").
 * ============================================================================
 */

import mammoth from "mammoth";
// pdf-parse v2 gives us a PDFParse class that reads text from a PDF buffer.
import { PDFParse } from "pdf-parse";

export type ExtractResult = { text: string; note: string };

export async function extractText(
  buffer: Buffer,
  filename: string
): Promise<ExtractResult> {
  // The file extension (lowercased) tells us how to read it.
  const ext = filename.toLowerCase().split(".").pop() ?? "";

  try {
    // Plain text files — just decode the bytes as text.
    if (["txt", "text", "md", "markdown", "csv", "rtf"].includes(ext)) {
      return { text: buffer.toString("utf-8"), note: "" };
    }

    // Word documents.
    if (ext === "docx") {
      const result = await mammoth.extractRawText({ buffer });
      return { text: result.value.trim(), note: "" };
    }

    // PDF documents.
    if (ext === "pdf") {
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      const result = await parser.getText();
      const text = result.text.trim();
      if (!text) {
        return {
          text: "",
          note: "This PDF has no selectable text (it may be a scanned image).",
        };
      }
      return { text, note: "" };
    }

    // Everything else: we saved the file, but can't read text from it (yet).
    return {
      text: "",
      note: `Saved! Automatic text-reading isn't supported for .${ext} files yet (images would need OCR).`,
    };
  } catch (err) {
    console.error(`extractText failed for ${filename}:`, err);
    return { text: "", note: "Sorry — couldn't read text from this file." };
  }
}
