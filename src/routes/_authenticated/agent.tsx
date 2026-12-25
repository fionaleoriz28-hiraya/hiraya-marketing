import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/agent")({
  beforeLoad: () => {
    throw redirect({ to: "/specialist" });
  },
  component: () => null,
});
