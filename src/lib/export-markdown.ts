import TurndownService from "turndown";

const turndown = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
  codeBlockStyle: "fenced",
  emDelimiter: "*",
  strongDelimiter: "**",
});

turndown.keep(["u"]);

export function htmlToMarkdown(html: string): string {
  return turndown.turndown(html).trim();
}

export function documentToMarkdown(title: string, html: string): string {
  const heading = (title.trim() || "Untitled document").replace(/\s+/g, " ");
  const body = htmlToMarkdown(html);
  const firstLine = body.split("\n", 1)[0]?.trim() ?? "";
  const bodyAlreadyStartsWithTitle =
    firstLine.startsWith("# ") &&
    firstLine.slice(2).replace(/\s+/g, " ").trim().toLowerCase() ===
      heading.toLowerCase();

  if (bodyAlreadyStartsWithTitle) {
    return `${body}\n`;
  }

  return `# ${heading}\n\n${body}\n`;
}

export function markdownFilename(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "document"}.md`;
}
