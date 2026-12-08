import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/sistema")({
  beforeLoad: () => {
    throw redirect({ to: "/sistema-dashboard" });
  },
});
