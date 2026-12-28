import { sql, ensurePricingTable } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensurePricingTable();
  const rows = await sql`SELECT unit_price, multi_unit_price FROM pricing_settings WHERE id = 1`;
  const row = rows[0] || { unit_price: 2900, multi_unit_price: 2500 };
  return Response.json(row);
}
