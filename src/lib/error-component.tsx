import type { ErrorComponentProps } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";

export function AppErrorComponent({ error }: ErrorComponentProps) {
  return (
    <main className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="text-destructive" aria-hidden="true">
        <TriangleAlert className="size-10" strokeWidth={2} />
      </span>
      <h1 className="text-lg font-semibold tracking-tight">Something went wrong</h1>
      <p className="text-muted-foreground max-w-md text-sm text-pretty break-words">
        {error.message || "An unexpected error occurred. Try reloading the page."}
      </p>
    </main>
  );
}
