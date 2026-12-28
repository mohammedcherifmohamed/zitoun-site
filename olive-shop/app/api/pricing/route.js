import { sql, ensurePricingTable } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensurePricingTable();
  const rows = await sql`SELECT unit_price, multi_unit_price, images FROM pricing_settings WHERE id = 1`;
  const row = rows[0] || { unit_price: 2900, multi_unit_price: 2500, images: '["image-1.jpg","image-2.jpg","image-3.jpg"]' };
  let images = ["image-1.jpg", "image-2.jpg", "image-3.jpg"];
  try {
    const parsed = JSON.parse(row.images);
    if (Array.isArray(parsed) && parsed.length) images = parsed;
  } catch {}
  return Response.json({
    unit_price: row.unit_price,
    multi_unit_price: row.multi_unit_price,
    images,
  });
}
