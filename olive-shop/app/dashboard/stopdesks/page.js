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

async function updatePrice(formData) {
  "use server";
  if (!(await isAuthorized())) return;
  const id = Number(formData.get("id"));
  const price = Number(formData.get("price"));
  if (!Number.isInteger(id) || !Number.isInteger(price) || price < 0 || price > 100000) return;
  await sql`UPDATE stop_desks SET price = ${price} WHERE id = ${id}`;
  revalidatePath("/dashboard/stopdesks");
}

const css = `
body{font-family:system-ui,sans-serif;background:#f4f5f0;color:#222;margin:0;padding:24px}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:12px;flex-wrap:wrap}
h1{margin:0}
.wrap{overflow-x:auto;background:#fff;border:1px solid #dcdfd0;border-radius:8px}
table{border-collapse:collapse;width:100%;min-width:780px}
th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #eceee4;vertical-align:middle;font-size:.93rem}
th{background:#f0f2e8}
form{display:flex;gap:6px;align-items:center}
input[type=number]{width:90px;padding:4px 8px;font:inherit;border:1px solid #cfd4c0;border-radius:4px}
button{font:inherit;padding:5px 10px;background:#3d5a2b;color:#fff;border:none;border-radius:4px;cursor:pointer}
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
              <th>Price (DZD)</th>
            </tr>
          </thead>
          <tbody>
            {stopdesks.map((s) => (
              <tr key={s.id}>
                <td>{s.id}</td>
                <td>{s.wilaya}</td>
                <td>{s.office_name}</td>
                <td>{s.address}</td>
                <td>{s.phone}</td>
                <td>
                  <form action={updatePrice}>
                    <input type="hidden" name="id" value={s.id} />
                    <input type="number" name="price" defaultValue={s.price} min="0" max="100000" required />
                    <button type="submit">Save</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
