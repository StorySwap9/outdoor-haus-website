"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  barbecueEquipment, cabinetFinishes, countertopFinishes,
  getKitchenModel, kitchenModels, modificationLabels, nominalDimensionCopy,
} from "@/content/kitchens";
import { KitchenGallery } from "@/components/kitchens/kitchen-gallery";
import {
  KITCHEN_CONFIG_STORAGE_KEY, defaultKitchenConfiguration, kitchenSharePath,
  modificationCatalog, parseKitchenConfiguration, standardKitchenLayout, summarizeKitchen, type KitchenConfiguration,
} from "@/lib/kitchen-configuration";
import { trackKitchenEvent } from "@/lib/analytics";
import { resolveKitchenVisual, type KitchenPhotograph } from "@/lib/kitchen-visual";

const BBQEquipmentCards = dynamic(() => import("./bbq-equipment-cards").then((module) => module.BBQEquipmentCards));
const KitchenQuoteForm = dynamic(() => import("./kitchen-quote-form").then((module) => module.KitchenQuoteForm));

const button = "inline-flex min-h-11 items-center justify-center bg-charcoal px-5 py-2 text-sm font-medium text-sand hover:bg-[#4d5646]";
const steps = ["Kitchen", "Cabinet finish", "Countertop", "BBQ equipment", "Customization"] as const;
function storedSnapshot() {
  try {
    return localStorage.getItem(KITCHEN_CONFIG_STORAGE_KEY) ?? sessionStorage.getItem(KITCHEN_CONFIG_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function KitchenConfigurator({ initial, startAtQuote, photographs, appliances, textures }: {
  initial: Partial<KitchenConfiguration>;
  startAtQuote: boolean;
  photographs: readonly KitchenPhotograph[];
  appliances: Record<string, string | null>;
  textures: Record<string, string | null>;
}) {
  const persisted = useSyncExternalStore(() => () => {}, storedSnapshot, () => null);
  const base = useMemo(() => {
    try { return parseKitchenConfiguration(JSON.parse(persisted ?? "")) ?? defaultKitchenConfiguration; }
    catch { return defaultKitchenConfiguration; }
  }, [persisted]);
  const [override, setOverride] = useState<KitchenConfiguration>();
  const merged = { ...base, ...initial };
  const config = override ?? { ...merged, ...standardKitchenLayout(merged.orientation, merged.modifications) };
  const [openSections, setOpenSections] = useState<ReadonlySet<number>>(() => new Set([0]));
  const previewRef = useRef<HTMLDivElement>(null);
  const [stickPreview, setStickPreview] = useState(false);
  const [showQuote, setShowQuote] = useState(startAtQuote);
  const [shareLink, setShareLink] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const quoteHeading = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);
  const completed = useRef("");
  const configKey = JSON.stringify(config);
  const model = getKitchenModel(config.model);
  const summary = summarizeKitchen(config).filter(({ label }) => label !== "Additional requirements");
  const included = model?.included.filter((item) => /bbq|refrigerator|kamado|pizza oven|sink/i.test(item)) ?? [];
  const options = model?.upgrades ?? [];

  // Wait for the browser storage snapshot before writing any changes to it.
  useEffect(() => {
    if (persisted === null) return;
    try { localStorage.setItem(KITCHEN_CONFIG_STORAGE_KEY, configKey); } catch { /* Current session still works. */ }
  }, [configKey, persisted]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    trackKitchenEvent("start_kitchen_configuration", { kitchen_model: config.model });
  }, [config.model]);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const measure = () => {
      setStickPreview(desktop.matches && preview.scrollHeight > 0 && preview.scrollHeight <= window.innerHeight - 96);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(preview);
    window.addEventListener("resize", measure);
    desktop.addEventListener("change", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      desktop.removeEventListener("change", measure);
    };
  }, [config.model]);

  useEffect(() => {
    if (!startAtQuote) return;
    const frame = requestAnimationFrame(() => quoteHeading.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [startAtQuote]);

  useEffect(() => {
    if (!showQuote || completed.current === configKey) return;
    completed.current = configKey;
    trackKitchenEvent("complete_kitchen_configuration", {
      kitchen_model: config.model, cabinet_finish: config.cabinet, countertop_finish: config.countertop,
      equipment: config.equipment, orientation: config.orientation,
    });
  }, [showQuote, configKey, config.model, config.cabinet, config.countertop, config.equipment, config.orientation]);

  function update(patch: Partial<KitchenConfiguration>) {
    setOverride({ ...config, ...patch });
    setShareLink("");
    setSaveMessage("");
    if (patch.cabinet && patch.cabinet !== config.cabinet) {
      trackKitchenEvent("select_kitchen_finish", { kitchen_model: config.model, cabinet_finish: patch.cabinet, finish_group: "cabinet" });
    }
    if (patch.countertop && patch.countertop !== config.countertop) {
      trackKitchenEvent("select_kitchen_finish", { kitchen_model: config.model, countertop_finish: patch.countertop, finish_group: "countertop" });
    }
    if (patch.equipment && patch.equipment !== config.equipment) {
      trackKitchenEvent("select_kitchen_equipment", { kitchen_model: config.model, equipment: patch.equipment });
    }
  }

  function requestQuote() {
    setShowQuote(true);
    requestAnimationFrame(() => {
      quoteHeading.current?.focus({ preventScroll: true });
      quoteHeading.current?.scrollIntoView({ block: "start" });
    });
  }

  async function share() {
    const href = new URL(kitchenSharePath(config), window.location.origin).href;
    setShareLink(href);
    try {
      await navigator.clipboard.writeText(href);
      setSaveMessage("Configuration link copied.");
    } catch { setSaveMessage("Select the link below to copy it."); }
  }

  function save() {
    try {
      localStorage.setItem(KITCHEN_CONFIG_STORAGE_KEY, configKey);
      setSaveMessage("Configuration saved on this device.");
    } catch { setSaveMessage("This browser could not save your configuration."); }
  }

  const groups: ReactNode[] = [
    <ChoiceGroup key="model" name="model" value={config.model} onChange={(value) => update({ model: value as KitchenConfiguration["model"] })}
      items={kitchenModels.map((item) => {
        const visual = resolveKitchenVisual({ ...defaultKitchenConfiguration, model: item.id }, "perspective", photographs);
        return { value: item.id, title: item.name, detail: `${item.code} · ${item.configuration} · ${nominalDimensionCopy(item).primary}`,
          image: visual.kind === "photograph" && visual.exact ? visual.src : undefined };
      })} />,
    <ChoiceGroup key="cabinet" name="cabinet" value={config.cabinet} tiles onChange={(value) => update({ cabinet: value as KitchenConfiguration["cabinet"] })}
      items={cabinetFinishes.map((item) => ({ value: item.id, title: item.name, swatch: item.swatch }))} />,
    <div key="countertop"><ChoiceGroup name="countertop" value={config.countertop} tiles onChange={(value) => update({ countertop: value as KitchenConfiguration["countertop"] })}
      items={countertopFinishes.map((item) => ({ value: item.id, title: item.name, swatch: item.swatch, image: textures[item.id] ?? undefined }))} />
      <p className="mt-3 text-xs">Colour samples are indicative.</p></div>,
    <BBQEquipmentCards key="equipment" selected={config.equipment} appliances={appliances}
      onChange={(equipment) => update({ equipment })} />,
    <div key="custom" className="space-y-3">
      <p className="text-sm">Tell us what you’d like to change. We’ll review it with your quotation.</p>
      {modificationCatalog().map((item) => <label key={item.id} className="flex min-h-8 items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 shrink-0" aria-label={item.label}
          aria-describedby={"description" in item ? `modification-${item.id}-description` : undefined} checked={config.modifications.includes(item.id)} onChange={(event) => update({
          modifications: event.target.checked ? [...config.modifications, item.id] : config.modifications.filter((id) => id !== item.id),
        })} />
        <span>{item.label}
          {"description" in item && <span id={`modification-${item.id}-description`} className="mt-1 block text-xs leading-relaxed">{item.description}</span>}
        </span>
      </label>)}
      {options.length > 0 && <p className="text-sm">{options.join(". ")}.</p>}
      <label className="block text-sm">Additional requirements
        <textarea className="mt-2 w-full border border-charcoal/35 p-2" rows={3} maxLength={2000}
          value={config.requirements} onChange={(event) => update({ requirements: event.target.value })} />
      </label>
    </div>,
  ];

  const selections = sectionSelections(config);

  function toggleSection(index: number) {
    setOpenSections((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  return <>
    <div className="grid min-w-0 items-start gap-7 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] xl:gap-12">
      <div ref={previewRef} className={`min-w-0 lg:flex lg:flex-col ${stickPreview ? "lg:sticky lg:top-24" : ""}`}>
        <KitchenGallery selection={config} photographs={photographs} switchMaterials />
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-charcoal/15 bg-sand px-5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:static lg:order-first lg:mb-4 lg:border-y lg:bg-transparent lg:px-0 lg:py-3">
          <div className="min-w-0"><p className="truncate font-serif text-2xl leading-none">{model?.name}</p>
            <p className="mt-1 text-xs">{model ? nominalDimensionCopy(model).primary : ""}</p></div>
          <button type="button" onClick={requestQuote} className={`${button} shrink-0`}>Request a Quote</button>
        </div>
      </div>
      <div className="min-w-0">
        <h2 className="font-serif text-4xl tracking-tight">Make it yours.</h2>
        <p className="mt-2 mb-4 max-w-prose text-sm leading-relaxed">Choose your kitchen, explore finishes and personalize the details to suit your outdoor space.</p>
        {steps.map((label, index) => {
          const open = openSections.has(index);
          const selection = selections[index];
          return <div className="border-t border-charcoal/20" key={label}>
            <h3><button aria-expanded={open} aria-controls={`kitchen-option-${index}`} type="button"
              onClick={() => toggleSection(index)}
              className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left">
              <span className="min-w-0">
                <span className="block font-medium">{label}</span>
                {!open && selection ? <span className="mt-1 flex items-center gap-2 text-sm font-normal">
                  {selection.swatch ? <span aria-hidden="true" className="size-3 shrink-0 border border-charcoal/25" style={{ backgroundColor: selection.swatch }} /> : null}
                  <span className="truncate">{selection.label}</span>
                </span> : null}
              </span>
              <span aria-hidden="true">{open ? "−" : "+"}</span>
            </button></h3>
            <div id={`kitchen-option-${index}`} hidden={!open} className="pb-5">{open ? groups[index] : null}</div>
          </div>;
        })}
        <section aria-labelledby="summary-heading" className="mt-6 bg-[#e5ddcf] p-4 sm:p-6">
          <h2 id="summary-heading" className="font-serif text-3xl">Configuration summary</h2>
          <Summary rows={summary} />
          <p className="mt-4 text-sm"><strong>Included appliances</strong> · {included.join(" · ")}</p>
          <p className="mt-2 text-sm"><strong>Optional equipment</strong> · {options.join(" · ") || "Discuss with our team"}</p>
          <div className="mt-4 flex flex-wrap gap-4">
            <button className="min-h-11 text-sm underline underline-offset-4" type="button" onClick={save}>Save configuration</button>
            <button className="min-h-11 text-sm underline underline-offset-4" type="button" onClick={share}>Share configuration</button>
          </div>
          <p role="status" className="text-xs">{saveMessage}</p>
          {shareLink && <label className="mt-2 block text-sm">Configuration link
            <input className="mt-1 w-full border p-2" readOnly value={shareLink} onFocus={(event) => event.target.select()} />
          </label>}
        </section>
      </div>
    </div>
    {showQuote && <section className="mt-12 grid gap-7 border-t border-charcoal/20 pt-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]" aria-labelledby="kitchen-quote-heading">
      <div className="min-w-0">
        <h2 id="kitchen-quote-heading" ref={quoteHeading} tabIndex={-1} className="font-serif text-4xl">Request a quotation</h2>
        <KitchenQuoteForm configuration={config} />
      </div>
      <aside className="self-start bg-[#e5ddcf] p-5">
        <h3 className="font-serif text-3xl">Your selection</h3>
        <Summary rows={summary} />
      </aside>
    </section>}
  </>;
}

function sectionSelections(config: KitchenConfiguration) {
  const model = getKitchenModel(config.model);
  const cabinet = cabinetFinishes.find((item) => item.id === config.cabinet);
  const countertop = countertopFinishes.find((item) => item.id === config.countertop);
  const equipment = barbecueEquipment.find((item) => item.id === config.equipment);
  const changes = modificationLabels(standardKitchenLayout(config.orientation, config.modifications).modifications);
  const requirements = config.requirements.trim();
  const customization = [...changes, ...(requirements ? [requirements] : [])];
  return [
    { label: model?.name ?? "" },
    { label: cabinet?.name ?? "", swatch: cabinet?.swatch },
    { label: countertop?.name ?? "", swatch: countertop?.swatch },
    { label: equipment?.name ?? "" },
    { label: customization.length > 0 ? customization.join(", ") : "No changes requested" },
  ];
}

function Summary({ rows }: { rows: ReturnType<typeof summarizeKitchen> }) {
  return <dl className="mt-3 divide-y divide-charcoal/15 text-sm">{rows.map(({ label, value }) => <div key={label} className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)] gap-2 py-2">
    <dt className="font-medium">{label}</dt><dd className="break-words">{value}</dd>
  </div>)}</dl>;
}

function ChoiceGroup({ name, value, items, onChange, tiles = false }: {
  name: string; value: string; onChange: (value: string) => void; tiles?: boolean;
  items: { value: string; title: string; detail?: string; description?: string; swatch?: string; image?: string }[];
}) {
  return <div className={tiles ? "grid grid-cols-3 gap-2" : "space-y-2"}>{items.map((item) => {
    const selected = value === item.value;
    return <label key={item.value} className={`relative flex min-w-0 cursor-pointer gap-2 border p-2 focus-within:outline-2 ${tiles ? "flex-col" : "items-center"} ${selected ? "border-charcoal bg-white/35" : "border-charcoal/15"}`}>
      <input type="radio" name={name} value={item.value} checked={selected} onChange={() => onChange(item.value)} className={tiles ? "sr-only" : "accent-charcoal"} />
      {(item.image || item.swatch) && <span aria-hidden="true" style={{ backgroundColor: item.swatch }}
        className={`relative block shrink-0 overflow-hidden ${tiles ? "aspect-square w-full" : "aspect-[4/3] w-[28%]"}`}>
        {item.image && <Image src={item.image} alt="" fill sizes="160px" className={tiles ? "object-cover" : "object-contain"} />}
        {tiles && selected && <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-charcoal text-xs text-sand">✓</span>}
      </span>}
      <span className="min-w-0"><span className="block text-sm font-medium">{item.title}</span>
        {item.detail && <span className="block text-xs leading-relaxed">{item.detail}</span>}
        {item.description && <span className="mt-1 block text-xs leading-relaxed">{item.description}</span>}
      </span>
    </label>;
  })}</div>;
}
