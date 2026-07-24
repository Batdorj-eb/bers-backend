import { Router } from "express";
import { query } from "../db/pool.js";
import { hashPassword, mapUser, ROLES } from "../lib/auth.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

router.use(...requireAdmin);

router.get("/", async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, name, email, role, image, created_at
       FROM users
       ORDER BY id ASC`
    );
    res.json({ data: rows.map(mapUser) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Хэрэглэгчдийг ачаалж чадсангүй" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, email, password, role, image = "" } = req.body || {};

    if (!name?.trim() || !email?.trim() || !password || !role) {
      return res.status(400).json({
        data: null,
        error: "Нэр, и-мэйл, нууц үг, эрх шаардлагатай",
      });
    }

    if (![ROLES.ADMIN, ROLES.PUBLISHER].includes(role)) {
      return res.status(400).json({ data: null, error: "Буруу эрх" });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        data: null,
        error: "Нууц үг хамгийн багадаа 6 тэмдэгт байх ёстой",
      });
    }

    const passwordHash = await hashPassword(password);
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, role, image)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role, image, created_at`,
      [
        name.trim(),
        String(email).trim().toLowerCase(),
        passwordHash,
        role,
        image || "",
      ]
    );

    res.status(201).json({ data: mapUser(rows[0]) });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ data: null, error: "И-мэйл бүртгэлтэй байна" });
    }
    console.error(err);
    res.status(500).json({ data: null, error: "Хэрэглэгч үүсгэж чадсангүй" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ data: null, error: "Буруу ID" });
    }

    const { name, email, role, image, password } = req.body || {};
    if (!name?.trim()) {
      return res.status(400).json({ data: null, error: "Нэр шаардлагатай" });
    }

    if (role && ![ROLES.ADMIN, ROLES.PUBLISHER].includes(role)) {
      return res.status(400).json({ data: null, error: "Буруу эрх" });
    }

    let passwordHash = null;
    if (password) {
      if (String(password).length < 6) {
        return res.status(400).json({
          data: null,
          error: "Нууц үг хамгийн багадаа 6 тэмдэгт байх ёстой",
        });
      }
      passwordHash = await hashPassword(password);
    }

    const nextEmail = email?.trim()
      ? String(email).trim().toLowerCase()
      : null;

    const { rows } = await query(
      `UPDATE users SET
        name = $1,
        email = COALESCE($2, email),
        role = COALESCE($3, role),
        image = COALESCE($4, image),
        password_hash = COALESCE($5, password_hash)
       WHERE id = $6
       RETURNING id, name, email, role, image, created_at`,
      [name.trim(), nextEmail, role || null, image ?? null, passwordHash, id]
    );

    if (!rows[0]) {
      return res.status(404).json({ data: null, error: "Хэрэглэгч олдсонгүй" });
    }

    res.json({ data: mapUser(rows[0]) });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ data: null, error: "И-мэйл бүртгэлтэй байна" });
    }
    console.error(err);
    res.status(500).json({ data: null, error: "Хадгалж чадсангүй" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ data: null, error: "Буруу ID" });
    }

    if (req.user.id === id) {
      return res.status(400).json({
        data: null,
        error: "Өөрийгөө устгаж болохгүй",
      });
    }

    const { rows } = await query(
      `DELETE FROM users WHERE id = $1 RETURNING id`,
      [id]
    );

    if (!rows[0]) {
      return res.status(404).json({ data: null, error: "Хэрэглэгч олдсонгүй" });
    }

    res.json({ data: { ok: true } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Устгаж чадсангүй" });
  }
});

export default router;
