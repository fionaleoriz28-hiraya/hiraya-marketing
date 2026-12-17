// @ts-expect-error Bun provides this test module at runtime; Bun types are not included in the app's TypeScript config.
import { describe, expect, test } from "bun:test";
import { assertAdminAccess, specialistAccessSchema, chatAssignmentSchema } from "./adminRules";

describe("administrator permissions", () => {
  test("administrators can access oversight", () => expect(() => assertAdminAccess(true)).not.toThrow());
  test("specialists and clients without admin cannot access oversight", () => expect(() => assertAdminAccess(false)).toThrow("Administrator access required"));
  test("failed or missing role checks deny access", () => {
    expect(() => assertAdminAccess(null)).toThrow();
    expect(() => assertAdminAccess(true, true)).toThrow();
  });
  test("specialist management cannot grant an admin role", () => {
    expect(specialistAccessSchema.safeParse({ userId: "742fae3d-fa1f-46bd-b520-dc0a9b657c10", enabled: "admin" }).success).toBe(false);
  });
  test("assignments accept unassigned but reject invalid account IDs", () => {
    expect(chatAssignmentSchema.safeParse({ chatId: "742fae3d-fa1f-46bd-b520-dc0a9b657c10", specialistId: null }).success).toBe(true);
    expect(chatAssignmentSchema.safeParse({ chatId: "742fae3d-fa1f-46bd-b520-dc0a9b657c10", specialistId: "someone" }).success).toBe(false);
  });
});