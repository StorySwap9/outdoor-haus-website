"use client";

import { useId, useRef, useState } from "react";
import { KitchenDrawing } from "@/components/kitchens/kitchen-drawing";
import { CabinetPerspective } from "@/components/kitchens/cabinet-perspective";
import { KitchenRender } from "@/components/kitchens/kitchen-render";
import { kitchenViews, resolveKitchenVisual, type KitchenPhotograph, type KitchenSelection, type KitchenView } from "@/lib/kitchen-visual";

const viewLabel: Record<KitchenView, string> = {
  perspective: "Perspective",
  elevation: "Front elevation",
  plan: "Plan",
};

export function KitchenGallery({
  selection,
  photographs,
  allowZoom = false,
  switchCabinetFinish = false,
}: {
  selection: KitchenSelection;
  photographs: readonly KitchenPhotograph[];
  allowZoom?: boolean;
  switchCabinetFinish?: boolean;
}) {
  const [view, setView] = useState<KitchenView>("perspective");
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const visual = resolveKitchenVisual(selection, view, photographs, switchCabinetFinish);

  const artwork = visual.kind === "photograph" ? (
    <figure className="min-w-0">
      <KitchenRender src={visual.src} alt={visual.alt} sizes="(min-width: 1024px) 65vw, 100vw" />
      <figcaption className="mt-2 text-sm leading-relaxed text-charcoal">{visual.notice}{visual.standardBBQNote && <span className="mt-1 block text-xs">{visual.standardBBQNote}</span>}</figcaption>
    </figure>
  ) : <KitchenDrawing selection={selection} view={view} notice={visual.notice} />;

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Kitchen views">
        {kitchenViews.map((item, index) => {
          const selected = item === view;
          return (
            <button
              key={item}
              id={`${id}-${item}`}
              type="button"
              role="tab"
              aria-controls={`${id}-panel`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              className={`inline-flex h-11 items-center px-4 text-sm ${
                selected ? "bg-charcoal text-sand" : "border border-charcoal/20 text-charcoal"
              }`}
              onClick={() => setView(item)}
              onKeyDown={(event) => {
                let next: KitchenView;
                switch (event.key) {
                  case "ArrowLeft":
                    next = kitchenViews[(index + kitchenViews.length - 1) % kitchenViews.length];
                    break;
                  case "ArrowRight":
                    next = kitchenViews[(index + 1) % kitchenViews.length];
                    break;
                  case "Home":
                    next = kitchenViews[0];
                    break;
                  case "End":
                    next = kitchenViews[kitchenViews.length - 1];
                    break;
                  default:
                    return;
                }
                event.preventDefault();
                setView(next);
                document.getElementById(`${id}-${next}`)?.focus();
              }}
            >
              {viewLabel[item]}
            </button>
          );
        })}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${view}`} tabIndex={0}>
        {switchCabinetFinish && view === "perspective" && visual.kind === "photograph" ? (
          <CabinetPerspective key={`${selection.model}/${selection.orientation}`} selection={selection} photographs={photographs} visual={visual} />
        ) : artwork}
      </div>
      {allowZoom && <>
        <button type="button" className="mt-2 min-h-11 text-sm underline underline-offset-4" onClick={() => dialog.current?.showModal()}>
          View fullscreen
        </button>
        <dialog ref={dialog} aria-label="Fullscreen kitchen preview" onClose={() => setZoomed(false)}
          className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-auto bg-sand p-4 text-charcoal backdrop:bg-black/70 md:p-6">
          <div className="sticky top-0 z-10 mb-4 flex flex-wrap justify-end gap-4 bg-sand py-1">
            <button type="button" aria-pressed={zoomed} className="min-h-11 underline underline-offset-4" onClick={() => setZoomed(!zoomed)}>
              {zoomed ? "Zoom out" : "Zoom in"}
            </button>
            <form method="dialog"><button className="min-h-11 border px-4">Close preview</button></form>
          </div>
          <div className={zoomed ? "min-w-[150%]" : "mx-auto max-w-7xl"}>{artwork}</div>
        </dialog>
      </>}
    </div>
  );
}
