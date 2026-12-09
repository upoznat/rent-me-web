// Only /api/* reaches this code (run_worker_first in wrangler.jsonc). Everything else is served from dist.
// API_ORIGIN is set in the Cloudflare dashboard, so a new tunnel address does not need a commit.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }
    if (!env.API_ORIGIN) {
      return Response.json({ error: "Server trenutno nije povezan." }, { status: 503 });
    }
    const target = new URL(url.pathname + url.search, env.API_ORIGIN);
    try {
      return await fetch(new Request(target, request), { redirect: "manual" });
    } catch {
      return Response.json({ error: "Server trenutno ne odgovara." }, { status: 502 });
    }
  },
};
