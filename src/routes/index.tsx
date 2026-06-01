import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Brimsedge Checkout Demo" },
      { name: "description", content: "3-step checkout flow prototype for Brimsedge." },
    ],
  }),
  component: Index,
});

function Index() {
  useEffect(() => {
    window.location.replace("/checkout/index.html");
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
      <a
        href="/checkout/index.html"
        className="underline text-lg"
      >
        Open Brimsedge Checkout Demo →
      </a>
    </div>
  );
}
