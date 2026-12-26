import { Resend } from "resend";
import { sql, ensureTable } from "../../../lib/db";
import { rateLimit } from "../../../lib/rateLimit";

const clean = (v) => String(v ?? "").trim().slice(0, 120);

export async function POST(req) {
  const rl = rateLimit(req, { key: "orders", limit: 5, windowMs: 10 * 60_000 });
  if (!rl.ok) {
    return Response.json(
      { error: "Too many orders. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }

  let d;
  try {
    d = JSON.parse(await req.text());
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const name = clean(d.name), wilaya = clean(d.wilaya), commune = clean(d.commune);
  const option = clean(d.option), phone = clean(d.phone).replace(/\s/g, "");
  const qty = Number(d.qty), total = Number(d.total);

  const valid =
    name && wilaya && commune &&
    /^0[567]\d{8}$/.test(phone) &&
    Number.isInteger(qty) && qty >= 1 && qty <= 20 &&
    Number.isInteger(total) && total >= 1 && total <= 1000000;
  if (!valid) return Response.json({ error: "Invalid order" }, { status: 400 });

  await ensureTable();
  await sql`INSERT INTO orders (name, phone, wilaya, commune, option, qty, total)
            VALUES (${name}, ${phone}, ${wilaya}, ${commune}, ${option}, ${qty}, ${total})`;

  if (process.env.RESEND_API_KEY && process.env.ADMIN_EMAIL) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from: process.env.RESEND_FROM || "onboarding@resend.dev",
        to: process.env.ADMIN_EMAIL,
        subject: `New Order: ${name} (${total.toLocaleString("en-US")} DA)`,
        text: [
          `Name: ${name}`,
          `Phone: ${phone}`,
          `Wilaya: ${wilaya}`,
          `Commune: ${commune}`,
          `Option: ${option}`,
          `Qty: ${qty}`,
          `Total: ${total.toLocaleString("en-US")} DA`,
        ].join("\n"),
      });
    } catch (err) {
      console.error("Resend error:", err);
    }
  }

  return Response.json({ ok: true }, { status: 201 });
}
