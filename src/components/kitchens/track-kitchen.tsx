"use client";

import { useEffect } from "react";
import { trackKitchenEvent, type KitchenAnalyticsEvent } from "@/lib/analytics";

export function TrackKitchenView({
  event,
  model,
}: {
  event: Extract<KitchenAnalyticsEvent, "view_kitchen_collection" | "view_kitchen_model">;
  model?: "essential" | "signature" | "entertainer";
}) {
  useEffect(() => {
    trackKitchenEvent(event, model ? { kitchen_model: model } : {});
  }, [event, model]);

  return null;
}
