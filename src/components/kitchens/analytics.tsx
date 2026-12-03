"use client";

import { useEffect, useRef } from "react";
import { trackKitchen, type KitchenEvent } from "@/lib/analytics";

export function KitchenViewEvent({ event }: { event: KitchenEvent }) {
  const last = useRef<KitchenEvent | null>(null);
  useEffect(() => {
    if (last.current === event) return;
    last.current = event;
    trackKitchen(event);
  }, [event]);
  return null;
}
