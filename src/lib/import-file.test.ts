import { describe, expect, it } from "vitest";

import { importDocumentFromFile } from "./import-file";

describe("file import", () => {
  it("converts a Markdown file into a titled document", async () => {
    const file = new File(["# Launch notes\n\n- Alpha\n- Beta"], "launch-notes.md", {
      type: "text/markdown",
    });

    const imported = await importDocumentFromFile(file);

    expect(imported.title).toBe("launch notes");
    expect(imported.contentHtml).toContain("<h1>Launch notes</h1>");
    expect(imported.contentHtml).toContain("<li>Alpha</li>");
  });

  it("escapes plain text and preserves paragraphs", async () => {
    const file = new File(["First <script>alert(1)</script>\n\nSecond"], "notes.txt", {
      type: "text/plain",
    });

    const imported = await importDocumentFromFile(file);

    expect(imported.contentHtml).toContain("&lt;script&gt;");
    expect(imported.contentHtml).toContain("<p>First");
    expect(imported.contentHtml).toContain("<p>Second</p>");
  });

  it("rejects unsupported file types", async () => {
    const file = new File(["pdf content"], "report.pdf");

    await expect(importDocumentFromFile(file)).rejects.toMatchObject({
      status: 415,
    });
  });
});
