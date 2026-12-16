"use client";

import { useRef, useState } from "react";
import { CabinetPerspective } from "@/components/kitchens/cabinet-perspective";
import { KitchenRender } from "@/components/kitchens/kitchen-render";
import { resolveKitchenVisual, type KitchenPhotograph, type KitchenSelection } from "@/lib/kitchen-visual";

export function KitchenGallery({
  selection,
  photographs,
  switchMaterials = false,
}: {
  selection: KitchenSelection;
  photographs: readonly KitchenPhotograph[];
  switchMaterials?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const visual = resolveKitchenVisual(selection, "perspective", photographs, switchMaterials);

  if (visual.kind !== "photograph") {
    return <p className="grid aspect-[2/1] place-items-center bg-sand p-5 text-center text-sm text-charcoal">Kitchen image unavailable.</p>;
  }

  return (
    <div className="relative" role="region" aria-label="Kitchen render">
      {switchMaterials ? (
        <CabinetPerspective key={`${selection.model}/${selection.orientation}`} selection={selection} photographs={photographs} visual={visual} />
      ) : (
        <figure className="min-w-0">
          <KitchenRender src={visual.src} alt={visual.alt} sizes="(min-width: 1024px) 68vw, 100vw" />
          <figcaption className="mt-2 text-sm leading-relaxed text-charcoal">{visual.notice}</figcaption>
        </figure>
      )}
      <button type="button"
        className="absolute right-2 top-2 z-30 inline-flex min-h-11 items-center gap-2 border border-charcoal/15 bg-sand px-3 text-sm font-medium text-charcoal hover:bg-white sm:right-4 sm:top-4"
        onClick={() => dialog.current?.showModal()}>
        View fullscreen <span aria-hidden="true">↗</span>
      </button>
      <dialog ref={dialog} aria-label="Fullscreen kitchen preview" onClose={() => setZoomed(false)}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-auto bg-sand p-4 text-charcoal backdrop:bg-black/70 md:p-6">
        <div className="sticky top-0 z-10 mb-4 flex flex-wrap justify-end gap-4 bg-sand py-1">
          <button type="button" aria-pressed={zoomed} className="min-h-11 underline underline-offset-4" onClick={() => setZoomed(!zoomed)}>
            {zoomed ? "Zoom out" : "Zoom in"}
          </button>
          <form method="dialog"><button className="min-h-11 border px-4">Close preview</button></form>
        </div>
        <figure className={zoomed ? "min-w-[150%]" : "mx-auto max-w-7xl"}>
          <KitchenRender src={visual.src} alt={visual.alt} sizes={zoomed ? "150vw" : "(min-width: 1280px) 1280px, 100vw"} />
          <figcaption className="mt-2 text-sm leading-relaxed">
            <p>Design visualization. Final dimensions, materials and specifications are confirmed during consultation.</p>
            {(visual.notice.startsWith("Illustrative") || visual.notice.includes("pending final review")) && <p className="mt-1">{visual.notice}</p>}
            {visual.standardBBQNote && <p className="mt-1 text-xs">{visual.standardBBQNote}</p>}
          </figcaption>
        </figure>
      </dialog>
    </div>
  );
}
