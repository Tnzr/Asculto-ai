const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const DEFAULT_UPSTREAM = "https://pioneerinnovations.org/api/contact";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const trim = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || (typeof body.website === "string" && body.website.trim())) {
    return json({ error: "Invalid request." }, 400);
  }

  const name = trim(body.name, 200);
  const email = trim(body.email, 320);
  const organization = trim(body.organization, 200);
  const interest = trim(body.interest, 60).replace(/[\r\n]+/g, " ") || "Other";
  const message = trim(body.message, 5000);
  const utms = body.utms && typeof body.utms === "object" ? body.utms : {};

  if (!name || !EMAIL_RE.test(email) || !message) {
    return json({ error: "Name, a valid email, and a message are required." }, 400);
  }

  const upstream = (env && env.LEAD_ENDPOINT) || DEFAULT_UPSTREAM;
  const res = await fetch(upstream, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      email,
      organization,
      interest,
      message,
      project: "asculto",
      utms,
    }),
  });

  if (!res.ok) {
    return json({ error: "Lead delivery service returned an error." }, 502);
  }
  const data = await res.json().catch(() => ({ ok: true }));
  return json({ ok: true, ...data }, 200);
}

export const onRequest = () => json({ error: "Method not allowed" }, 405);
