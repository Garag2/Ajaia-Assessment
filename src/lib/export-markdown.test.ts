import { describe, expect, it } from "vitest";

import { documentToMarkdown, markdownFilename } from "./export-markdown";

describe("Markdown export", () => {
  it("converts headings, emphasis, lists, and links", () => {
    const markdown = documentToMarkdown(
      "Launch notes",
      '<h2>Plan</h2><p>Some <strong>bold</strong> and <em>italic</em> text.</p><ul><li><p>One</p></li><li><p>Two</p></li></ul><p><a href="https://example.com" rel="noopener noreferrer nofollow">Link</a></p>',
    );

    expect(markdown).toContain("# Launch notes");
    expect(markdown).toContain("## Plan");
    expect(markdown).toContain("**bold**");
    expect(markdown).toContain("*italic*");
    expect(markdown).toMatch(/-\s+One/);
    expect(markdown).toContain("[Link](https://example.com)");
  });

  it("does not duplicate a heading that already matches the title", () => {
    const markdown = documentToMarkdown(
      "Welcome to Ajaia Docs",
      "<h1>Welcome to Ajaia Docs</h1><p>Body</p>",
    );

    expect(markdown.match(/^# Welcome to Ajaia Docs$/gm)).toHaveLength(1);
    expect(markdown).toContain("Body");
  });

  it("creates a safe download filename", () => {
    expect(markdownFilename("Q1 Product Brief")).toBe("q1-product-brief.md");
    expect(markdownFilename("!!!")).toBe("document.md");
  });
});
