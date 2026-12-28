import { headers, cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql, ensureTable, ensurePricingTable } from "../../lib/db";
import { checkAuth, verifySessionToken, COOKIE_NAME } from "../../lib/auth";

export const dynamic = "force-dynamic";
const STATUSES = ["new", "confirmed", "shipped", "delivered", "canceled"];

async function isAuthorized() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (await verifySessionToken(token)) return true;
  return checkAuth((await headers()).get("authorization"));
}

async function logout() {
  "use server";
  (await cookies()).delete(COOKIE_NAME);
  redirect("/login");
}

async function setStatus(formData) {
  "use server";
  if (!(await isAuthorized())) return;
  const status = String(formData.get("status"));
  const id = Number(formData.get("id"));
  if (!STATUSES.includes(status) || !Number.isInteger(id)) return;
  await sql`UPDATE orders SET status = ${status} WHERE id = ${id}`;
  revalidatePath("/dashboard");
}

async function deleteOrder(formData) {
  "use server";
  if (!(await isAuthorized())) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  await sql`DELETE FROM orders WHERE id = ${id}`;
  revalidatePath("/dashboard");
}

async function updatePricing(formData) {
  "use server";
  if (!(await isAuthorized())) return;
  const unitPrice = Number(formData.get("unit_price"));
  const multiUnitPrice = Number(formData.get("multi_unit_price"));
  if (
    !Number.isInteger(unitPrice) || unitPrice < 100 || unitPrice > 1000000 ||
    !Number.isInteger(multiUnitPrice) || multiUnitPrice < 100 || multiUnitPrice > 1000000
  ) return;
  await ensurePricingTable();
  await sql`UPDATE pricing_settings
            SET unit_price = ${unitPrice},
                multi_unit_price = ${multiUnitPrice}
            WHERE id = 1`;
  revalidatePath("/dashboard");
}

async function updateImages(formData) {
  "use server";
  if (!(await isAuthorized())) return;
  const imagesRaw = String(formData.get("images") ?? "");
  const images = imagesRaw.split(",").map((s) => s.trim()).filter(Boolean);
  if (images.length === 0) return;
  await ensurePricingTable();
  await sql`UPDATE pricing_settings
            SET images = ${JSON.stringify(images)}
            WHERE id = 1`;
  revalidatePath("/dashboard");
}

const css = `
body{font-family:system-ui,sans-serif;background:#f4f5f0;color:#222;margin:0;padding:24px}
h1{margin:0 0 16px}
.stats{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px}
.stats div{background:#fff;border:1px solid #dcdfd0;border-radius:8px;padding:12px 18px}
.stats b{display:block;font-size:1.5rem}
.wrap{overflow-x:auto;background:#fff;border:1px solid #dcdfd0;border-radius:8px}
table{border-collapse:collapse;width:100%;min-width:820px}
th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #eceee4;vertical-align:top;font-size:.93rem}
th{background:#f0f2e8}
form{display:flex;gap:6px}
select,button{font:inherit;padding:4px 8px}
.s-new{background:#fff3cd}.s-canceled{background:#fbe3e1}.s-delivered{background:#e1f3e1}
a{color:#2d5da8}
`;

export default async function Dashboard() {
  if (!(await isAuthorized())) redirect("/login");
  await ensureTable();
  await ensurePricingTable();
  const orders = await sql`SELECT * FROM orders ORDER BY created_at DESC LIMIT 200`;
  const pricingRows = await sql`SELECT unit_price, multi_unit_price, images FROM pricing_settings WHERE id = 1`;
  const pricing = pricingRows[0] || { unit_price: 2900, multi_unit_price: 2500, images: '["image-1.jpg","image-2.jpg","image-3.jpg"]' };
  let imagesList = ["image-1.jpg", "image-2.jpg", "image-3.jpg"];
  try {
    const parsed = JSON.parse(pricing.images);
    if (Array.isArray(parsed) && parsed.length) imagesList = parsed;
  } catch {}
  const active = orders.filter((o) => o.status !== "canceled");

  return (
    <main>
      <style>{css}</style>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", gap: "12px", flexWrap: "wrap" }}>
        <h1 style={{ margin: 0 }}>Orders</h1>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <a href="/dashboard/stopdesks">Stop Desks &amp; Prices</a>
          <form action={logout}>
            <button type="submit" style={{ cursor: "pointer" }}>Log out</button>
          </form>
        </div>
      </div>
      <div className="stats">
        <div><b>{orders.length}</b>Total orders</div>
        <div><b>{orders.filter((o) => o.status === "new").length}</b>New</div>
        <div><b>{active.reduce((s, o) => s + o.total, 0).toLocaleString("en-US")} DZD</b>Value (excl. canceled)</div>
      </div>
      <div className="stats" style={{ alignItems: "center", gap: "20px" }}>
        <form action={updatePricing} style={{ flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span>1 unit price (DZD):</span>
            <input type="number" name="unit_price" defaultValue={pricing.unit_price} min="100" max="1000000" required style={{ width: "100px", padding: "4px 8px" }} />
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span>2+ units price each (DZD):</span>
            <input type="number" name="multi_unit_price" defaultValue={pricing.multi_unit_price} min="100" max="1000000" required style={{ width: "100px", padding: "4px 8px" }} />
          </label>
          <button type="submit" style={{ cursor: "pointer" }}>Save Pricing</button>
        </form>
        <form action={updateImages} style={{ flexWrap: "wrap", alignItems: "center", gap: "10px", flex: "1 1 320px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "6px", flex: 1 }}>
            <span>Images (comma-separated):</span>
            <input type="text" name="images" defaultValue={imagesList.join(", ")} required style={{ flex: 1, minWidth: "220px", padding: "4px 8px" }} />
          </label>
          <button type="submit" style={{ cursor: "pointer" }}>Save Images</button>
        </form>
      </div>
      <div className="wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Date</th><th>Customer</th><th>Location</th><th>Item</th><th>Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            {orders.length === 0 && <tr><td colSpan="7">No orders yet.</td></tr>}
            {orders.map((o) => (
              <tr key={o.id} className={"s-" + o.status}>
                <td>{o.id}</td>
                <td>{new Date(o.created_at).toLocaleString("en-GB", { timeZone: "Africa/Algiers" })}</td>
                <td>
                  {o.name}<br />
                  <a href={"tel:" + o.phone}>{o.phone}</a>{" · "}
                  <a href={"https://wa.me/213" + o.phone.slice(1)} target="_blank" rel="noreferrer">WhatsApp</a>
                </td>
                <td>{o.wilaya}<br />{o.commune}</td>
                <td>{o.option} × {o.qty}</td>
                <td>{o.total.toLocaleString("en-US")} DZD</td>
                <td>
                  <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                    <form action={setStatus}>
                      <input type="hidden" name="id" value={o.id} />
                      <select name="status" defaultValue={o.status}>
                        {STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                      <button>Save</button>
                    </form>
                    <form action={deleteOrder}>
                      <input type="hidden" name="id" value={o.id} />
                      <button type="submit" style={{ color: "#b3261e", cursor: "pointer" }}>Delete</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
