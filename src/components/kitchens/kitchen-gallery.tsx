"use client";

import Image from "next/image";
import { useState } from "react";
import { KitchenDrawing } from "@/components/kitchens/kitchen-drawing";
import { kitchenViews, resolveKitchenVisual, type KitchenPhotograph, type KitchenSelection, type KitchenView } from "@/lib/kitchen-visual";

const viewLabel: Record<KitchenView, string> = {
  perspective: "Perspective",
  elevation: "Front elevation",
  plan: "Plan",
};

export function KitchenGallery({
  selection,
  photographs,
  mode,
}: {
  selection: KitchenSelection;
  photographs: readonly KitchenPhotograph[];
  mode: "tabs" | "stack";
}) {
  const [view, setView] = useState<KitchenView>("perspective");
  const shown = mode === "tabs" ? [view] : kitchenViews;

  return (
    <div>
      {mode === "tabs" ? (
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Drawing views">
          {kitchenViews.map((item) => {
            const selected = item === view;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`inline-flex h-11 items-center px-4 text-sm text-charcoal ${
                  selected ? "bg-charcoal text-sand" : "border border-charcoal/20"
                }`}
                onClick={() => setView(item)}
              >
                {viewLabel[item]}
              </button>
            );
          })}
        </div>
      ) : null}
      <div className={mode === "stack" ? "grid gap-12" : ""}>
        {shown.map((item) => {
          const visual = resolveKitchenVisual(selection, item, photographs);
          if (visual.kind === "photograph") {
            return (
              <figure key={item} className="min-w-0">
                <div className="relative aspect-[16/10] border border-charcoal/10 bg-sand">
                  <Image
                    src={visual.src}
                    alt={visual.alt}
                    fill
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    quality={75}
                    className="object-contain"
                  />
                </div>
                <figcaption className="mt-4 text-base leading-relaxed text-charcoal">{visual.notice}</figcaption>
              </figure>
            );
          }
          return <KitchenDrawing key={item} selection={selection} view={item} notice={visual.notice} />;
        })}
      </div>
    </div>
  );
}
