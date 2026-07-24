import { Router } from "express";
import { query } from "../db/pool.js";
import { mapNews } from "../mappers.js";
import { requireStaff } from "../middleware/auth.js";

const router = Router();

const NEWS_SELECT = `
  SELECT
    n.id,
    n.slug,
    n.title,
    n.summary,
    n.content,
    n.author,
    n.author_image,
    n.image,
    n.published_at,
    c.name AS category_name,
    c.slug AS category_slug,
    c.english AS category_english
  FROM news n
  JOIN categories c ON c.id = n.category_id
`;

router.get("/", async (req, res) => {
  try {
    const { category, limit } = req.query;
    const params = [];
    let sql = NEWS_SELECT;
    let where = "";

    if (category) {
      params.push(category);
      where = ` WHERE c.slug = $${params.length}`;
    }

    sql += where;
    sql += " ORDER BY n.published_at DESC, n.id DESC";

    if (limit) {
      const parsed = Math.min(Math.max(parseInt(limit, 10) || 0, 1), 100);
      params.push(parsed);
      sql += ` LIMIT $${params.length}`;
    }

    const { rows } = await query(sql, params);
    res.json({ data: rows.map(mapNews) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Failed to fetch news" });
  }
});

router.get("/popular", async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 20);
    const { rows } = await query(
      `${NEWS_SELECT}
       ORDER BY n.published_at DESC, n.id DESC
       LIMIT $1`,
      [limit]
    );
    res.json({ data: rows.map(mapNews) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Failed to fetch popular news" });
  }
});

router.get("/:slug", async (req, res) => {
  try {
    const { rows } = await query(`${NEWS_SELECT} WHERE n.slug = $1`, [
      req.params.slug,
    ]);

    if (!rows[0]) {
      return res.status(404).json({ data: null, error: "News not found" });
    }

    res.json({ data: mapNews(rows[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Failed to fetch news item" });
  }
});

router.post("/", ...requireStaff, async (req, res) => {
  try {
    const {
      slug,
      categorySlug,
      title,
      summary = "",
      content = "",
      image = "",
      date,
    } = req.body || {};

    if (!slug || !categorySlug || !title) {
      return res.status(400).json({
        data: null,
        error: "slug, categorySlug and title are required",
      });
    }

    const cat = await query(`SELECT id FROM categories WHERE slug = $1`, [
      categorySlug,
    ]);
    if (!cat.rows[0]) {
      return res.status(400).json({ data: null, error: "Invalid categorySlug" });
    }

    const author = req.user?.name || "";
    const authorImage = req.user?.image || "";

    const { rows } = await query(
      `INSERT INTO news
        (slug, category_id, title, summary, content, author, author_image, image, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::date, CURRENT_DATE))
       RETURNING id`,
      [
        slug,
        cat.rows[0].id,
        title,
        summary,
        content,
        author,
        authorImage,
        image,
        date || null,
      ]
    );

    const created = await query(`${NEWS_SELECT} WHERE n.id = $1`, [
      rows[0].id,
    ]);
    res.status(201).json({ data: mapNews(created.rows[0]) });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ data: null, error: "Slug already exists" });
    }
    console.error(err);
    res.status(500).json({ data: null, error: "Failed to create news" });
  }
});

router.put("/:slug", ...requireStaff, async (req, res) => {
  try {
    const current = await query(`SELECT id FROM news WHERE slug = $1`, [
      req.params.slug,
    ]);
    if (!current.rows[0]) {
      return res.status(404).json({ data: null, error: "News not found" });
    }

    const {
      slug,
      categorySlug,
      title,
      summary,
      content,
      image,
      date,
    } = req.body || {};

    if (!slug || !categorySlug || !title) {
      return res.status(400).json({
        data: null,
        error: "slug, categorySlug and title are required",
      });
    }

    const cat = await query(`SELECT id FROM categories WHERE slug = $1`, [
      categorySlug,
    ]);
    if (!cat.rows[0]) {
      return res.status(400).json({ data: null, error: "Invalid categorySlug" });
    }

    await query(
      `UPDATE news SET
        slug = $1,
        category_id = $2,
        title = $3,
        summary = COALESCE($4, summary),
        content = COALESCE($5, content),
        image = COALESCE($6, image),
        published_at = COALESCE($7::date, published_at),
        updated_at = NOW()
       WHERE id = $8`,
      [
        slug,
        cat.rows[0].id,
        title,
        summary ?? null,
        content ?? null,
        image ?? null,
        date || null,
        current.rows[0].id,
      ]
    );

    const updated = await query(`${NEWS_SELECT} WHERE n.id = $1`, [
      current.rows[0].id,
    ]);
    res.json({ data: mapNews(updated.rows[0]) });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ data: null, error: "Slug already exists" });
    }
    console.error(err);
    res.status(500).json({ data: null, error: "Failed to update news" });
  }
});

router.delete("/:slug", ...requireStaff, async (req, res) => {
  try {
    const { rows } = await query(
      `DELETE FROM news WHERE slug = $1 RETURNING id`,
      [req.params.slug]
    );
    if (!rows[0]) {
      return res.status(404).json({ data: null, error: "News not found" });
    }
    res.json({ data: { ok: true } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Failed to delete news" });
  }
});

export default router;
