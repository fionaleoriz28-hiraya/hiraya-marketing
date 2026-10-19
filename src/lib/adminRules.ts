import { z } from "zod";

export function assertAdminAccess(isAdmin: boolean | null, hasError = false): void {
  if (hasError || isAdmin !== true) throw new Error("Administrator access required.");
}

export const specialistAccessSchema = z.object({ userId: z.string().uuid(), enabled: z.boolean() });
export const chatAssignmentSchema = z.object({ chatId: z.string().uuid(), specialistId: z.string().uuid().nullable() });

export const adminOverviewSchema = z.object({
  accounts: z.array(z.object({ id: z.string(), name: z.string().nullable(), email: z.string().nullable(), isAgent: z.boolean(), isAdmin: z.boolean() })),
  conversations: z.array(z.object({ id: z.string(), user_id: z.string(), subject: z.string(), mode: z.string(), status: z.string(), agent_id: z.string().nullable(), last_message_at: z.string() })),
  requests: z.array(z.object({ id: z.string(), user_id: z.string(), topic: z.string(), details: z.string().nullable(), preferred_time: z.string().nullable(), contact: z.string(), status: z.string() })),
  metrics: z.object({ businesses: z.number(), audits: z.number(), averageAuditScore: z.number(), posts: z.number(), reach: z.number(), engagementRate: z.number(), contentItems: z.number(), campaigns: z.number() }),
});