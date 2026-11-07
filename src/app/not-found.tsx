import type { Metadata } from "next";
import { NotFoundContent } from "@/components/not-found-content";

export const metadata: Metadata = {
  title: { absolute: "Page not found | Outdoor Haus" },
  description: "This page is not part of the Outdoor Haus site. Return home, or open a service page.",
};

export default function NotFound() {
  return <NotFoundContent />;
}
