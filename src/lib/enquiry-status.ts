export const leadStatuses = ["new", "in_review", "closed"] as const;

export type LeadStatus = (typeof leadStatuses)[number];

export const leadStatusLabel: Record<LeadStatus, string> = {
  new: "New",
  in_review: "In review",
  closed: "Closed",
};
