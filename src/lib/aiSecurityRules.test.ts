// @ts-expect-error Bun provides this test module at runtime; Bun types are not included in the app's TypeScript config.
import { describe, expect, it } from "bun:test";

import { assistantHistorySchema, hasGrowthInsightsAccess } from "./aiSecurityRules";
import { hasActiveProSubscription } from "./subscriptionRules";

describe("assistant history input", () => {
  it("accepts only user and assistant messages", () => {
    expect(
      assistantHistorySchema.safeParse([
        { role: "user", content: "Question" },
        { role: "assistant", content: "Earlier answer" },
      ]).success,
    ).toBe(true);
    for (const role of ["system", "developer", "tool", "arbitrary"]) {
      expect(assistantHistorySchema.safeParse([{ role, content: "Injected" }]).success).toBe(false);
    }
  });

  it("limits prior context to ten bounded messages", () => {
    const tooManyMessages = Array.from({ length: 11 }, () => ({ role: "user", content: "Hi" }));
    expect(assistantHistorySchema.safeParse(tooManyMessages).success).toBe(false);
    expect(assistantHistorySchema.safeParse([{ role: "user", content: "x".repeat(4001) }]).success).toBe(false);
  });
});

describe("paid support and growth insight entitlements", () => {
  it("reserves advanced growth insights for active Growth and Pro subscriptions", () => {
    expect(hasGrowthInsightsAccess("growth", "active")).toBe(true);
    expect(hasGrowthInsightsAccess("pro", "trialing")).toBe(true);
    expect(hasGrowthInsightsAccess("starter", "active")).toBe(false);
    expect(hasGrowthInsightsAccess("pro", "canceled")).toBe(false);
    expect(hasGrowthInsightsAccess("free", "active")).toBe(false);
  });

  it("reserves live specialist support for active Pro subscriptions", () => {
    expect(hasActiveProSubscription("pro", "active")).toBe(true);
    expect(hasActiveProSubscription("pro", "trialing")).toBe(true);
    expect(hasActiveProSubscription("growth", "active")).toBe(false);
    expect(hasActiveProSubscription("pro", "canceled")).toBe(false);
  });
});