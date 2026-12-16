import { deliverConsultationNotification } from "@/lib/consultation-notifications";
import { deliverKitchenNotification } from "@/lib/kitchen-notifications";

type Category = "kitchen" | "consultation";

async function deliverCategory(category: Category, env: NodeJS.ProcessEnv) {
  if (category === "kitchen") return deliverKitchenNotification(undefined, { env });
  return deliverConsultationNotification(undefined, { env });
}

export async function deliverDueNotifications(env: NodeJS.ProcessEnv = process.env) {
  const counts = { kitchen: 0, consultation: 0 };
  const preferConsultation = Math.floor(Date.now() / 60_000) % 2 === 1;
  let processed = 0;
  while (processed < 3) {
    const first: Category = counts.kitchen === counts.consultation
      ? (preferConsultation ? "consultation" : "kitchen")
      : counts.kitchen < counts.consultation ? "kitchen" : "consultation";
    if (await deliverCategory(first, env)) {
      counts[first] += 1;
      processed += 1;
      continue;
    }
    const other: Category = first === "kitchen" ? "consultation" : "kitchen";
    if (!(await deliverCategory(other, env))) break;
    counts[other] += 1;
    processed += 1;
  }
  return { processed, ...counts };
}
