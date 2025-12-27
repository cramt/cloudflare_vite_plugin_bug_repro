export interface Env {
  BACKEND: Fetcher;
  BACKEND2: Fetcher;
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);
    console.log("Proxy received request:", url.pathname);

    // Route based on path
    // /backend2/* -> BACKEND2 (React Router)
    // everything else -> BACKEND (TanStack Start)
    if (url.pathname.startsWith("/backend2")) {
      if (env.BACKEND2) {
        console.log("Forwarding to BACKEND2 (React Router)");
        return await env.BACKEND2.fetch(request);
      } else {
        return new Response("Backend2 service not available", {
          status: 503,
        });
      }
    } else {
      if (env.BACKEND) {
        console.log("Forwarding to BACKEND (TanStack Start)");
        return await env.BACKEND.fetch(request);
      } else {
        return new Response("Backend service not available", { status: 503 });
      }
    }
  },
};
