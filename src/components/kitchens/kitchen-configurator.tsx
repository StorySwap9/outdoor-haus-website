"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  barbecueEquipment,
  cabinetFinishes,
  countertopFinishes,
  dimensionNote,
  equipmentNote,
  getKitchenModel,
  kitchenModels,
  nominalDimensionCopy,
  type KitchenModelId,
} from "@/content/kitchens";
import { KitchenGallery } from "@/components/kitchens/kitchen-gallery";
import { KitchenQuoteForm } from "@/components/kitchens/kitchen-quote-form";
import {
  KITCHEN_CONFIG_STORAGE_KEY,
  defaultKitchenConfiguration,
  modificationCatalog,
  parseKitchenConfiguration,
  summarizeKitchen,
  type KitchenConfiguration,
} from "@/lib/kitchen-configuration";
import { trackKitchenEvent } from "@/lib/analytics";
import type { KitchenPhotograph } from "@/lib/kitchen-visual";

const steps = [
  { id: "kitchen", label: "Kitchen" },
  { id: "cabinet", label: "Cabinet finish" },
  { id: "countertop", label: "Countertop" },
  { id: "equipment", label: "BBQ equipment" },
  { id: "orientation", label: "Orientation" },
  { id: "custom", label: "Customization" },
  { id: "review", label: "Review" },
] as const;

export function KitchenConfigurator({
  initialModel,
  initialCabinet,
  initialCountertop,
  startAtQuote,
  photographs,
}: {
  initialModel: KitchenModelId | null;
  initialCabinet?: KitchenConfiguration["cabinet"];
  initialCountertop?: KitchenConfiguration["countertop"];
  startAtQuote: boolean;
  photographs: readonly KitchenPhotograph[];
}) {
  const storedValue = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return sessionStorage.getItem(KITCHEN_CONFIG_STORAGE_KEY) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const stored = useMemo(() => {
    if (!storedValue) return null;
    try {
      return parseKitchenConfiguration(JSON.parse(storedValue));
    } catch {
      return null;
    }
  }, [storedValue]);
  const base = stored ?? defaultKitchenConfiguration;
  const [override, setOverride] = useState<KitchenConfiguration | null>(null);
  const config = useMemo<KitchenConfiguration>(
    () =>
      override ?? {
        ...base,
        model: initialModel ?? base.model,
        cabinet: initialCabinet ?? base.cabinet,
        countertop: initialCountertop ?? base.countertop,
      },
    [override, base, initialModel, initialCabinet, initialCountertop],
  );
  const [step, setStep] = useState(startAtQuote ? 6 : initialCountertop ? 2 : initialCabinet ? 1 : 0);
  const started = useRef(false);
  const sawCabinet = useRef(false);
  const sawCounter = useRef(false);
  const sawEquipment = useRef(false);
  const completed = useRef("");

  const configKey = JSON.stringify(config);

  useEffect(() => {
    try {
      sessionStorage.setItem(KITCHEN_CONFIG_STORAGE_KEY, configKey);
    } catch {
      // Private browsing can reject storage. The selection still lives in this page.
    }
  }, [configKey]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    trackKitchenEvent("start_kitchen_configuration", { kitchen_model: config.model });
  }, [config.model]);

  useEffect(() => {
    if (!sawCabinet.current) {
      sawCabinet.current = true;
      return;
    }
    trackKitchenEvent("select_kitchen_finish", {
      kitchen_model: config.model,
      cabinet_finish: config.cabinet,
      finish_group: "cabinet",
    });
  }, [config.cabinet, config.model]);

  useEffect(() => {
    if (!sawCounter.current) {
      sawCounter.current = true;
      return;
    }
    trackKitchenEvent("select_kitchen_finish", {
      kitchen_model: config.model,
      countertop_finish: config.countertop,
      finish_group: "countertop",
    });
  }, [config.countertop, config.model]);

  useEffect(() => {
    if (!sawEquipment.current) {
      sawEquipment.current = true;
      return;
    }
    trackKitchenEvent("select_kitchen_equipment", {
      kitchen_model: config.model,
      equipment: config.equipment,
    });
  }, [config.equipment, config.model]);

  useEffect(() => {
    if (step !== 6) return;
    const signature = configKey;
    if (completed.current === signature) return;
    completed.current = signature;
    trackKitchenEvent("complete_kitchen_configuration", {
      kitchen_model: config.model,
      cabinet_finish: config.cabinet,
      countertop_finish: config.countertop,
      equipment: config.equipment,
      orientation: config.orientation,
    });
  }, [step, config, configKey]);

  const summary = summarizeKitchen(config);
  const model = getKitchenModel(config.model);

  function update(patch: Partial<KitchenConfiguration>) {
    setOverride({ ...config, ...patch });
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <KitchenGallery selection={config} photographs={photographs} />
      </div>
      <div className="lg:col-span-5">
        <ol aria-label="Configuration steps" className="flex flex-wrap gap-2">
          {steps.map((item, index) => {
            const current = index === step;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={current ? "step" : undefined}
                  onClick={() => setStep(index)}
                  className={`inline-flex h-11 items-center px-3 text-sm ${
                    current ? "bg-charcoal text-sand" : "border border-charcoal/20 text-charcoal"
                  }`}
                >
                  {index + 1}. {item.label}
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-8">
          {step === 0 ? (
            <ChoiceGroup
              legend="Choose a kitchen"
              name="model"
              value={config.model}
              onChange={(modelId) => update({ model: modelId as KitchenModelId })}
              items={kitchenModels.map((item) => ({
                value: item.id,
                title: item.name,
                detail: `${item.code}. ${nominalDimensionCopy(item).primary}. ${item.tagline}`,
              }))}
            />
          ) : null}

          {step === 1 ? (
            <ChoiceGroup
              legend="Cabinet finish"
              name="cabinet"
              value={config.cabinet}
              onChange={(cabinet) => update({ cabinet: cabinet as KitchenConfiguration["cabinet"] })}
              items={cabinetFinishes.map((item) => ({ value: item.id, title: item.name, swatch: item.swatch }))}
            />
          ) : null}

          {step === 2 ? (
            <ChoiceGroup
              legend="Countertop finish"
              name="countertop"
              value={config.countertop}
              onChange={(countertop) => update({ countertop: countertop as KitchenConfiguration["countertop"] })}
              items={countertopFinishes.map((item) => ({
                value: item.id,
                title: item.name,
                swatch: item.swatch,
                detail: "Shown as a diagram tone until an approved photograph is available.",
              }))}
            />
          ) : null}

          {step === 3 ? (
            <div>
              <ChoiceGroup
                legend="BBQ equipment"
                name="equipment"
                value={config.equipment}
                onChange={(equipment) => update({ equipment: equipment as KitchenConfiguration["equipment"] })}
                items={barbecueEquipment.map((item) => ({ value: item.id, title: item.name, detail: item.tier }))}
              />
              <p className="mt-4 text-sm leading-relaxed text-charcoal">{equipmentNote}</p>
            </div>
          ) : null}

          {step === 4 ? (
            <ChoiceGroup
              legend="Orientation"
              name="orientation"
              value={config.orientation}
              onChange={(orientation) => update({ orientation: orientation as KitchenConfiguration["orientation"] })}
              items={[
                { value: "standard", title: "Standard", detail: "The layout as drawn." },
                { value: "mirrored", title: "Mirrored", detail: "The run is mirrored. Appliance names stay readable." },
              ]}
            />
          ) : null}

          {step === 5 ? (
            <fieldset>
              <legend className="font-serif text-3xl font-medium tracking-tight text-charcoal">Additional customization</legend>
              <p className="mt-3 text-base leading-relaxed text-charcoal">
                These requests are included in the quotation. They are not confirmed as a buildable configuration.
              </p>
              <div className="mt-6 grid gap-3">
                {modificationCatalog().map((item) => {
                  const checked = config.modifications.includes(item.id);
                  return (
                    <label key={item.id} className="flex min-h-12 items-center gap-3 border border-charcoal/20 px-4 py-3 text-base text-charcoal has-[:checked]:border-charcoal">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const modifications = checked
                            ? config.modifications.filter((entry) => entry !== item.id)
                            : [...config.modifications, item.id];
                          update({ modifications });
                        }}
                      />
                      {item.label}
                    </label>
                  );
                })}
              </div>
              <label htmlFor="config-requirements" className="mt-6 block text-sm text-charcoal">
                Notes for this request
              </label>
              <textarea
                id="config-requirements"
                value={config.requirements}
                maxLength={2000}
                rows={4}
                onChange={(event) => update({ requirements: event.target.value })}
                className="mt-2 w-full border border-charcoal/20 bg-sand px-3 py-3 text-base text-charcoal outline-none"
              />
            </fieldset>
          ) : null}

          {step === 6 && model ? (
            <div>
              <h2 className="font-serif text-3xl font-medium tracking-tight text-charcoal">Review</h2>
              <p className="mt-3 text-base leading-relaxed text-charcoal">{dimensionNote}</p>
              <dl className="mt-6 divide-y divide-charcoal/10 border-y border-charcoal/10">
                {summary.map((line) => (
                  <div key={line.label} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr]">
                    <dt className="text-sm text-charcoal">{line.label}</dt>
                    <dd className="text-base text-charcoal">{line.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap gap-3">
                {steps.slice(0, 6).map((item, index) => (
                  <button key={item.id} type="button" className="text-sm text-charcoal underline underline-offset-4" onClick={() => setStep(index)}>
                    Edit {item.label.toLowerCase()}
                  </button>
                ))}
              </div>
              <div className="relative mt-10">
                <h3 className="font-serif text-3xl font-medium tracking-tight text-charcoal">Request a quotation</h3>
                <div className="mt-6">
                  <KitchenQuoteForm configuration={config} />
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-8 flex gap-3">
          {step > 0 ? (
            <button type="button" className="inline-flex h-12 items-center border border-charcoal px-5 text-sm text-charcoal" onClick={() => setStep((current) => current - 1)}>
              Back
            </button>
          ) : null}
          {step < 6 ? (
            <button type="button" className="inline-flex h-12 items-center bg-charcoal px-5 text-sm tracking-wide text-sand" onClick={() => setStep((current) => current + 1)}>
              Continue
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ChoiceGroup({
  legend,
  name,
  value,
  onChange,
  items,
}: {
  legend: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  items: { value: string; title: string; detail?: string; swatch?: string }[];
}) {
  return (
    <fieldset>
      <legend className="font-serif text-3xl font-medium tracking-tight text-charcoal">{legend}</legend>
      <div className="mt-6 grid gap-3">
        {items.map((item) => {
          const selected = item.value === value;
          return (
            <label
              key={item.value}
              className="flex min-h-12 cursor-pointer items-center gap-4 border border-charcoal/20 px-4 py-3 has-[:checked]:border-charcoal"
            >
              <input type="radio" name={name} value={item.value} checked={selected} onChange={() => onChange(item.value)} />
              {item.swatch ? (
                <span aria-hidden="true" className="h-6 w-6 shrink-0 border border-charcoal/30" style={{ backgroundColor: item.swatch }} />
              ) : null}
              <span>
                <span className="block text-base text-charcoal">
                  {item.title}
                  {selected ? <span className="sr-only">, selected</span> : null}
                </span>
                {item.detail ? <span className="mt-1 block text-sm leading-relaxed text-charcoal">{item.detail}</span> : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
