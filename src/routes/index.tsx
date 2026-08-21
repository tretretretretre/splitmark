import { createFileRoute } from "@tanstack/react-router";
import { SplitApp } from "@/components/editor/split-app";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <SplitApp />;
}
