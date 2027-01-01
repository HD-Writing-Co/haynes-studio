// Back2Life Designs — Cloudflare Worker contact endpoint and static site.
const MAX_BYTES = 24000;
const limits = {
  name: 100, email: 254, interest: 100, business: 200, budget: 100,
  deadline: 150, platform: 100, content: 100, references: 2500,
  requirements: 2500, order: 150, message: 5000
};

function json(status, success, message) {
  return new Response(JSON.stringify({ success, message }), {
    status, headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

async function readJson(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error("Body too large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

async function inquiry(request, env) {
  if (request.method !== "POST") return json(405, false, "Use POST.");
  const origin = request.headers.get("Origin");
  if (!origin || origin !== new URL(request.url).origin) return json(403, false, "Invalid origin.");
  if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) {
    return json(415, false, "JSON required.");
  }
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_BYTES) return json(413, false, "Request too large.");
  if (!env.EMAIL || !env.INQUIRY_LIMITER) return json(503, false, "Mail is not configured.");
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rate = await env.INQUIRY_LIMITER.limit({ key: ip });
  if (!rate.success) return json(429, false, "Please try again later.");
  let input;
  try { input = await readJson(request); } catch { return json(400, false, "Invalid request."); }
  if (!input || typeof input !== "object" || Array.isArray(input)) return json(400, false, "Invalid request.");
  if (input._gotcha) return json(400, false, "Invalid request.");
  if (!input.consent) return json(400, false, "Consent is required.");
  const fields = {};
  for (const [key, max] of Object.entries(limits)) {
    const value = input[key] ?? "";
    if (typeof value !== "string" || value.length > max) return json(400, false, "Invalid field.");
    fields[key] = value.trim();
  }
  if (!fields.name || !fields.message || !fields.interest ||
      !/^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]+$/.test(fields.email)) {
    return json(400, false, "Name, email, interest and message are required.");
  }
  const labels = {
    name: "Name", email: "Email", interest: "Interest", business: "Business",
    budget: "Budget", deadline: "Deadline", platform: "Platform", content: "Content",
    references: "References", requirements: "Requirements", order: "Template / order",
    message: "Project goals"
  };
  const text = Object.entries(labels).map(([key, label]) => label + ": " + (fields[key] || "Not supplied")).join("\n\n");
  try {
    await env.EMAIL.send({
      from: { email: "contact@back2lifedesigns.com", name: "Back2Life Designs submission form" },
      to: "contact@back2lifedesigns.com",
      replyTo: fields.email,
      subject: "New Back2Life Designs website inquiry",
      text
    });
    return json(200, true, "Inquiry submitted.");
  } catch {
    return json(503, false, "Email delivery could not be confirmed.");
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/inquiry") {
      try { return await inquiry(request, env); }
      catch { return json(503, false, "Service temporarily unavailable."); }
    }
    if (url.pathname.startsWith("/api/")) return json(404, false, "Not found.");
    return env.ASSETS.fetch(request);
  }
};
