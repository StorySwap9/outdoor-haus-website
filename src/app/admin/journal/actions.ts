"use server";

import { articleSections } from "@/lib/journal/article-layout";
import { createHash } from "node:crypto";
import starterDrafts from "../../../../docs/journal-drafts.json";
import { redirect } from "next/navigation";
import { deleteMedia, uploadMedia } from "@/lib/journal/media";
import { isJournalAdmin } from "@/lib/journal/auth";
import { articleInput, categorySchema, galleryDetail, isPublic, type Article } from "@/lib/journal/schema";
import { JournalError, JournalStorageError, contentFingerprint, mutateJournal, readJournal, writeArticle } from "@/lib/journal/store";

const dashboard = "/admin/journal";

async function authorize() {
  if (!await isJournalAdmin()) redirect(dashboard);
}

function text(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

async function result(success: string, work: () => Promise<void>, articleId = "") {
  let message = success;
  let failed = false;
  try {
    await work();
  } catch (error) {
    failed = true;
    message = error instanceof JournalError || error instanceof JournalStorageError ? error.message : "Journal operation failed. Check storage configuration and try again.";
  }
  const params = new URLSearchParams({ [failed ? "error" : "notice"]: message });
  if (articleId) params.set("edit", articleId);
  redirect(`${dashboard}?${params}`);
}

function existingArticle(articles: Article[], id: string, revision: number) {
  const article = articles.find((entry) => entry.id === id);
  if (!article || article.revision !== revision) throw new JournalError("This article changed. Reload and try again.");
  return article;
}

async function cleanAfterSave(ids: string[]) {
  await Promise.all(ids.map(deleteMedia));
}

export async function saveArticle(form: FormData) {
  await authorize();
  const id = text(form, "id");
  await result("Article saved.", async () => {
    const action = text(form, "intent");
    const revision = Number(text(form, "revision"));
    if (action === "delete") {
      const current = existingArticle((await readJournal()).articles, id, revision);
      await mutateJournal((journal) => {
        existingArticle(journal.articles, id, revision);
        const publicSlugs = isPublic(current) || current.wasPublic ? [current.slug] : [];
        journal.retiredSlugs = [...new Set([...(journal.retiredSlugs ?? []), ...publicSlugs, ...current.redirects])];
        journal.articles = journal.articles.filter((article) => article.id !== id);
      });
      await cleanAfterSave([
        ...(current.cover && current.coverInBlob ? [current.cover] : []),
        ...(current.gallery ?? []).map((image) => image.id),
      ]);
      return;
    }

    const fields = ["title", "slug", "excerpt", "body", "category", "author", "coverAlt", "coverCaption", "seoTitle",
      "metaDescription", "canonical", "primaryKeyword", "editorialNotes"];
    const parsed = articleInput.safeParse({
      ...Object.fromEntries(fields.map((field) => [field, text(form, field)])),
      secondaryKeywords: text(form, "secondaryKeywords").split(",").map((word) => word.trim()).filter(Boolean),
      service: text(form, "service") || undefined,
      featured: form.has("featured"),
    });
    if (!parsed.success) throw new JournalError(parsed.error.issues.map((issue) => issue.path.join(".") + " " + issue.message).join(". ").slice(0, 400));

    const rawDate = text(form, "publicationDate");
    const when = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(rawDate) ? Date.parse(rawDate + ":00+04:00") : NaN;
    if (action === "schedule" && (!(when > Date.now()) ||
        new Date(when + 4 * 60 * 60 * 1000).toISOString().slice(0, 16) !== rawDate)) {
      throw new JournalError("Enter a valid future publication time in Dubai time.");
    }
    const existing = id ? existingArticle((await readJournal()).articles, id, revision) : undefined;
    const file = form.get("cover");
    const hasUpload = file instanceof File && file.size > 0;
    const removeCover = form.has("removeCover");
    if ((hasUpload || (existing?.cover && !removeCover)) && !parsed.data.coverAlt) {
      throw new JournalError("Enter alt text for the cover image.");
    }
    const upload = hasUpload ? await uploadMedia(file) : undefined;
    await mutateJournal((journal) => {
      const current = journal.articles.find((article) => article.id === id);
      const status: Article["status"] = action === "publish" ? "published" : action === "schedule" ? "scheduled" : "draft";
      const publicationDate = status === "published"
        ? current?.publicationDate && Date.parse(current.publicationDate) <= Date.now()
          ? current.publicationDate : new Date().toISOString()
        : status === "scheduled" ? new Date(when).toISOString() : null;
      const stages = new Set(current?.gallery?.map((image) => image.stage));
      if (status !== "draft" && stages.has("before") !== stages.has("after")) {
        throw new JournalError("Add both a Before and an After image before approving the comparison.");
      }
      const cover = upload ?? (removeCover ? null : undefined);
      writeArticle(journal, parsed.data, { id: id || undefined, revision, status, publicationDate, cover,
        coverInBlob: cover === undefined ? undefined : !!upload });
    });
    if ((upload || removeCover) && existing?.cover && existing.coverInBlob) await deleteMedia(existing.cover);
  }, text(form, "intent") === "delete" ? "" : id);
}

async function saveImportedDrafts(entries: unknown, skipExisting = false) {
  const list = Array.isArray(entries) ? entries : [entries];
  if (!list.length || list.length > 10) throw new JournalError("Import between 1 and 10 drafts.");
  await mutateJournal((journal) => {
    list.forEach((item, index) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) throw new JournalError(`Draft ${index + 1} must be a JSON object.`);
      const input = { ...item };
      delete input.status;
      const parsed = articleInput.safeParse(input);
      if (!parsed.success) throw new JournalError(`Draft ${index + 1} has invalid fields: ${parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")}.`);
      const draft = parsed.data;
      if (skipExisting && (journal.retiredSlugs?.includes(draft.slug) || journal.articles.some((article) =>
        article.slug === draft.slug || article.redirects.includes(draft.slug) ||
        contentFingerprint(article.body) === contentFingerprint(draft.body)))) return;
      writeArticle(journal, draft, { status: "draft", publicationDate: null });
    });
  });
}

export async function importStarterDrafts() {
  await authorize();
  await result("Starter drafts checked. Any missing drafts were added.", () => saveImportedDrafts(starterDrafts, true));
}

export async function applyPergolaDraftRevision(form: FormData) {
  await authorize();
  const id = text(form, "id");
  const revision = Number(text(form, "revision"));
  await result("Updated the pergola draft.", async () => {
    const revised = starterDrafts.find((draft) => draft.slug === "motorized-vs-fixed-aluminium-pergolas");
    if (!revised) throw new JournalError("The revised starter draft is unavailable.");
    await mutateJournal((journal) => {
      const current = existingArticle(journal.articles, id, revision);
      const originalCopy = createHash("sha256").update(current.body).digest("hex") === "85934c85c4906cdc51cbe8a2fb07c71dbada0c026f7ade298926607638fe03e5";
      if (current.status !== "draft" || current.slug !== revised.slug || !originalCopy
        || current.title !== "Motorized vs Fixed Aluminium Pergolas") {
        throw new JournalError("This draft already changed. Use the editor to keep your changes and update the copy.");
      }
      writeArticle(journal, {
        ...current, title: revised.title, body: revised.body, excerpt: revised.excerpt,
        seoTitle: revised.seoTitle, metaDescription: revised.metaDescription,
      }, { id, revision, status: "draft", publicationDate: null });
    });
  }, id);
}

export async function importDraft(form: FormData) {
  await authorize();
  await result("Drafts imported.", async () => {
    const raw = text(form, "json").trim();
    if (raw.length > 160_000) throw new JournalError("JSON import is too large.");
    let entries: unknown;
    try {
      const fenced = /^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/i.exec(raw);
      entries = JSON.parse(fenced?.[1] ?? raw);
    } catch {
      throw new JournalError("Paste the full JSON object or array from your source.");
    }
    await saveImportedDrafts(entries);
  });
}

export async function changeCategory(form: FormData) {
  await authorize();
  await result("Categories updated.", async () => {
    const current = text(form, "current");
    const action = text(form, "intent");
    const name = categorySchema.safeParse(text(form, "name"));
    if (action !== "delete" && !name.success) throw new JournalError("Enter a 2–64 character category name.");
    await mutateJournal((journal) => {
      if (current && !journal.categories.includes(current)) throw new JournalError("That category no longer exists.");
      if (action === "delete") {
        if (!current || journal.articles.some((article) => article.category === current)) throw new JournalError("Move articles to another category before deleting this one.");
        journal.categories = journal.categories.filter((category) => category !== current);
        return;
      }
      if (!name.success || journal.categories.some((category) => category !== current && category.toLowerCase() === name.data.toLowerCase())) {
        throw new JournalError("That category already exists.");
      }
      if (!current && journal.categories.length >= 50) throw new JournalError("Category limit reached.");
      journal.categories = current ? journal.categories.map((category) => category === current ? name.data : category) : [...journal.categories, name.data];
      journal.articles = journal.articles.map((article) => article.category === current
        ? { ...article, category: name.data, revision: article.revision + 1, updatedAt: new Date().toISOString() }
        : article);
    });
  });
}

export async function saveGalleryImage(form: FormData) {
  await authorize();
  const id = text(form, "id");
  await result("Gallery updated.", async () => {
    const revision = Number(text(form, "revision"));
    const current = existingArticle((await readJournal()).articles, id, revision);
    if (current.status !== "draft") throw new JournalError("Return the article to draft before changing its gallery.");
    const imageId = text(form, "imageId");
    const gallery = current.gallery ?? [];
    const index = gallery.findIndex((image) => image.id === imageId);
    if (imageId && index === -1) throw new JournalError("Image no longer exists.");
    const remove = text(form, "intent") === "remove" && index !== -1;
    const next = [...gallery];
    if (remove) {
      next.splice(index, 1);
    } else {
      const details = galleryDetail.safeParse(Object.fromEntries(["alt", "caption", "stage", "position", "section"].map((key) => [key, text(form, key)])));
      if (!details.success) throw new JournalError("Enter alt text, a valid image label and a position from 1 to 12.");
      const section = details.data.stage === "gallery" ? details.data.section : "";
      if (section && !articleSections(current.body).some((entry) => entry.heading === section)) {
        throw new JournalError("That section no longer exists. Choose another section or End of article.");
      }
      const file = form.get("image");
      if (!imageId && next.length >= 12) throw new JournalError("A gallery can contain up to 12 images.");
      const replacement = file instanceof File && file.size ? await uploadMedia(file) : imageId;
      if (!replacement) throw new JournalError("Choose an image to upload.");
      if (index !== -1) next.splice(index, 1);
      next.splice(details.data.position - 1, 0, { ...details.data, id: replacement, section });
    }
    await mutateJournal((journal) => {
      const article = existingArticle(journal.articles, id, revision);
      if (article.status !== "draft") throw new JournalError("Return the article to draft before changing its gallery.");
      article.gallery = next.map((image, index) => ({ ...image, position: index + 1 }));
      article.revision++;
      article.updatedAt = new Date().toISOString();
    });
    if (imageId && !next.some((image) => image.id === imageId)) await deleteMedia(imageId);
  }, id);
}
