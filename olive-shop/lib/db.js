import { neon } from "@neondatabase/serverless";
import { hashPassword } from "./auth";
import { INITIAL_STOPDESKS } from "./stopdesks";

// Lazy so the build works without a database connection
export const sql = (...args) => neon(process.env.DATABASE_URL)(...args);

export async function ensureTable() {
  await sql`CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    wilaya TEXT NOT NULL,
    commune TEXT NOT NULL,
    option TEXT,
    qty INT NOT NULL,
    total INT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new'
  )`;
}

export async function ensureUsersTable() {
  await sql`CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

  const existing = await sql`SELECT id FROM admin_users LIMIT 1`;
  if (existing.length === 0) {
    const username = process.env.DASHBOARD_USER || "admin";
    const password = process.env.DASHBOARD_PASS || "password";
    const passwordHash = await hashPassword(password);
    await sql`INSERT INTO admin_users (username, password_hash)
              VALUES (${username}, ${passwordHash})
              ON CONFLICT (username) DO NOTHING`;
  }
}

export async function ensureStopdesksTable() {
  await sql`CREATE TABLE IF NOT EXISTS stop_desks (
    id SERIAL PRIMARY KEY,
    wilaya TEXT NOT NULL,
    office_name TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT NOT NULL,
    maps_link TEXT,
    price INT NOT NULL DEFAULT 400
  )`;

  const existing = await sql`SELECT id FROM stop_desks LIMIT 1`;
  if (existing.length === 0) {
    for (const [wilaya, address, phone, mapsLink, officeName] of INITIAL_STOPDESKS) {
      await sql`INSERT INTO stop_desks (wilaya, office_name, address, phone, maps_link, price)
                VALUES (${wilaya}, ${officeName}, ${address}, ${phone}, ${mapsLink}, 400)`;
    }
  }
}

export async function ensurePricingTable() {
  await sql`CREATE TABLE IF NOT EXISTS pricing_settings (
    id INT PRIMARY KEY DEFAULT 1,
    unit_price INT NOT NULL DEFAULT 2900,
    multi_unit_price INT NOT NULL DEFAULT 2500,
    images TEXT NOT NULL DEFAULT '["image-1.jpg","image-2.jpg","image-3.jpg"]'
  )`;
  await sql`ALTER TABLE pricing_settings ADD COLUMN IF NOT EXISTS images TEXT NOT NULL DEFAULT '["image-1.jpg","image-2.jpg","image-3.jpg"]'`;

  const existing = await sql`SELECT id FROM pricing_settings WHERE id = 1`;
  if (existing.length === 0) {
    await sql`INSERT INTO pricing_settings (id, unit_price, multi_unit_price) VALUES (1, 2900, 2500)`;
  }
}
