import { describe, expect, it } from "vitest";
import drafts from "../../../docs/journal-drafts.json";
import { articleInput, defaultCategories, isPublic } from "./schema";
import { JournalError, writeArticle } from "./store";

const input = articleInput.parse(Object.fromEntries(Object.entries(drafts[0]).filter(([key]) => key !== "status")));
const initial = () => ({ articles: [], categories: defaultCategories });

describe("journal editorial workflow", () => {
  it("accepts all five initial drafts without approving publication", () => {
    const journal = initial();
    for (const { status, ...entry } of drafts) {
      expect(status).toBe("draft");
      const article = writeArticle(journal, articleInput.parse(entry), { status: "draft", publicationDate: null });
      expect(isPublic(article)).toBe(false);
    }
    expect(journal.articles).toHaveLength(5);
  });

  it("shows scheduled articles only once due", () => {
    const date = "2030-01-01T00:00:00.000Z";
    const article = writeArticle(initial(), input, { status: "scheduled", publicationDate: date });
    expect(isPublic(article, Date.parse(date) - 1)).toBe(false);
    expect(isPublic(article, Date.parse(date))).toBe(true);
  });

  it("reserves previous public slugs across unpublish and republish", () => {
    const journal = initial();
    const publicationDate = "2025-01-01T00:00:00Z";
    const published = writeArticle(journal, input, { status: "published", publicationDate });
    const draft = writeArticle(journal, input, { ...published, status: "draft", publicationDate: null });
    const renamed = writeArticle(journal, { ...input, slug: "new-slug" }, { ...draft, status: "published", publicationDate });
    expect(renamed.redirects).toEqual([input.slug]);
    expect(renamed.firstPublishedAt).toBe(publicationDate);
    expect(() => writeArticle(journal, input, { ...renamed })).toThrow(/slug/);
    expect(() => writeArticle(journal, input, { status: "draft", publicationDate: null })).toThrow(/slug/);
    expect(() => writeArticle(journal, input, { ...draft, status: "draft" })).toThrow(/changed/);
  });

  it("identifies normalized duplicate content across slugs", () => {
    const journal = initial();
    const options = { status: "draft", publicationDate: null } as const;
    writeArticle(journal, input, options);
    expect(() => writeArticle(journal, { ...input, slug: "copy", body: input.body.toUpperCase().replaceAll("\n", " ") }, options)).toThrow(JournalError);
  });

  it("rejects unsafe canonical schemes and agent publication fields", () => {
    expect(articleInput.safeParse({ ...input, canonical: "javascript:alert(1)" }).success).toBe(false);
    expect(articleInput.safeParse({ ...input, status: "published" }).success).toBe(false);
  });
});
