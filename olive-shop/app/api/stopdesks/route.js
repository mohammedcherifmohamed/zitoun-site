import { NextResponse } from "next/server";
import { sql, ensureStopdesksTable } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureStopdesksTable();
  const rows = await sql`SELECT id, wilaya, office_name, address, phone, maps_link, price FROM stop_desks ORDER BY id ASC`;
  return NextResponse.json(rows);
}
