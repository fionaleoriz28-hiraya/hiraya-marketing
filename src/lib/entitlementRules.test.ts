// @ts-expect-error Bun provides this test module at runtime; Bun types are not included in the app's TypeScript config.
import { describe, expect, test } from "bun:test";
import { hasFeatureAccess } from "./entitlements";

describe("specialist meeting access", () => {
  test("requires an active Pro subscription", () => {
    expect(hasFeatureAccess("pro", "active", "specialist-meetings")).toBe(true);
    expect(hasFeatureAccess("pro", "inactive", "specialist-meetings")).toBe(false);
    expect(hasFeatureAccess("starter", "active", "specialist-meetings")).toBe(false);
  });
});