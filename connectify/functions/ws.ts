
const BACKEND_URL = "https://connectify-backend-gd0k.onrender.com";

export async function onRequest(context: {
  request: Request;
}): Promise<Response> {
  const incomingRequest = context.request;

  if (
    incomingRequest.headers.get("Upgrade")?.toLowerCase() !==
    "websocket"
  ) {
    return new Response("WebSocket upgrade required", {
      status: 426,
    });
  }

  const incomingUrl = new URL(incomingRequest.url);
  const backendUrl = new URL(BACKEND_URL);

  backendUrl.pathname = incomingUrl.pathname;
  backendUrl.search = incomingUrl.search;

  try {
    const proxyRequest = new Request(
      backendUrl.toString(),
      incomingRequest
    );

    // Return the upstream response directly to preserve WebSocket upgrade.
    return await fetch(proxyRequest);
  } catch (error) {
    console.error("WebSocket proxy error:", error);

    return new Response("WebSocket service unavailable", {
      status: 502,
    });
  }
}
