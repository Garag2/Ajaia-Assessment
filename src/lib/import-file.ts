import { marked } from "marked";

import { filenameToTitle, textToHtml } from "./format";
import { StoreError } from "./store";

export const SUPPORTED_IMPORT_EXTENSIONS = [".txt", ".md"] as const;
export const SUPPORTED_IMPORT_LABEL = ".txt or .md";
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

  const text = await file.text();
  const extension = extensionOf(file.name);
  const contentHtml =
    extension === ".md" ? markdownToHtml(text) : textToHtml(text);

  return {
    title: filenameToTitle(file.name),
    contentHtml,
  };
}
