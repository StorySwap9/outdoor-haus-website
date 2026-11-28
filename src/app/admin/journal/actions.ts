"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { isJournalAdmin } from "@/lib/journal/auth";
import { articleInput, categorySchema, type Article } from "@/lib/journal/schema";
import { JournalError, mutateJournal, writeArticle } from "@/lib/journal/store";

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
    message = error instanceof JournalError ? error.message : "Journal operation failed. Check storage configuration and try again.";
  }
  const params = new URLSearchParams({ [failed ? "error" : "notice"]: message });
  if (articleId) params.set("edit", articleId);
  redirect(`${dashboard}?${params}`);
}

async function prepareCover(form: FormData) {
  const file = form.get("cover");
  if (!(file instanceof File) || !file.size) return undefined;
  if (file.size > 2_000_000) throw new JournalError("Cover images must be 2 MB or smaller.");
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25_000_000, failOn: "warning" });
    const meta = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format) || (meta.pages ?? 1) > 1) {
      throw new Error("Invalid image");
    }
    const imageAt = (width: number) => image.clone().rotate()
      .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 }).toBuffer();
    const [mobile, full] = await Promise.all([imageAt(720), imageAt(1600)]);
    if (mobile.length + full.length > 750_000) throw new Error("Image is too large");
    return { id: randomUUID(), data: JSON.stringify({
      mobile: mobile.toString("base64"), full: full.toString("base64"),
    }) };
  } catch {
    throw new JournalError("Upload a static JPEG, PNG or WebP no larger than 25 megapixels that can be optimized under 750 KB.");
  }
}

export async function saveArticle(form: FormData) {
  await authorize();
  const id = text(form, "id");
  await result("Article saved.", async () => {
    const action = text(form, "intent");
    const revision = Number(text(form, "revision"));
    if (action === "delete") {
      await mutateJournal((journal) => {
        if (!journal.articles.some((article) => article.id === id && article.revision === revision)) {
          throw new JournalError("This article changed. Reload and try again.");
        }
        journal.articles = journal.articles.filter((article) => article.id !== id);
      });
      return;
    }

    const fields = ["title", "slug", "excerpt", "body", "category", "author", "coverAlt", "seoTitle",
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
    const upload = await prepareCover(form);
    await mutateJournal((journal) => {
      const current = journal.articles.find((article) => article.id === id);
      const status: Article["status"] = action === "publish" ? "published" : action === "schedule" ? "scheduled" : "draft";
      const publicationDate = status === "published"
        ? current?.publicationDate && Date.parse(current.publicationDate) <= Date.now()
          ? current.publicationDate : new Date().toISOString()
        : status === "scheduled" ? new Date(when).toISOString() : null;
      const cover = upload?.id ?? (form.has("removeCover") ? null : undefined);
      if ((cover === undefined ? current?.cover : cover) && !parsed.data.coverAlt) throw new JournalError("Enter alt text for the cover image.");
      writeArticle(journal, parsed.data, { id: id || undefined, revision, status, publicationDate, cover });
    }, upload);
  }, text(form, "intent") === "delete" ? "" : id);
}

export async function importDraft(form: FormData) {
  await authorize();
  await result("Drafts imported.", async () => {
    const raw = text(form, "json");
    if (raw.length > 160_000) throw new JournalError("JSON import is too large.");
    let entries: unknown;
    try {
      entries = JSON.parse(raw);
    } catch {
      throw new JournalError("Enter valid JSON.");
    }
    const list = Array.isArray(entries) ? entries : [entries];
    if (!list.length || list.length > 10) throw new JournalError("Import between 1 and 10 drafts.");
    await mutateJournal((journal) => {
      list.forEach((item, index) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) throw new JournalError(`Draft ${index + 1} must be a JSON object.`);
        const input = { ...item };
        delete input.status;
        const parsed = articleInput.safeParse(input);
        if (!parsed.success) throw new JournalError(`Draft ${index + 1} has invalid fields: ${parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")}.`);
        writeArticle(journal, parsed.data, { status: "draft", publicationDate: null });
      });
    });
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
