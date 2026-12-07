
const OPENAI_URL = "https://api.openai.com/v1/responses";

const ALLOWED_ORIGIN =
  "https://azstark3990-maker.github.io";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");

    const headers = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (origin !== ALLOWED_ORIGIN) {
      return new Response("Forbidden", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", {
        status: 405
      });
    }

    if (!env.OPENAI_API_KEY) {
      return Response.json(
        { error: "AI service is not configured" },
        { status: 503, headers }
      );
    }

    try {
      const body = await request.json();
      const message = String(body.message || "").trim();

      if (!message || message.length > 2000) {
        return Response.json(
          { error: "Invalid message" },
          { status: 400, headers }
        );
      }

      const response = await fetch(OPENAI_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "gpt-4.1-mini",
          input: message
        })
      });

      const data = await response.json();

      if (!response.ok) {
        return Response.json(
          { error: "AI request failed" },
          { status: 502, headers }
        );
      }

      const answer = (data.output || [])
        .flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("\n");

      return Response.json({ reply: answer }, { headers });

    } catch {
      return Response.json(
        { error: "Server error" },
        { status: 500, headers }
      );
    }
  }
};
