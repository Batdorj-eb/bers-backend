import { Router } from "express";
import { query } from "../db/pool.js";
import {
  createSession,
  deleteSession,
  getBearerToken,
  mapUser,
  verifyPassword,
} from "../lib/auth.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ data: null, error: "И-мэйл болон нууц үг шаардлагатай" });
    }

    const { rows } = await query(
      `SELECT id, name, email, role, image, password_hash, created_at
       FROM users WHERE email = $1`,
      [String(email).trim().toLowerCase()]
    );

    const row = rows[0];
    if (!row || !(await verifyPassword(password, row.password_hash))) {
      return res.status(401).json({ data: null, error: "И-мэйл эсвэл нууц үг буруу" });
    }

    const session = await createSession(row.id);
    res.json({
      data: {
        token: session.token,
        expiresAt: session.expiresAt,
        user: mapUser(row),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Нэвтэрч чадсангүй" });
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ data: req.user });
});

router.post("/logout", requireAuth, async (req, res) => {
  try {
    await deleteSession(req.token || getBearerToken(req));
    res.json({ data: { ok: true } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Гарах үед алдаа гарлаа" });
  }
});

export default router;
