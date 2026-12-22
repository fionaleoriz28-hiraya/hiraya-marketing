export function hasActiveProSubscription(plan: unknown, status: unknown): boolean {
  return plan === "pro" && (status === "active" || status === "trialing");
}