"use client";

import { useId, useRef } from "react";
import { cabinetFinishes, countertopFinishes, getKitchenModel } from "@/content/kitchens";
import { placeKitchen, type KitchenPlacement, type PlacedModule } from "@/lib/kitchen-layout";
import type { KitchenSelection, KitchenView } from "@/lib/kitchen-visual";

function shade(hex: string, factor: number) {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.max(0, Math.min(255, Math.round(((value >> shift) & 255) * factor)));
  return `rgb(${channel(16)} ${channel(8)} ${channel(0)})`;
}

function project(x: number, y: number, z: number, depth: number) {
  const toward = depth - y;
  return { x: x - toward, y: (x + toward) * 0.5 - z };
}

function points(pairs: { x: number; y: number }[]) {
  return pairs.map((point) => `${point.x},${point.y}`).join(" ");
}

export function KitchenDrawing({
  selection,
  view,
  notice,
}: {
  selection: KitchenSelection;
  view: KitchenView;
  notice: string;
}) {
  const model = getKitchenModel(selection.model);
  const titleId = useId();
  const dialogTitleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  if (!model) return null;

  const placement = placeKitchen(model, selection.orientation);
  const cabinet = cabinetFinishes.find((item) => item.id === selection.cabinet)?.swatch ?? "#6F7B63";
  const counter = countertopFinishes.find((item) => item.id === selection.countertop)?.swatch ?? "#E4DCCF";
  const viewName = view === "elevation" ? "Front elevation" : view === "plan" ? "Plan" : "Perspective";
  const returnNote =
    view === "elevation" && placement.modules.some((item) => item.y > 0)
      ? " Front elevation shows the main run. The return appears in the plan and the perspective."
      : "";

  const title = `${viewName} of ${model.name}, ${model.code}`;
  const drawing = (id: string) => (
    <DrawingSvg
      titleId={id}
      title={title}
      placement={placement}
      cabinet={cabinet}
      counter={counter}
      view={view}
    />
  );

  return (
    <figure className="min-w-0">
      <div className="relative border border-charcoal/10 bg-sand">
        {drawing(titleId)}
        <button
          type="button"
          className="absolute right-3 bottom-3 inline-flex h-11 items-center border border-charcoal/20 bg-sand px-3 text-sm text-charcoal"
          onClick={() => dialogRef.current?.showModal()}
        >
          Enlarge
        </button>
      </div>
      <figcaption className="mt-4 text-base leading-relaxed text-charcoal">
        <span className="font-medium">{viewName}.</span>
        {returnNote} {notice}
      </figcaption>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {placement.modules.map((item, index) => (
          <li key={item.id} className="text-sm leading-relaxed text-charcoal">
            {index + 1}. {item.label}
            {item.base === "lowered" ? " — lowered support" : ""}
            {item.base === "fridge" ? " — refrigerator below" : ""}
          </li>
        ))}
      </ol>
      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        className="w-[min(64rem,calc(100%-2rem))] border border-charcoal/20 bg-sand p-4 text-charcoal backdrop:bg-charcoal/40"
      >
        {drawing(dialogTitleId)}
        <button
          type="button"
          className="mt-4 inline-flex h-11 items-center border border-charcoal px-4 text-sm text-charcoal"
          onClick={() => dialogRef.current?.close()}
        >
          Close
        </button>
      </dialog>
    </figure>
  );
}

function DrawingSvg({
  titleId,
  title,
  placement,
  cabinet,
  counter,
  view,
}: {
  titleId: string;
  title: string;
  placement: KitchenPlacement;
  cabinet: string;
  counter: string;
  view: KitchenView;
}) {
  if (view === "perspective") {
    return <PerspectiveSvg titleId={titleId} title={title} placement={placement} cabinet={cabinet} counter={counter} />;
  }

  const pad = 72;
  const width = placement.width + pad * 2;
  const height = view === "plan" ? placement.depth + pad * 2 : placement.counterHeight + pad * 2;
  const front = placement.modules.filter((item) => item.y === 0).sort((left, right) => left.x - right.x);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={titleId} className="h-auto w-full">
      <title id={titleId}>{title}</title>
      {view === "plan"
        ? placement.modules.map((item) => (
            <PlanModule
              key={item.id}
              item={item}
              pad={pad}
              depth={placement.depth}
              cabinet={cabinet}
              counter={counter}
            />
          ))
        : front.map((item, index) => (
            <ElevationModule
              key={item.id}
              item={item}
              pad={pad}
              floor={pad + placement.counterHeight}
              cabinet={cabinet}
              counter={counter}
              roundedLeft={index === 0}
              roundedRight={index === front.length - 1}
            />
          ))}
      {placement.modules.map((item, index) => {
        const center = labelCenter(item, placement, pad, view);
        if (!center) return null;
        return (
          <g key={`${item.id}-label`}>
            <circle cx={center.x} cy={center.y} r="34" fill="#EFE7DB" stroke="#3A3A3A" strokeWidth="3" />
            <text
              x={center.x}
              y={center.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#3A3A3A"
              fontSize="32"
              fontFamily="Arial, sans-serif"
            >
              {index + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function labelCenter(item: PlacedModule, placement: KitchenPlacement, pad: number, view: KitchenView) {
  if (view === "plan") {
    return {
      x: pad + item.x + item.w / 2,
      y: pad + (placement.depth - item.y - item.d / 2),
    };
  }
  if (item.y > 0) return null;
  return {
    x: pad + item.x + item.w / 2,
    y: pad + placement.counterHeight - item.counterHeight / 2,
  };
}

function PlanModule({
  item,
  pad,
  depth,
  cabinet,
  counter,
}: {
  item: PlacedModule;
  pad: number;
  depth: number;
  cabinet: string;
  counter: string;
}) {
  const x = pad + item.x;
  const y = pad + (depth - item.y - item.d);
  const stroke = Math.max(item.w, item.d) > 800 ? 8 : 6;
  return (
    <g>
      <rect x={x} y={y} width={item.w} height={item.d} fill={cabinet} stroke="#3A3A3A" strokeWidth={stroke} />
      <rect
        x={x + 22}
        y={y + 22}
        width={Math.max(item.w - 44, 0)}
        height={Math.max(item.d - 44, 0)}
        fill="none"
        stroke={counter}
        strokeWidth="8"
      />
      {item.role === "sink" ? (
        <rect x={x + item.w * 0.22} y={y + item.d * 0.28} width={item.w * 0.56} height={item.d * 0.36} rx="40" fill="none" stroke="#EFE7DB" strokeWidth="6" />
      ) : null}
      {item.role === "kamado" ? (
        <circle cx={x + item.w / 2} cy={y + item.d / 2} r={Math.min(item.w, item.d) * 0.28} fill="none" stroke="#EFE7DB" strokeWidth="6" />
      ) : null}
      {item.role === "bbq" ? (
        <rect x={x + item.w * 0.18} y={y + item.d * 0.3} width={item.w * 0.64} height={item.d * 0.28} fill="none" stroke="#EFE7DB" strokeWidth="6" />
      ) : null}
      {item.role === "pizza" ? (
        <rect x={x + item.w * 0.28} y={y + item.d * 0.28} width={item.w * 0.44} height={item.d * 0.44} fill="none" stroke="#EFE7DB" strokeWidth="6" />
      ) : null}
    </g>
  );
}

function ElevationModule({
  item,
  pad,
  floor,
  cabinet,
  counter,
  roundedLeft,
  roundedRight,
}: {
  item: PlacedModule;
  pad: number;
  floor: number;
  cabinet: string;
  counter: string;
  roundedLeft: boolean;
  roundedRight: boolean;
}) {
  const x = pad + item.x;
  const top = floor - item.counterHeight;
  const slab = 40;
  const plinth = 80;
  const radius = roundedLeft || roundedRight ? 36 : 0;
  return (
    <g>
      <rect x={x} y={top + slab} width={item.w} height={item.counterHeight - slab - plinth} fill={cabinet} />
      <rect x={x} y={top} width={item.w} height={slab} fill={counter} />
      <rect x={x + 18} y={floor - 22} width={Math.max(item.w - 36, 0)} height="14" fill={shade(cabinet, 0.75)} />
      <rect
        x={x}
        y={top}
        width={item.w}
        height={item.counterHeight}
        fill="none"
        stroke="#3A3A3A"
        strokeWidth="6"
        rx={radius}
      />
      {item.role === "bbq" ? (
        <rect x={x + item.w * 0.12} y={top + slab + 30} width={item.w * 0.76} height="220" fill="none" stroke="#EFE7DB" strokeWidth="6" />
      ) : null}
      {item.base === "fridge" || item.role === "fridge" ? (
        <path d={`M ${x + 30} ${top + item.counterHeight * 0.55} H ${x + item.w - 30}`} stroke="#EFE7DB" strokeWidth="6" />
      ) : null}
    </g>
  );
}

function PerspectiveSvg({
  titleId,
  title,
  placement,
  cabinet,
  counter,
}: {
  titleId: string;
  title: string;
  placement: KitchenPlacement;
  cabinet: string;
  counter: string;
}) {
  const modules = [...placement.modules].sort((left, right) => right.y - left.y || right.x - left.x);
  const polygons = modules.flatMap((item) => faces(item, placement.depth, cabinet, counter));
  const flat = polygons.flatMap((face) => face.points);
  const minX = Math.min(...flat.map((point) => point.x));
  const maxX = Math.max(...flat.map((point) => point.x));
  const minY = Math.min(...flat.map((point) => point.y));
  const maxY = Math.max(...flat.map((point) => point.y));
  const pad = 48;
  const width = maxX - minX + pad * 2;
  const height = maxY - minY + pad * 2;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={titleId} className="h-auto w-full">
      <title id={titleId}>{title}</title>
      {polygons.map((face) => (
        <polygon
          key={face.id}
          points={points(face.points.map((point) => ({ x: point.x - minX + pad, y: point.y - minY + pad })))}
          fill={face.fill}
          stroke="#3A3A3A"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function faces(item: PlacedModule, depth: number, cabinet: string, counter: string) {
  const point = (x: number, y: number, z: number) => project(x, y, z, depth);
  const height = item.counterHeight;
  const x0 = item.x;
  const x1 = item.x + item.w;
  const y0 = item.y;
  const y1 = item.y + item.d;
  return [
    {
      id: `${item.id}-side`,
      fill: shade(cabinet, 0.82),
      points: [point(x0, y0, 0), point(x0, y1, 0), point(x0, y1, height), point(x0, y0, height)],
    },
    {
      id: `${item.id}-front`,
      fill: cabinet,
      points: [point(x0, y0, 0), point(x1, y0, 0), point(x1, y0, height), point(x0, y0, height)],
    },
    {
      id: `${item.id}-top`,
      fill: counter,
      points: [point(x0, y0, height), point(x1, y0, height), point(x1, y1, height), point(x0, y1, height)],
    },
  ];
}
