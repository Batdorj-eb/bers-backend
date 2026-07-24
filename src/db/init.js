import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";
import { pool } from "./pool.js";
import { hashPassword, ROLES } from "../lib/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function seedAdmin(client) {
  const email = "admin@bers.mn";
  const existing = await client.query(`SELECT id FROM users WHERE email = $1`, [
    email,
  ]);
  if (existing.rows[0]) return;

  const passwordHash = await hashPassword("admin123");
  await client.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)`,
    ["Админ", email, passwordHash, ROLES.ADMIN]
  );
  console.log("Default admin: admin@bers.mn / admin123");
}

async function seedAds(client) {
  const ads = [
    {
      slot: "topBanner",
      label: "Зар · Дээд баннер",
      size: "728×90",
      href: "#",
      title: "Таны брэндийг энд байрлуулаарай",
      subtitle: "Дээд баннер зар — 728×90",
    },
    {
      slot: "sidebar",
      label: "Зар · Sidebar",
      size: "300×250",
      href: "#",
      title: "Зар байршуулах",
      subtitle: "Sidebar зар — 300×250",
    },
    {
      slot: "midContent",
      label: "Зар · Агуулгын дунд",
      size: "970×90",
      href: "#",
      title: "Энд зар байрлуулна",
      subtitle: "Агуулгын дунд зар — 970×90",
    },
    {
      slot: "inline",
      label: "Зар · Inline",
      size: "300×600",
      href: "#",
      title: "Босоо зар",
      subtitle: "Sidebar босоо зар — 300×600",
    },
  ];

  for (const ad of ads) {
    await client.query(
      `INSERT INTO ads (slot, label, size, href, title, subtitle)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (slot) DO NOTHING`,
      [ad.slot, ad.label, ad.size, ad.href, ad.title, ad.subtitle]
    );
  }
}

async function run() {
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  const seed = fs.readFileSync(path.join(__dirname, "seed.sql"), "utf8");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(schema);
    await client.query(
      `ALTER TABLE news ADD COLUMN IF NOT EXISTS author_image TEXT NOT NULL DEFAULT ''`
    );
    await client.query(
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS image TEXT NOT NULL DEFAULT ''`
    );
    await client.query(
      `ALTER TABLE comments ADD COLUMN IF NOT EXISTS parent_id INT`
    );
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'comments_parent_id_fkey'
        ) THEN
          ALTER TABLE comments
            ADD CONSTRAINT comments_parent_id_fkey
            FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE;
        END IF;
      END $$;
    `);
    await client.query(
      `CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id)`
    );
    await client.query(seed);
    await seedAdmin(client);
    await seedAds(client);
    await client.query("COMMIT");
    console.log("Database schema + seed OK");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("DB init failed:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
