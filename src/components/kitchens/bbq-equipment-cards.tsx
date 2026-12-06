"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { barbecueEquipment, equipmentNote, type EquipmentId } from "@/content/kitchens";

const barbecueDetail = {
  standard: "The 32-inch built-in BBQ included in the standard configuration.",
  professional: "A 32-inch 700 Series built-in BBQ in stainless steel.",
  reserve: "A 32-inch 700 Series built-in BBQ with a matte black finish.",
};

export function BBQEquipmentCards({ selected, appliances, onChange }: {
  selected: EquipmentId;
  appliances: Record<string, string | null>;
  onChange: (equipment: EquipmentId) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [enlarged, setEnlarged] = useState<{ src: string; title: string } | null>(null);

  useEffect(() => {
    if (enlarged && !dialog.current?.open) dialog.current?.showModal();
  }, [enlarged]);

  return (
    <fieldset>
      <legend className="sr-only">BBQ equipment</legend>
      <div className="grid gap-3">
        {barbecueEquipment.map(({ id, name, tier, sku }) => {
          const src = appliances[id];
          return (
            <div key={id} className={`grid min-w-0 grid-cols-[minmax(0,0.9fr)_minmax(0,1.35fr)] items-center gap-3 border p-3 ${selected === id ? "border-charcoal bg-white/35" : "border-charcoal/15"}`}>
              {src ? (
                <button type="button" aria-label={`Enlarge ${tier} BBQ image`}
                  className="relative grid aspect-[4/3] min-w-0 place-items-center bg-[#e5ddcf] hover:bg-sand"
                  onClick={() => setEnlarged({ src, title: `${name} · ${sku}` })}>
                  <Image src={src} alt="" fill sizes="(min-width: 1024px) 15vw, 38vw" className="object-contain p-2" />
                  <span aria-hidden="true" className="absolute bottom-1 right-1 grid size-6 place-items-center bg-sand text-base">↗</span>
                </button>
              ) : (
                <div className="grid aspect-[4/3] min-w-0 place-items-center bg-[#e5ddcf] px-2 text-center text-xs text-charcoal">
                  Product image pending
                </div>
              )}
              <label className="flex min-h-11 min-w-0 cursor-pointer items-start gap-2">
                <input type="radio" name="equipment" value={id} checked={selected === id} onChange={() => onChange(id)}
                  className="mt-0.5 shrink-0 accent-charcoal" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{tier}</span>
                  <span className="mt-1 block text-xs leading-relaxed">{name} · {sku}</span>
                  <span className="mt-1 block text-xs leading-relaxed">{barbecueDetail[id]}</span>
                </span>
              </label>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-relaxed">{equipmentNote}</p>
      <dialog ref={dialog} aria-label="BBQ product image" onClose={() => setEnlarged(null)}
        className="fixed inset-0 m-auto max-h-[92dvh] w-[min(92vw,52rem)] max-w-none overflow-auto bg-sand p-4 text-charcoal backdrop:bg-black/70 sm:p-6">
        {enlarged && (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="max-w-xl font-serif text-3xl">{enlarged.title}</h2>
              <form method="dialog"><button className="min-h-11 border border-charcoal/45 px-4 text-sm">Close image</button></form>
            </div>
            <div className="relative mt-4 mx-auto aspect-[4/3] max-h-[65dvh] w-full max-w-[416px] bg-[#e5ddcf]">
              <Image src={enlarged.src} alt={enlarged.title} fill sizes="(min-width: 900px) 52rem, 92vw" className="object-contain p-3" />
            </div>
          </>
        )}
      </dialog>
    </fieldset>
  );
}
