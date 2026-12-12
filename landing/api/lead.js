const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const DEFAULT_UPSTREAM = "https://pioneerinnovations.org/api/contact";

const trim = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "null") : req.body;
  if (!body || typeof body !== "object" || (typeof body.website === "string" && body.website.trim())) {
    return res.status(400).json({ error: "Invalid request." });
  }

  const name = trim(body.name, 200);
  const email = trim(body.email, 320);
  const organization = trim(body.organization, 200);
  const interest = trim(body.interest, 60).replace(/[\r\n]+/g, " ") || "Other";
  const message = trim(body.message, 5000);
  const utms = body.utms && typeof body.utms === "object" ? body.utms : {};

  if (!name || !EMAIL_RE.test(email) || !message) {
    return res.status(400).json({ error: "Name, a valid email, and a message are required." });
  }

  const upstream = process.env.LEAD_ENDPOINT || DEFAULT_UPSTREAM;
  const upstreamRes = await fetch(upstream, {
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

  if (!upstreamRes.ok) {
    return res.status(502).json({ error: "Lead delivery service returned an error." });
  }
  const data = await upstreamRes.json().catch(() => ({ ok: true }));
  return res.status(200).json({ ok: true, ...data });
}
