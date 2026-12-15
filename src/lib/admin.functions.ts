import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminOverviewSchema, assertAdminAccess, chatAssignmentSchema, specialistAccessSchema } from "./adminRules";

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    assertAdminAccess(role.data, !!role.error);
    const { data, error } = await context.supabase.rpc("admin_overview");
    if (error) throw new Error("We couldn't load the admin overview. Please try again.");
    return adminOverviewSchema.parse(data);
  });

export const setSpecialistAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => specialistAccessSchema.parse(input))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    assertAdminAccess(role.data, !!role.error);
    const { error } = await context.supabase.rpc("admin_set_specialist", { target_user: data.userId, enabled: data.enabled });
    if (error) throw new Error("We couldn't update specialist access. Please try again.");
    return { ok: true };
  });

export const assignAdminChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => chatAssignmentSchema.parse(input))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    assertAdminAccess(role.data, !!role.error);
    if (data.specialistId === null) {
      const { data: updated, error } = await context.supabase
        .from("conversations")
        .update({ agent_id: null })
        .eq("id", data.chatId)
        .select("id")
        .maybeSingle();
      if (error || !updated) throw new Error("We couldn't update this chat assignment. Please try again.");
      return { ok: true };
    }
    const { error } = await context.supabase.rpc("admin_assign_chat", { chat_id: data.chatId, specialist_id: data.specialistId });
    if (error) throw new Error("We couldn't assign this chat. Please try again.");
    return { ok: true };
  });