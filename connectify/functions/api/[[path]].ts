
const BACKEND_URL = "https://connectify-backend-gd0k.onrender.com";

export async function onRequest(context: {
  request: Request;
}): Promise<Response> {
  const incomingRequest = context.request;
  const incomingUrl = new URL(incomingRequest.url);

  const backendUrl = new URL(BACKEND_URL);
  backendUrl.pathname = incomingUrl.pathname;
  backendUrl.search = incomingUrl.search;

  const proxyRequest = new Request(backendUrl.toString(), incomingRequest);

  try {
    const backendResponse = await fetch(proxyRequest);

    const responseHeaders = new Headers(backendResponse.headers);

    // Prevent caching of authentication responses.
    responseHeaders.set("Cache-Control", "no-store");

    return new Response(backendResponse.body, {
      status: backendResponse.status,
      statusText: backendResponse.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Backend proxy error:", error);

    return Response.json(
      { success: false, message: "Backend service unavailable" },
      { status: 502 }
    );
  }
}
