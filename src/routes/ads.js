import { Router } from "express";
import { query } from "../db/pool.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

function mapAd(row) {
  return {
    id: row.id,
    slot: row.slot,
    label: row.label,
    size: row.size,
    href: row.href,
    title: row.title,
    subtitle: row.subtitle,
    image: row.image || "",
    isActive: row.is_active,
    updatedAt: row.updated_at,
  };
}

function toAdsMap(rows) {
  return rows.reduce((acc, row) => {
    acc[row.slot] = mapAd(row);
    return acc;
  }, {});
}

router.get("/", async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, slot, label, size, href, title, subtitle, image, is_active, updated_at
       FROM ads
       ORDER BY id ASC`
    );
    res.json({ data: toAdsMap(rows) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Зар ачаалж чадсангүй" });
  }
});

router.get("/admin", ...requireAdmin, async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, slot, label, size, href, title, subtitle, image, is_active, updated_at
       FROM ads
       ORDER BY id ASC`
    );
    res.json({ data: rows.map(mapAd) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Зар ачаалж чадсангүй" });
  }
});

router.put("/:slot", ...requireAdmin, async (req, res) => {
  try {
    const slot = req.params.slot;
    const {
      label = "",
      size = "",
      href = "#",
      title = "",
      subtitle = "",
      image = "",
      isActive = true,
    } = req.body || {};

    const { rows } = await query(
      `UPDATE ads SET
        label = $1,
        size = $2,
        href = $3,
        title = $4,
        subtitle = $5,
        image = $6,
        is_active = $7,
        updated_at = NOW()
       WHERE slot = $8
       RETURNING id, slot, label, size, href, title, subtitle, image, is_active, updated_at`,
      [label, size, href, title, subtitle, image, Boolean(isActive), slot]
    );

    if (!rows[0]) {
      return res.status(404).json({ data: null, error: "Зар олдсонгүй" });
    }

    res.json({ data: mapAd(rows[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Зар хадгалж чадсангүй" });
  }
});

export default router;
