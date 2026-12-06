"use client";

import { useRef, useState, type ChangeEvent } from "react";

const accepted = ["image/jpeg", "image/png", "image/webp"];
const uploadLimit = 2_000_000;
const inputLimit = 15_000_000;

async function prepareImage(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 25_000_000) throw new Error("Image dimensions are too large.");
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Image preparation is unavailable.");
    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
    if (!blob || blob.type !== "image/webp" || blob.size > uploadLimit) {
      throw new Error("The prepared image is too large.");
    }
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: blob.type });
  } finally {
    bitmap.close();
  }
}

export function JournalImageInput({ name, className, required }: {
  name: string;
  className: string;
  required?: boolean;
}) {
  const request = useRef(0);
  const [status, setStatus] = useState("");

  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const selected = ++request.current;
    const file = input.files?.[0];
    input.setCustomValidity("");
    setStatus("");
    if (!file) return;
    if (!accepted.includes(file.type) || file.size > inputLimit) {
      const message = "Choose a JPEG, PNG or WebP up to 15 MB.";
      input.setCustomValidity(message);
      setStatus(message);
      return;
    }
    if (file.size <= uploadLimit) return;

    const pending = "Preparing image…";
    input.setCustomValidity(pending);
    setStatus(pending);
    try {
      const prepared = await prepareImage(file);
      if (selected !== request.current) return;
      const transfer = new DataTransfer();
      transfer.items.add(prepared);
      input.files = transfer.files;
      input.setCustomValidity("");
      setStatus("Image prepared. You can now save it.");
    } catch {
      if (selected !== request.current) return;
      const message = "Could not prepare this image. Choose a JPEG, PNG or WebP under 2 MB.";
      input.setCustomValidity(message);
      setStatus(message);
    }
  }

  return (
    <>
      <input className={className} type="file" name={name} required={required} accept={accepted.join(",")} onChange={onChange} />
      <span role="status" className="block text-sm">{status}</span>
    </>
  );
}
