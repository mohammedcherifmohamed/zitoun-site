import { headers, cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { sql, ensureStopdesksTable } from "../../../lib/db";
import { checkAuth, verifySessionToken, COOKIE_NAME } from "../../../lib/auth";

export const dynamic = "force-dynamic";

async function isAuthorized() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (await verifySessionToken(token)) return true;
  return checkAuth((await headers()).get("authorization"));
}

async function updateStopdesk(formData) {
  "use server";
  if (!(await isAuthorized())) return;
  const id = Number(formData.get("id"));
  const wilaya = String(formData.get("wilaya") ?? "").trim();
  const office_name = String(formData.get("office_name") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const maps_link = String(formData.get("maps_link") ?? "").trim();
  const price = Number(formData.get("price"));
  if (!Number.isInteger(id) || !wilaya || !office_name || !address || !phone || !Number.isInteger(price) || price < 0 || price > 100000) return;
  await sql`UPDATE stop_desks
            SET wilaya = ${wilaya},
                office_name = ${office_name},
                address = ${address},
                phone = ${phone},
                maps_link = ${maps_link || null},
                price = ${price}
            WHERE id = ${id}`;
  revalidatePath("/dashboard/stopdesks");
}

const css = `
body{font-family:system-ui,sans-serif;background:#f4f5f0;color:#222;margin:0;padding:24px}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:12px;flex-wrap:wrap}
h1{margin:0}
.wrap{overflow-x:auto;background:#fff;border:1px solid #dcdfd0;border-radius:8px}
table{border-collapse:collapse;width:100%;min-width:980px}
th,td{padding:8px 10px;text-align:left;border-bottom:1px solid #eceee4;vertical-align:middle;font-size:.9rem}
th{background:#f0f2e8}
input[type=text],input[type=url],input[type=number]{width:100%;padding:5px 8px;font:inherit;border:1px solid #cfd4c0;border-radius:4px;box-sizing:border-box}
input[type=number]{width:85px}
button{font:inherit;padding:6px 12px;background:#3d5a2b;color:#fff;border:none;border-radius:4px;cursor:pointer}
a{color:#2d5da8;text-decoration:none}
`;

export default async function StopdesksPage() {
  if (!(await isAuthorized())) redirect("/login");
  await ensureStopdesksTable();
  const stopdesks = await sql`SELECT * FROM stop_desks ORDER BY id ASC`;

  return (
    <main>
      <style>{css}</style>
      <div className="top">
        <h1>Stop Desks &amp; Delivery Prices ({stopdesks.length})</h1>
        <Link href="/dashboard">← Back to Orders</Link>
      </div>
      <div className="wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Wilaya</th>
              <th>Office</th>
              <th>Address</th>
              <th>Phone</th>
              <th>Maps Link</th>
              <th>Price (DZD)</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {stopdesks.map((s) => {
              const formId = `desk-${s.id}`;
              return (
                <tr key={s.id}>
                  <td>
                    {s.id}
                    <form id={formId} action={updateStopdesk}>
                      <input type="hidden" name="id" value={s.id} />
                    </form>
                  </td>
                  <td><input type="text" name="wilaya" form={formId} defaultValue={s.wilaya} required /></td>
                  <td><input type="text" name="office_name" form={formId} defaultValue={s.office_name} required /></td>
                  <td><input type="text" name="address" form={formId} defaultValue={s.address} required /></td>
                  <td><input type="text" name="phone" form={formId} defaultValue={s.phone} required /></td>
                  <td><input type="url" name="maps_link" form={formId} defaultValue={s.maps_link || ""} placeholder="https://..." /></td>
                  <td><input type="number" name="price" form={formId} defaultValue={s.price} min="0" max="100000" required /></td>
                  <td><button type="submit" form={formId}>Save</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
