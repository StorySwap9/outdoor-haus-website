"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { cabinetFinishes, countertopFinishes } from "@/content/kitchens";
import { resolveKitchenVisual, type KitchenPhotograph, type KitchenSelection, type KitchenVisual } from "@/lib/kitchen-visual";

type Reference = Extract<KitchenVisual, { kind: "photograph" }>;
const sizes = "(min-width: 1440px) 60vw, (min-width: 1024px) 65vw, 100vw";

export function CabinetPerspective({ selection, photographs, visual }: {
  selection: KitchenSelection;
  photographs: readonly KitchenPhotograph[];
  visual: Reference;
}) {
  const [ready, setReady] = useState<Record<string, true>>({});
  const [warm, setWarm] = useState(false);
  const [failed, setFailed] = useState<string>();
  const [frame, setFrame] = useState<{ front: Reference; behind?: Reference }>({ front: visual });

  const frontReady = Boolean(ready[frame.front.src]);
  useEffect(() => {
    if ((!frontReady && failed !== frame.front.src) || warm) return;
    if (!window.requestIdleCallback) {
      const timer = window.setTimeout(() => setWarm(true), 150);
      return () => window.clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(() => setWarm(true), { timeout: 800 });
    return () => window.cancelIdleCallback(idle);
  }, [failed, frame.front.src, frontReady, warm]);

  // Keep the previous render visible until Next Image has decoded the incoming one.
  if (frame.front.src !== visual.src && ready[visual.src]) {
    setFrame({ front: visual, behind: ready[frame.front.src] ? frame.front : undefined });
  }

  const candidates = new Map<string, Reference>();
  for (const { id: cabinet } of warm ? cabinetFinishes : []) {
    for (const { id: countertop } of countertopFinishes) {
      const candidate = resolveKitchenVisual({ ...selection, cabinet, countertop }, "perspective", photographs);
      if (candidate.kind === "photograph") candidates.set(candidate.src, candidate);
    }
  }
  candidates.set(frame.front.src, frame.front);
  if (frame.behind) candidates.set(frame.behind.src, frame.behind);
  candidates.set(visual.src, visual);

  const visible = visual.src === frame.front.src ? visual : frame.front;

  return (
    <figure className="min-w-0">
      <div className={`relative isolate overflow-hidden bg-sand ${selection.model === "signature" ? "aspect-video" : "aspect-[2/1]"}`}>
        {[...candidates.values()].map((reference) => {
          const isFront = reference.src === frame.front.src;
          const isBehind = reference.src === frame.behind?.src;
          return <div key={reference.src} aria-hidden={!isFront} className={`absolute inset-0 bg-sand transition-opacity duration-[180ms] motion-reduce:transition-none ${isFront
            ? "z-20 opacity-100"
            : isBehind ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"}`}
            onTransitionEnd={(event) => {
              if (event.target === event.currentTarget && event.propertyName === "opacity" && isFront && frame.behind) {
                setFrame({ front: frame.front });
              }
            }}>
            <Image src={reference.src} alt={isFront ? visible.alt : ""} fill sizes={sizes} loading="eager"
              fetchPriority={reference.src === visual.src ? "high" : "low"}
              onLoad={() => setReady((current) => current[reference.src] ? current : { ...current, [reference.src]: true })}
              onError={() => setFailed(reference.src)}
              className="object-contain" />
          </div>;
        })}
      </div>
      <figcaption aria-live="polite" className="mt-2 min-h-[4lh] text-sm leading-relaxed text-charcoal sm:min-h-[2lh]">
        <p>Design visualization. Final dimensions, materials and specifications are confirmed during consultation.</p>
        {visual.src !== frame.front.src ? <p className="mt-1">{failed === visual.src
          ? "The selected image couldn’t load. The previous reference is still shown."
          : "Showing the previous reference while the selected image loads."}</p>
          : visual.notice.startsWith("Illustrative") || visual.notice.includes("pending final review")
            ? <p className="mt-1">{visual.notice}</p>
            : null}
        {visible.standardBBQNote && <p className="mt-1 text-xs">{visible.standardBBQNote}</p>}
      </figcaption>
    </figure>
  );
}
