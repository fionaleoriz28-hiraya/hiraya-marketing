import { z } from "zod";

export const assistantHistorySchema = z
  .array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().max(4000),
    }),
  )
  .max(10)
  .default([]);

export function hasGrowthInsightsAccess(plan: unknown, status: unknown): boolean {
  return (
    (plan === "growth" || plan === "pro") &&
    (status === "active" || status === "trialing")
  );
}