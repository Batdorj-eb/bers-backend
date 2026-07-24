import { Router } from "express";
import { query } from "../db/pool.js";
import { mapCategory } from "../mappers.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, name, english, slug, description, sort_order
       FROM categories
       ORDER BY sort_order ASC, id ASC`
    );
    res.json({ data: rows.map(mapCategory) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Failed to fetch categories" });
  }
});

router.get("/:slug", async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, name, english, slug, description, sort_order
       FROM categories
       WHERE slug = $1`,
      [req.params.slug]
    );

    if (!rows[0]) {
      return res.status(404).json({ data: null, error: "Category not found" });
    }

    res.json({ data: mapCategory(rows[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Failed to fetch category" });
  }
});

export default router;
