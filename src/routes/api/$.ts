import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { handleMediaApi } = await import("@/lib/media/api.server");
        return handleMediaApi(request, params._splat ?? "", "GET");
      },
      POST: async ({ request, params }) => {
        const { handleMediaApi } = await import("@/lib/media/api.server");
        return handleMediaApi(request, params._splat ?? "", "POST");
      },
      PUT: async ({ request, params }) => {
        const { handleMediaApi } = await import("@/lib/media/api.server");
        return handleMediaApi(request, params._splat ?? "", "PUT");
      },
      DELETE: async ({ request, params }) => {
        const { handleMediaApi } = await import("@/lib/media/api.server");
        return handleMediaApi(request, params._splat ?? "", "DELETE");
      },
    },
  },
});
