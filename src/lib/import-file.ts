import { marked } from "marked";
import mammoth from "mammoth";
import pdf from "pdf-parse";

import { filenameToTitle, textToHtml } from "./format";
import { StoreError } from "./store";

export const SUPPORTED_IMPORT_EXTENSIONS = [".txt", ".md", ".pdf", ".docx"] as const;
export const SUPPORTED_IMPORT_LABEL = ".txt, .md, .pdf, or .docx";
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

export interface ImportedDocument {
  title: string;
  contentHtml: string;
}

function extensionOf(filename: string): string {
  const match = /\.[^.]+$/.exec(filename.toLowerCase());
  return match ? match[0] : "";
}

export function isSupportedImport(filename: string): boolean {
  return SUPPORTED_IMPORT_EXTENSIONS.includes(
    extensionOf(filename) as (typeof SUPPORTED_IMPORT_EXTENSIONS)[number],
  );
}

function markdownToHtml(markdown: string): string {
  try {
    return marked.parse(markdown, { async: false }) as string;
  } catch {
    throw new StoreError("We could not read that Markdown file.");
  }
}

export async function importDocumentFromFile(file: File): Promise<ImportedDocument> {
  if (!isSupportedImport(file.name)) {
    throw new StoreError(
      `Unsupported file type. Upload a ${SUPPORTED_IMPORT_LABEL} file.`,
      415,
    );
  }
  if (file.size === 0) {
    throw new StoreError("That file is empty.", 400);
  }
  if (file.size > MAX_IMPORT_BYTES) {
    throw new StoreError("File is too large. The limit is 2 MB.", 413);
  }

  const extension = extensionOf(file.name);
  let contentHtml: string;
  try {
    if (extension === ".pdf") {
      const parsed = await pdf(Buffer.from(await file.arrayBuffer()));
      contentHtml = textToHtml(parsed.text);
    } else if (extension === ".docx") {
      const parsed = await mammoth.extractRawText({
        buffer: Buffer.from(await file.arrayBuffer()),
      });
      contentHtml = textToHtml(parsed.value);
    } else {
      const text = await file.text();
      contentHtml = extension === ".md" ? markdownToHtml(text) : textToHtml(text);
    }
  } catch (error) {
    if (error instanceof StoreError) throw error;
    throw new StoreError(`We could not read that ${extension.slice(1).toUpperCase()} file.`);
  }
  if (!contentHtml.replace(/<[^>]*>/g, "").trim()) {
    throw new StoreError("That file does not contain readable text.");
  }

  return {
    title: filenameToTitle(file.name),
    contentHtml,
  };
}
