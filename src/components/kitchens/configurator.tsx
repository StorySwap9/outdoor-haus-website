"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { trackKitchen } from "@/lib/analytics";
import { cabinets, catalog, countertops, dimensionsNote, equipment, equipmentNote, kitchens,
  modifications, orientations, type ModelId } from "@/lib/kitchens/catalog";
import { configurationSchema, defaultConfiguration, type Configuration } from "@/lib/kitchens/configuration";
import { findImage, views, type View } from "@/lib/kitchens/images";
import { button, KitchenImage, KitchenSummary, outline } from "./ui";
import { QuoteForm } from "./quote-form";

const steps = ["Choose kitchen", "Cabinet finish", "Countertop finish", "BBQ equipment", "Orientation",
  "Additional customization", "Review"];
const storageKey = "outdoor-haus:kitchen-configuration:v1";
const choices = Object.fromEntries(kitchens.map((model) => [model.id, model.name]));

function RadioChoices({ name, options, selected, choose }: {
  name: string; options: Record<string, string>; selected: string; choose: (id: string) => void;
}) {
  return <div className="mt-4 grid gap-2">{Object.entries(options).map(([id, label]) =>
    <label key={id} className="flex min-h-12 cursor-pointer items-center gap-3 border border-charcoal/25 px-3 py-2 has-checked:border-charcoal has-checked:bg-white/30">
      <input type="radio" className="accent-charcoal" name={name} value={id} checked={selected === id} onChange={() => choose(id)} />
      {label}
    </label>)}</div>;
}

export function Configurator({ initialModel }: { initialModel?: ModelId }) {
  const [value, setValue] = useState(() => defaultConfiguration(initialModel ?? kitchens[0]?.id));
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(0);
  const [view, setView] = useState<View>("perspective");
  const [quote, setQuote] = useState(false);
  const started = useRef(false);
  const completed = useRef(false);
  const legend = useRef<HTMLLegendElement>(null);
  const zoom = useRef<HTMLDialogElement>(null);
  const reference = findImage(value, view);

  useEffect(() => {
    let saved: Configuration | undefined;
    let previousEntryModel: ModelId | null = null;
    try {
      const stored = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
      const result = configurationSchema.safeParse(stored?.configuration ?? stored);
      previousEntryModel = stored?.entryModel ?? null;
      if (result.success) saved = result.data;
    } catch { /* Storage can be disabled. */ }
    const openQuote = window.location.hash === "#quotation";
    startTransition(() => {
      if (saved) {
        const newEntry = initialModel && initialModel !== previousEntryModel && initialModel !== saved.model;
        setValue(newEntry ? { ...saved, model: initialModel, accessories: [] } : saved);
      }
      if (openQuote) { setQuote(true); setActive(6); }
      setReady(true);
    });
  }, [initialModel]);

  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ configuration: value, entryModel: initialModel ?? null }));
    } catch { /* Keep current state in memory. */ }
  }, [value, ready, initialModel]);

  function begin() {
    if (!started.current) {
      trackKitchen("start_kitchen_configuration");
      started.current = true;
    }
  }

  function go(step: number) {
    begin();
    if (step === 6 && !completed.current) {
      trackKitchen("complete_kitchen_configuration");
      completed.current = true;
    }
    setActive(step);
    requestAnimationFrame(() => legend.current?.focus());
  }

  function choose(id: string) {
    begin();
    if (active === 0) setValue({ ...value, model: id as ModelId, accessories: [] });
    if (active === 1) {
      setValue({ ...value, cabinet: id as Configuration["cabinet"] });
      trackKitchen("select_kitchen_finish");
    }
    if (active === 2) {
      setValue({ ...value, countertop: id as Configuration["countertop"] });
      trackKitchen("select_kitchen_finish");
    }
    if (active === 3) {
      setValue({ ...value, equipment: id as Configuration["equipment"] });
      trackKitchen("select_kitchen_equipment");
    }
    if (active === 4) setValue({ ...value, orientation: id as Configuration["orientation"] });
  }

  const radioOptions = [choices, cabinets, countertops, equipment, orientations];
  const selected = [value.model, value.cabinet, value.countertop, value.equipment, value.orientation];

  return <div className="grid items-start gap-8 pb-16 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
    <section aria-label="Kitchen preview" className="lg:sticky lg:top-24">
      <div className="mb-3 flex flex-wrap gap-2">
        {(Object.keys(views) as View[]).map((key) => <button key={key} type="button" aria-pressed={view === key}
          className={view === key ? button : outline} onClick={() => setView(key)}>{views[key]}</button>)}
      </div>
      <div aria-live="polite"><KitchenImage asset={reference?.asset} label={`Approved ${views[view].toLowerCase()} unavailable`} /></div>
      {reference && <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {reference.differences.length > 0 && <p className="text-sm">Illustrative reference. The image differs in {reference.differences.join(", ")}.</p>}
        <button type="button" className={outline} onClick={() => zoom.current?.showModal()}>Zoom image</button>
        <dialog ref={zoom} aria-label="Kitchen image zoom" className="m-auto max-h-[95dvh] w-[95vw] max-w-6xl overflow-auto bg-sand p-4 text-charcoal backdrop:bg-black/70">
          <form method="dialog" className="mb-2 text-right"><button className={outline}>Close zoom</button></form>
          <KitchenImage asset={reference.asset} />
        </dialog>
      </div>}
    </section>
    <section aria-label="Kitchen configuration" className="border border-charcoal/20 bg-white/20 p-5 sm:p-7">
      <nav aria-label="Configuration steps" className="mb-5">
        <ol className="flex flex-wrap gap-2">{steps.map((title, index) => <li key={title}>
          <button className={`border px-3 py-2 text-sm ${active === index ? "border-charcoal bg-charcoal text-sand" : "border-charcoal/30"}`}
            type="button" aria-label={title} aria-current={active === index ? "step" : undefined} onClick={() => go(index)}>{index + 1}</button>
        </li>)}</ol>
      </nav>
      <fieldset>
        <legend ref={legend} tabIndex={-1} className="font-serif text-4xl">{steps[active]}</legend>
        {active < 5 && <RadioChoices name={`step-${active}`} options={radioOptions[active]} selected={selected[active]} choose={choose} />}
        {active === 3 && <p className="mt-4 text-sm">{equipmentNote}</p>}
        {active === 5 && <div className="mt-4 space-y-3">
          <p className="text-sm">The studio will review requested changes before preparing a quotation.</p>
          {catalog[value.model].accessories.map((item) => <label key={item} className="flex gap-3">
            <input type="checkbox" checked={value.accessories.includes(item)} onChange={(event) => setValue({ ...value,
              accessories: event.target.checked ? [...value.accessories, item] : value.accessories.filter((entry) => entry !== item) })} />
            {item} (subject to dimensional coordination)
          </label>)}
          {modifications.map((item) => <label key={item} className="flex gap-3">
            <input type="checkbox" checked={value.modifications.includes(item)} onChange={(event) => setValue({ ...value,
              modifications: event.target.checked ? [...value.modifications, item] : value.modifications.filter((entry) => entry !== item) })} />
            {item}
          </label>)}
          <label className="block">Additional requirements
            <textarea className="mt-2 w-full border border-charcoal/40 p-2" rows={3} maxLength={1000} value={value.requirements}
              onChange={(event) => setValue({ ...value, requirements: event.target.value })} />
          </label>
        </div>}
        {active === 6 && <div className="mt-4"><KitchenSummary value={value} /><p className="mt-3 text-sm">{dimensionsNote}</p></div>}
      </fieldset>
      <div className="mt-6 flex flex-wrap gap-2">
        {active > 0 && <button type="button" className={outline} onClick={() => go(active - 1)}>Back</button>}
        {active < 6 ? <button type="button" className={button} onClick={() => go(active + 1)}>Continue</button>
          : <button type="button" className={button} onClick={() => {
            if (!completed.current) go(6);
            setQuote(true);
            requestAnimationFrame(() => document.getElementById("quotation")?.focus());
          }}>Request a Quote</button>}
      </div>
      {quote && <div hidden={active !== 6}><QuoteForm configuration={value} /></div>}
    </section>
  </div>;
}
